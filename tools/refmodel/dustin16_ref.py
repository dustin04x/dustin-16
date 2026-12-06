"""Independent DUSTIN-16 architectural reference model.

This module implements the DUSTIN-16 ISA v0.1 from the specification
(docs/ISA.md) without importing, instantiating, or translating any RTL.
It is an independent oracle: an executable restatement of the programmer-
visible model used to check the SystemVerilog CPU.

State:
    regs[16]      16-bit general-purpose registers (R0 writable)
    pc            16-bit word-addressed program counter
    flags         Z, N, C, V
    mem           word-addressed data memory, default 0
    halted        HALT retired (PC unchanged)
    illegal       reserved encoding encountered (PC unchanged)

Latency model: one instruction per step. Each step reads the instruction at
`pc`, applies its architectural effects, and updates `pc` (except HALT and
illegal instructions, which leave it pointing at the current word so a
debugger can identify it).
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple

MASK16 = 0xFFFF

# Primary opcodes.
OP_NOP = 0x0
OP_HALT = 0x1
OP_ADD = 0x2
OP_SUB = 0x3
OP_AND = 0x4
OP_OR = 0x5
OP_XOR = 0x6
OP_NOT = 0x7
OP_ADDI = 0x8
OP_MOVI = 0x9
OP_LOAD = 0xC
OP_STORE = 0xD
OP_BRANCH = 0xE
OP_SPECIAL = 0xF

# SPECIAL sub-operations.
SUB_NOP = 0x0
SUB_HALT = 0x1
SUB_RET = 0x2
SUB_JMP_R = 0x3
SUB_CALL = 0x4

BRANCH_NAMES = {
    0x0: "BEQ",
    0x1: "BNE",
    0x2: "BMI",
    0x3: "BPL",
    0x4: "BCS",
    0x5: "BCC",
    0x6: "BVS",
    0x7: "BVC",
    0x8: "JMP",
}


def sext(value: int, bits: int) -> int:
    """Sign-extend `bits`-wide two's-complement `value` and wrap to 16 bits."""
    sign = 1 << (bits - 1)
    value &= (1 << bits) - 1
    if value & sign:
        value -= 1 << bits
    return value & MASK16


def decode(word: int) -> Dict[str, int]:
    """Split a 16-bit instruction into its named fields (no semantics)."""
    word &= MASK16
    return {
        "opcode": (word >> 12) & 0xF,
        "rd": (word >> 8) & 0xF,
        "rs1": (word >> 4) & 0xF,
        "rs2": word & 0xF,
        "imm4": word & 0xF,
        "imm8": word & 0xFF,
        "base": (word >> 4) & 0xF,
        "offset4": word & 0xF,
        "cond": (word >> 8) & 0xF,
        "offset8": word & 0xFF,
        "subop": (word >> 8) & 0xF,
    }


@dataclass
class StepTrace:
    """Post-instruction architectural snapshot, one per executed step."""

    step: int
    pc: int            # PC after the instruction
    instruction: int   # instruction word that produced this state
    instr_pc: int      # address of that instruction
    flags: Tuple[int, int, int, int]
    regs: Tuple[int, ...]


@dataclass
class ReferenceModel:
    regs: List[int] = field(default_factory=lambda: [0] * 16)
    pc: int = 0
    zero: int = 0
    negative: int = 0
    carry: int = 0
    overflow: int = 0
    mem: Dict[int, int] = field(default_factory=dict)
    halted: bool = False
    illegal: bool = False
    steps: int = 0
    trace: List[StepTrace] = field(default_factory=list)
    writes: List[Tuple[int, int, int]] = field(default_factory=list)
    last_error: Optional[str] = None

    # -- helpers ---------------------------------------------------------
    def _set_flags(self, result: int, carry: int, overflow: int) -> None:
        self.zero = 1 if (result & MASK16) == 0 else 0
        self.negative = (result >> 15) & 1
        self.carry = carry & 1
        self.overflow = overflow & 1

    @property
    def flags(self) -> Tuple[int, int, int, int]:
        return (self.zero, self.negative, self.carry, self.overflow)

    def mem_read(self, addr: int) -> int:
        return self.mem.get(addr & MASK16, 0)

    def mem_write(self, addr: int, value: int) -> None:
        addr &= MASK16
        self.mem[addr] = value & MASK16
        self.writes.append((self.steps, addr, value & MASK16))

    def branch_taken(self, cond: int) -> Optional[bool]:
        """Return taken/not-taken, or None for a reserved condition."""
        return {
            0x0: self.zero == 1,
            0x1: self.zero == 0,
            0x2: self.negative == 1,
            0x3: self.negative == 0,
            0x4: self.carry == 1,
            0x5: self.carry == 0,
            0x6: self.overflow == 1,
            0x7: self.overflow == 0,
            0x8: True,
        }.get(cond)

    # -- execution -------------------------------------------------------
    def step(self, instruction: int) -> None:
        """Execute one instruction word at the current PC."""
        if self.halted or self.illegal:
            return

        f = decode(instruction)
        op = f["opcode"]
        pc = self.pc
        regs = self.regs
        next_pc = (pc + 1) & MASK16

        if op == OP_NOP:
            pass

        elif op == OP_HALT:
            self.halted = True
            next_pc = pc

        elif op in (OP_ADD, OP_SUB, OP_AND, OP_OR, OP_XOR, OP_NOT):
            a = regs[f["rs1"]]
            b = regs[f["rs2"]]
            if op == OP_ADD:
                total = a + b
                res = total & MASK16
                carry = total >> 16
                overflow = ((~(a ^ b)) & (res ^ a)) >> 15 & 1
            elif op == OP_SUB:
                res = (a - b) & MASK16
                carry = 1 if a >= b else 0
                overflow = (((a ^ b) & (res ^ a)) >> 15) & 1
            elif op == OP_AND:
                res, carry, overflow = a & b, 0, 0
            elif op == OP_OR:
                res, carry, overflow = a | b, 0, 0
            elif op == OP_XOR:
                res, carry, overflow = a ^ b, 0, 0
            else:  # NOT
                res, carry, overflow = (~a) & MASK16, 0, 0
            regs[f["rd"]] = res
            self._set_flags(res, carry, overflow)

        elif op == OP_ADDI:
            a = regs[f["rs1"]]
            b = sext(f["imm4"], 4)
            total = a + b
            res = total & MASK16
            regs[f["rd"]] = res
            self._set_flags(res, total >> 16, ((~(a ^ b)) & (res ^ a)) >> 15 & 1)

        elif op == OP_MOVI:
            regs[f["rd"]] = f["imm8"]  # zero-extended

        elif op == OP_LOAD:
            addr = (regs[f["base"]] + sext(f["offset4"], 4)) & MASK16
            regs[f["rd"]] = self.mem_read(addr)

        elif op == OP_STORE:
            addr = (regs[f["base"]] + sext(f["offset4"], 4)) & MASK16
            self.mem_write(addr, regs[f["rd"]])

        elif op == OP_BRANCH:
            taken = self.branch_taken(f["cond"])
            if taken is None:
                self.illegal = True
                next_pc = pc
            elif taken:
                next_pc = (pc + sext(f["offset8"], 8)) & MASK16

        elif op == OP_SPECIAL:
            sub = f["subop"]
            if sub == SUB_NOP:
                pass
            elif sub == SUB_HALT:
                self.halted = True
                next_pc = pc
            elif sub == SUB_RET:
                next_pc = regs[15]
            elif sub == SUB_JMP_R:
                next_pc = regs[f["rs1"]]
            elif sub == SUB_CALL:
                regs[15] = (pc + 1) & MASK16
                next_pc = regs[f["rs1"]]
            else:
                self.illegal = True
                next_pc = pc

        else:  # 0xA, 0xB reserved
            self.illegal = True
            next_pc = pc

        if self.halted or self.illegal:
            # HALT and illegal words are not clocked by the CPU: they assert
            # status combinationally and leave the PC on the same word.
            self.pc = pc
            return

        self.pc = next_pc
        self.steps += 1
        self.trace.append(
            StepTrace(
                step=self.steps,
                pc=self.pc,
                instruction=instruction & MASK16,
                instr_pc=pc,
                flags=self.flags,
                regs=tuple(regs),
            )
        )

    def run(
        self,
        program: Dict[int, int],
        max_steps: int = 100_000,
        initial_mem: Optional[Dict[int, int]] = None,
    ) -> "ReferenceModel":
        """Run from address 0 until HALT, illegal instruction, or step limit."""
        if initial_mem:
            self.mem.update({k & MASK16: v & MASK16 for k, v in initial_mem.items()})
        limit = self.steps + max_steps
        while not self.halted and not self.illegal and self.steps < limit:
            word = program.get(self.pc, 0)
            self.step(word)
        if not self.halted and not self.illegal:
            self.last_error = f"step limit {max_steps} reached"
        return self


def load_hex(path: str) -> Dict[int, int]:
    """Load a $readmemh-style file: `@ADDR` sections plus bare 16-bit words."""
    image: Dict[int, int] = {}
    addr = 0
    with open(path, "r", encoding="utf-8") as handle:
        for lineno, raw in enumerate(handle, 1):
            line = raw.split("//", 1)[0].strip()
            if not line:
                continue
            for token in line.split():
                if token.startswith("@"):
                    addr = int(token[1:], 16) & MASK16
                    continue
                value = int(token, 16) if not token.lower().startswith("0x") else int(token, 16)
                image[addr & MASK16] = value & MASK16
                addr = (addr + 1) & MASK16
    return image


def format_state(model: ReferenceModel) -> str:
    regs = " ".join(f"r{i}={model.regs[i]:04X}" for i in range(16))
    z, n, c, v = model.flags
    return (
        f"pc={model.pc:04X} halted={int(model.halted)} illegal={int(model.illegal)} "
        f"steps={model.steps} flags=ZNVC={z}{n}{c}{v} {regs}"
    )
