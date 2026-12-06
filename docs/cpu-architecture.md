# DUSTIN-16 CPU Architecture

**Top level:** `rtl/core/dustin16_cpu.sv`
**ISA:** v0.1 (`docs/ISA.md`) · **Status:** implemented and verified end-to-end

![CPU hierarchy](images/cpu-hierarchy.svg)

*Hardware hierarchy. Teal = integrated top level, blue = control path, purple =
datapath, amber = memory subsystem. All solid boxes are implemented and
verified; the dashed note marks planned work.*

---

## 1. Execution model

DUSTIN-16 is a **single-cycle, non-pipelined** processor. In every clock
cycle:

1. the PC drives `instr_addr`; instruction memory returns the word
   combinationally;
2. the decoder, immediate generator, branch unit and control unit produce all
   control signals combinationally;
3. the register file is read, the ALU computes, and data memory is read or
   written;
4. on the rising edge, the register file, status flags, data memory and PC
   commit their updates.

One instruction retires per cycle. There is no instruction register, so the
word being decoded always belongs to the address currently in the PC. This is
what makes PC-relative branches and `CALL` correct without a delay slot.

![Instruction flow](images/cpu-instruction-flow.svg)

### Reset

`rst` is active-high and synchronous. On a rising edge with `rst = 1`:

- PC ← `0x0000`
- all 16 registers ← 0
- Z, N, C, V ← 0
- data-memory contents are **not** cleared (they are program state)
- instruction-memory contents are **not** cleared (they are the program image)

### Sequential execution

`pc_next_sel = 00` selects `PC + 1` (one word, not two bytes). The PC is 16 bits
and wraps naturally from `0xFFFF` to `0x0000`.

### HALT

`HALT` (primary opcode `0001`, or SPECIAL sub-op `0001`) raises `cpu_halt`
combinationally while its word is on the PC. `fetch_enable` is deasserted, so
the PC does **not** advance: it remains on the HALT word. No register, flag or
memory state changes. The testbench observes `cpu_halt` before clocking the
HALT word, so the halt instruction is not counted as retired.

### Illegal instructions

`cpu_illegal_instruction` is asserted for:

- reserved primary opcodes `1010` and `1011`;
- reserved branch conditions `1001`–`1111`;
- reserved SPECIAL sub-operations `0101`–`1111`.

The effect is terminal: fetch stops, PC remains on the offending word, and no
architectural side effect is committed. This lets a testbench report the exact
address of the bad encoding.

---

## 2. Datapath

![Datapath](images/cpu-datapath.svg)

### Register file

`dustin16_register_file` provides 16 × 16-bit registers with two asynchronous
read ports and one synchronous write port. R0 is writable. R14 is the
software-convention stack pointer and R15 is the link register; neither is
special-cased in hardware.

Read-port routing:

| Port | Normal | Special case |
|------|--------|--------------|
| A (`rs1`) | ALU operand A / base / CALL target | RET reads **R15** |
| B (`rs2`) | ALU operand B / STORE data | STORE reads the `rd` field as data |

The write address is the instruction's `rd` field, except `CALL`, which writes
R15. The write-data mux selects ALU result, extended immediate, memory read
data, or `PC + 1`.

### ALU and operands

The ALU is `dustin16_alu_16bit`; it contains exactly one
`dustin16_adder_16bit`, shared by ADD and SUB. Operand A is always register
port A. Operand B is either register port B or the immediate generator output:

| Instruction | Operand B | ALU op |
|-------------|-----------|--------|
| ADD / SUB / AND / OR / XOR | `rs2` | matching op |
| NOT | don't care | `101` |
| ADDI | `sext(imm4)` | ADD |
| LOAD / STORE | `sext(offset4)` | ADD (effective address) |
| MOVI | don't care | ADD (result unused) |

### Effective address

For LOAD/STORE, `EA = base + sext(offset4)` is computed by the shared adder and
drives `data_addr`. Memory is word-addressed; there is no alignment or byte
logic.

### Flags

`dustin16_status_register` captures Z/N/C/V from the ALU on the rising edge
when `flag_update_enable = 1` — that is, for ADD, SUB, AND, OR, XOR, NOT and
ADDI only. MOVI, LOAD, STORE, branches and control instructions leave the
flags unchanged. Branches read the stored flags.

### Control flow

| Instruction | PC source | Other effect |
|-------------|-----------|--------------|
| branch taken | `PC + sext(offset8)` | none |
| branch not taken | `PC + 1` | none |
| JMP_R | register `rs` | none |
| CALL | register `rs` | `R15 ← PC + 1` |
| RET | `R15` | none |

Because the PC is the address of the executing instruction, the branch base
and the `CALL` link address are exact.

---

## 3. Memory ports

The CPU exposes instruction and data memory as top-level ports rather than
embedding memories. This keeps the core synthesizable on its own and lets a
testbench or SoC attach ROM/RAM. See `docs/memory-architecture.md` and
`docs/interfaces.md`.

![Memory interface](images/memory-interface.svg)

---

## 4. Historical note: fetch-stage correction

The original fetch unit registered the instruction word. In that design the
PC was always one word ahead of the decoded instruction, and a taken branch
would commit the target while the instruction register still held the
fall-through word — the branch executed one wrong instruction before reaching
the target. `CALL` link values were also off by one.

The fix was structural, not a patch in the top level: `dustin16_fetch_unit`
now exposes the instruction at the current PC combinationally and keeps only
the PC as state. `sim/tb_fetch_unit.sv` was updated to the new contract (515
directed + randomized checks). This is the only verified module whose
internal behavior was intentionally changed during integration; its ports are
unchanged.

---

## 5. Verification status

| Component | Implementation | Verification |
|-----------|----------------|--------------|
| Register file, ALU, adder hierarchy | done | module testbenches |
| Decoder, immediate generator, branch unit, control unit | done | module testbenches |
| PC, next-PC, incrementer, fetch unit | done | `tb_fetch_unit` (515 checks) |
| Instruction/data memory | done | `tb_memory` (13 checks) |
| CPU integration | done | `tb_cpu`, 13 directed programs, 50 random programs |
| Independent reference model | done | 23 Python unit tests + program runner |
| Assembler | done | 16 unit + 7 integration tests |
| Synthesis | done | `make synth` (Yosys, `check -assert`) |
| Exceptions/interrupts, byte addressing, pipelining | **planned** | — |
