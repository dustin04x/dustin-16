#!/usr/bin/env python3
"""Run one DUSTIN-16 program on the RTL simulator and check it against the
independent Python reference model.

The harness:
  1. loads the assembled program hex image,
  2. runs build/tb_program.out under vvp,
  3. parses the per-instruction trace and final architectural state,
  4. runs tools/refmodel/dustin16_ref.py over the same image,
  5. reports the first divergent instruction and both states.

Exit status: 0 on a match, 1 on mismatch or harness error.
"""

from __future__ import annotations

import argparse
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, "tools"))

from refmodel.dustin16_ref import (  # noqa: E402
    BRANCH_NAMES,
    ReferenceModel,
    decode,
    load_hex,
)


def disassemble(word: int) -> str:
    """Minimal, human-readable disassembly for failure reports."""
    f = decode(word)
    op, rd, rs1, rs2 = f["opcode"], f["rd"], f["rs1"], f["rs2"]
    r = lambda n: "sp" if n == 14 else ("lr" if n == 15 else f"r{n}")
    signed4 = f["imm4"] - 16 if f["imm4"] & 8 else f["imm4"]
    signed8 = f["offset8"] - 256 if f["offset8"] & 0x80 else f["offset8"]
    names = {
        0x0: "NOP",
        0x1: "HALT",
        0x2: "ADD",
        0x3: "SUB",
        0x4: "AND",
        0x5: "OR",
        0x6: "XOR",
        0x7: "NOT",
        0x8: "ADDI",
        0x9: "MOVI",
        0xC: "LOAD",
        0xD: "STORE",
    }
    if op in (0x2, 0x3, 0x4, 0x5, 0x6):
        return f"{names[op]} {r(rd)}, {r(rs1)}, {r(rs2)}"
    if op == 0x7:
        return f"NOT {r(rd)}, {r(rs1)}"
    if op == 0x8:
        return f"ADDI {r(rd)}, {r(rs1)}, {signed4}"
    if op == 0x9:
        return f"MOVI {r(rd)}, {f['imm8']}"
    if op == 0xC:
        return f"LOAD {r(rd)}, {r(f['base'])}, {signed4}"
    if op == 0xD:
        return f"STORE {r(rd)}, {r(f['base'])}, {signed4}"
    if op == 0xE:
        cond = BRANCH_NAMES.get(f["cond"])
        return f"{cond} {signed8:+d}" if cond else f"BRANCH <reserved {f['cond']}>"
    if op == 0xF:
        sub = f["subop"]
        if sub == 0:
            return "NOP (SPECIAL)"
        if sub == 1:
            return "HALT (SPECIAL)"
        if sub == 2:
            return "RET"
        if sub == 3:
            return f"JMP_R {r(rs1)}"
        if sub == 4:
            return f"CALL {r(rs1)}"
        return f"SPECIAL <reserved {sub}>"
    return f".word 0x{word:04X} <reserved opcode {op:X}>"


STATE_RE = re.compile(
    r"STATE pc=([0-9a-fA-F]+) halted=(\d) illegal=(\d) cycles=(\d+) "
    r"z=(\d) n=(\d) c=(\d) v=(\d)"
)


class SimResult:
    def __init__(self) -> None:
        self.pc = 0
        self.halted = False
        self.illegal = False
        self.cycles = 0
        self.flags = (0, 0, 0, 0)
        self.regs = [0] * 16
        self.mem: dict[int, int] = {}
        self.trace: list[tuple] = []


def run_sim(sim_bin: str, hex_path: str, max_cycles: int) -> SimResult:
    if not os.path.isfile(sim_bin):
        raise SystemExit(
            f"error: simulator binary not found: {sim_bin}\n"
            "run `make sim-program` first"
        )
    cmd = [
        "vvp",
        sim_bin,
        f"+PROGRAM={hex_path}",
        f"+MAX_CYCLES={max_cycles}",
        "+TRACE",
    ]
    proc = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
    if proc.returncode != 0:
        raise SystemExit(
            f"error: simulation failed ({proc.returncode})\n{proc.stdout}\n{proc.stderr}"
        )

    result = SimResult()
    saw_state = False
    for line in proc.stdout.splitlines():
        if line.startswith("STATE "):
            match = STATE_RE.match(line)
            if not match:
                raise SystemExit(f"error: malformed STATE line: {line}")
            result.pc = int(match.group(1), 16)
            result.halted = match.group(2) == "1"
            result.illegal = match.group(3) == "1"
            result.cycles = int(match.group(4))
            result.flags = tuple(int(match.group(i)) for i in range(5, 9))
            saw_state = True
        elif line.startswith("REG "):
            _, index, value = line.split()
            result.regs[int(index)] = int(value, 16)
        elif line.startswith("MEM "):
            _, addr, value = line.split()
            result.mem[int(addr, 16)] = int(value, 16)
        elif line.startswith("TRACE "):
            parts = line.split()
            step = int(parts[1])
            instr_pc = int(parts[2], 16)
            instr = int(parts[3], 16)
            pc_after = int(parts[4], 16)
            flags = tuple(int(ch) for ch in parts[5])
            regs = tuple(int(v, 16) for v in parts[6:22])
            result.trace.append((step, instr_pc, instr, pc_after, flags, regs))
    if not saw_state:
        raise SystemExit(f"error: simulation produced no STATE line\n{proc.stdout}")
    return result


def compare(program, sim: SimResult, max_cycles: int, label: str = "") -> list[str]:
    ref = ReferenceModel().run(program, max_steps=max_cycles)
    errors: list[str] = []
    prefix = f"{label}: " if label else ""

    # 1. First divergent instruction in the execution trace.
    for index, rtl in enumerate(sim.trace):
        if index >= len(ref.trace):
            errors.append(
                f"{prefix}RTL executed step {index + 1} "
                f"({rtl[2]:04X} {disassemble(rtl[2])} at {rtl[1]:04X}) "
                f"but the reference stopped after {len(ref.trace)} steps"
            )
            break
        expected = ref.trace[index]
        rtl_state = (rtl[1], rtl[2], rtl[3], rtl[4], rtl[5])
        ref_state = (
            expected.instr_pc,
            expected.instruction,
            expected.pc,
            expected.flags,
            expected.regs,
        )
        if rtl_state != ref_state:
            diff = []
            if rtl[3] != expected.pc:
                diff.append(f"pc {rtl[3]:04X} != {expected.pc:04X}")
            if rtl[4] != expected.flags:
                diff.append(f"flags {rtl[4]} != {expected.flags}")
            for i in range(16):
                if rtl[5][i] != expected.regs[i]:
                    diff.append(f"r{i} {rtl[5][i]:04X} != {expected.regs[i]:04X}")
            errors.append(
                f"{prefix}first divergence at step {index + 1}: "
                f"PC {expected.instr_pc:04X}: {expected.instruction:04X} "
                f"{disassemble(expected.instruction)}; " + ", ".join(diff)
            )
            break

    if len(sim.trace) < len(ref.trace):
        expected = ref.trace[len(sim.trace)]
        errors.append(
            f"{prefix}RTL stopped after {len(sim.trace)} steps; reference executed "
            f"step {len(sim.trace) + 1} at PC {expected.instr_pc:04X}: "
            f"{expected.instruction:04X} {disassemble(expected.instruction)}"
        )

    # 2. Final architectural state.
    if sim.pc != ref.pc:
        errors.append(f"{prefix}final pc: RTL {sim.pc:04X} != reference {ref.pc:04X}")
    if sim.halted != ref.halted:
        errors.append(f"{prefix}halted: RTL {sim.halted} != reference {ref.halted}")
    if sim.illegal != ref.illegal:
        errors.append(f"{prefix}illegal: RTL {sim.illegal} != reference {ref.illegal}")
    if sim.cycles != ref.steps:
        errors.append(f"{prefix}cycles: RTL {sim.cycles} != reference {ref.steps}")
    if sim.flags != ref.flags:
        errors.append(f"{prefix}final flags: RTL {sim.flags} != reference {ref.flags}")
    for i in range(16):
        if sim.regs[i] != ref.regs[i]:
            errors.append(
                f"{prefix}r{i}: RTL {sim.regs[i]:04X} != reference {ref.regs[i]:04X}"
            )

    # 3. Data-memory side effects. Compare the union of written addresses so
    #    a write that happened on only one side is caught.
    for addr in sorted(set(sim.mem) | set(ref.mem)):
        a = sim.mem.get(addr)
        b = ref.mem.get(addr)
        if a != b:
            errors.append(
                f"{prefix}mem[{addr:04X}]: RTL "
                f"{'<not written>' if a is None else f'{a:04X}'} != reference "
                f"{'<not written>' if b is None else f'{b:04X}'}"
            )
            if len(errors) > 25:
                errors.append(f"{prefix}... further memory differences suppressed")
                break

    if not errors:
        status = "halted" if ref.halted else ("illegal" if ref.illegal else "timeout")
        print(f"PASS {prefix}[{status}, {ref.steps} instructions]")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("hex_file", help="assembled program ($readmemh image)")
    parser.add_argument("--sim", default=os.path.join(ROOT, "build", "tb_program.out"))
    parser.add_argument("--max-cycles", type=int, default=100000)
    parser.add_argument("--quiet", action="store_true")
    args = parser.parse_args()

    program = load_hex(args.hex_file)
    sim = run_sim(args.sim, args.hex_file, args.max_cycles)
    errors = compare(program, sim, args.max_cycles, label=os.path.basename(args.hex_file))

    if errors:
        print(f"FAIL {args.hex_file}", file=sys.stderr)
        for error in errors:
            print(f"  {error}", file=sys.stderr)
        return 1
    if not args.quiet:
        print(
            f"  pc={sim.pc:04X} flags=ZNVC={''.join(map(str, sim.flags))} "
            f"cycles={sim.cycles} mem_words={len(sim.mem)}"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
