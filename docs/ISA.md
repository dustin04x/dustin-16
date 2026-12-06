# DUSTIN-16 Instruction Set Architecture (ISA) v0.1

**Status:** Implemented and verified end-to-end. The complete single-cycle CPU (`rtl/core/dustin16_cpu.sv`), instruction and data memories, assembler (`tools/dustin16-as/`), and independent reference model all implement this specification. Program-level tests compare full architectural state against the reference model.
**Compatible with:** `dustin16_alu_16bit`, `dustin16_register_file`, `dustin16_cpu`.

This document is the authoritative instruction set specification for DUSTIN-16. It defines the programmer-visible model: registers, instruction encoding, memory model, program counter, flags, and the mapping of each instruction to the existing ALU and register-file hardware. The instruction decoder, PC, and control unit are implemented from this spec in `rtl/control/`.

---

## 1. Design philosophy

- **Reuse existing hardware unchanged.** Every instruction must be executable by the current 16-bit ALU and 16×16-bit register file without modifying any RTL.
- **16-bit fixed-width instructions** as the baseline. All instructions are exactly one 16-bit word.
- **Simple, regular encoding.** The top nibble (`[15:12]`) is the primary opcode; the remaining 12 bits are interpreted according to the opcode's format.
- **No architectural assumptions beyond the physical hardware.** Register 0 is writable (the register file permits it); there is no hardwired-zero register. All special-purpose roles (stack pointer, link register) are software conventions, not hardwired resources.
- **Explicit, unambiguous semantics.** PC advancement, branch offsets, immediate sign/zero extension, and flag updates are all precisely defined.

## 2. Register architecture

The processor provides **16 general-purpose 16-bit registers**, addressed by 4-bit register identifiers (`R0`–`R15`).

| Register | Name | Writable | Conventional role |
|----------|------|----------|-------------------|
| R0 | `r0` | Yes | General-purpose. **Not hardwired to zero.** Software must explicitly clear a register when a zero value is needed (e.g. `XOR r1, r1, r1`). |
| R1–R13 | `r1`–`r13` | Yes | General-purpose, caller-saved by convention. |
| R14 | `sp` | Yes | Stack pointer (software convention only; no dedicated SP hardware). |
| R15 | `lr` / `ra` | Yes | Link register / return address (software convention; used by `CALL`/`RET`). |

### Register conventions (enforced by software, not hardware)

- **R0 is writable.** The physical register file allows writing R0. The ISA does **not** reserve R0 as a constant-zero register, because doing so would require either modifying the register file or silently dropping writes to R0 — both violate the "do not modify existing RTL" rule. Software convention: do not rely on R0 being zero unless the program has explicitly cleared it.
- **Stack pointer:** R14 is used as `sp` by convention. `LOAD`/`STORE` with `sp` as the base register implement push/pop-style access. There is no auto-increment/decrement addressing mode in v0.1.
- **Link register:** R15 is used as `lr`/`ra` by convention. `CALL rs` writes the return address (`PC + 1`) into R15 before jumping; `RET` jumps to the address in R15.
- **Program counter:** The PC is not a general-purpose register. It is a separate 16-bit register in the fetch unit. It cannot be read or written directly by an instruction except via `CALL`/`RET`/branches.

### Status flags

Flags are **not** stored in a register or in the register file. They are separate 1-bit outputs of the ALU, captured by `dustin16_status_register` (outside the general-purpose register file) on instructions that update flags. Flags visible to the ISA:

| Flag | Meaning |
|------|---------|
| `Z` (Zero) | ALU result == 0 |
| `N` (Negative) | ALU result bit 15 (MSB) |
| `C` (Carry) | Unsigned carry out of bit 15; for SUB, `C=1` means no borrow (`a >= b`), `C=0` means borrow (`a < b`) |
| `V` (Overflow) | Signed two's-complement overflow |

## 3. Instruction encoding

All instructions are **16 bits wide**, word-addressed. Bit `[15]` is the MSB.

### Primary opcode

Bits `[15:12]` select the instruction format and operation. There are 16 opcode values; 14 are assigned, 2 reserved.

| Opcode | Mnemonic | Format | Category |
|--------|----------|--------|----------|
| `0000` | NOP | — | Control |
| `0001` | HALT | — | Control |
| `0010` | ADD | R | Arithmetic |
| `0011` | SUB | R | Arithmetic |
| `0100` | AND | R | Logical |
| `0101` | OR | R | Logical |
| `0110` | XOR | R | Logical |
| `0111` | NOT | R | Logical |
| `1000` | ADDI | I | Arithmetic (immediate) |
| `1001` | MOVI | I' | Data movement (immediate) |
| `1100` | LOAD | M | Memory |
| `1101` | STORE | M | Memory |
| `1110` | BRANCH | B | Control flow |
| `1111` | SPECIAL | S | Control |
| `1010` | (reserved) | — | — |
| `1011` | (reserved) | — | — |

Reserved opcodes `1010` and `1011` are undefined. In v0.1 the CPU signals `cpu_illegal_instruction`, commits no architectural side effects, and holds the PC on the offending word (no trap vector exists yet).

### Format R — Register-Register ALU

| Bits | Field | Width |
|------|-------|-------|
| 15:12 | Opcode | 4 |
| 11:8 | Destination (`rd`) | 4 |
| 7:4 | Source A (`rs1`) | 4 |
| 3:0 | Source B (`rs2`) | 4 |

Instructions: `ADD`, `SUB`, `AND`, `OR`, `XOR`, `NOT`.

For `NOT`, `rs2` is unused (don't-care); the ALU computes `~rs1`. For all others, both sources are used.

### Format I — Register-Immediate ALU (ADDI)

| Bits | Field | Width |
|------|-------|-------|
| 15:12 | Opcode (`1000`) | 4 |
| 11:8 | Destination (`rd`) | 4 |
| 7:4 | Source (`rs1`) | 4 |
| 3:0 | Immediate (`imm4`) | 4 |

Instruction: `ADDI rd, rs1, imm4`.

`imm4` is a **4-bit signed value**, sign-extended to 16 bits before use. Range: −8 to +7.

### Format I' — Load Immediate (MOVI)

| Bits | Field | Width |
|------|-------|-------|
| 15:12 | Opcode (`1001`) | 4 |
| 11:8 | Destination (`rd`) | 4 |
| 7:0 | Immediate (`imm8`) | 8 |

Instruction: `MOVI rd, imm8`.

`imm8` is an **8-bit unsigned value**, zero-extended to 16 bits. Range: 0 to 255.

> **Limitation noted.** A 16-bit fixed width cannot carry a full 16-bit immediate in one instruction. `MOVI` loads 0–255 directly; larger constants must be built from multiple instructions (e.g. load low byte, shift, OR high byte). This is an intentional v0.1 trade-off; a v1.0 extended-format could add 32-bit instructions for full-width immediates.

### Format M — Memory (LOAD / STORE)

| Bits | Field | Width |
|------|-------|-------|
| 15:12 | Opcode | 4 |
| 11:8 | Register (`rd` for LOAD, `rs` for STORE) | 4 |
| 7:4 | Base register (`base`) | 4 |
| 3:0 | Offset (`offset4`) | 4 |

Instructions: `LOAD`, `STORE`.

- `LOAD rd, base, offset4`: `rd ← memory[base + sext(offset4)]`
- `STORE rs, base, offset4`: `memory[base + sext(offset4)] ← rs`

`offset4` is **4-bit signed**, sign-extended to 16 bits. Range: −8 to +7 words.  
Effective address = `base + sext(offset4)`. Memory is word-addressable; every address is naturally word-aligned.

The effective-address addition (`base + offset`) is performed by the ALU using the ADD operation.

### Format B — Branch (PC-relative)

| Bits | Field | Width |
|------|-------|-------|
| 15:12 | Opcode (`1110`) | 4 |
| 11:8 | Condition (`cond`) | 4 |
| 7:0 | Offset (`offset8`) | 8 |

Instruction: `BRANCH cond, offset8` (assembly mnemonics map to `cond` values below).

`offset8` is an **8-bit signed value**, sign-extended to 16 bits. Range: −128 to +127 words.  
Branch target = `PC + sext(offset8)`, where `PC` is the address of the branch instruction itself.

Condition field encodings:

| `cond` | Mnemonic | Condition tested | Flags |
|--------|----------|------------------|-------|
| `0000` | BEQ | Branch if equal | `Z == 1` |
| `0001` | BNE | Branch if not equal | `Z == 0` |
| `0010` | BMI | Branch if minus (negative) | `N == 1` |
| `0011` | BPL | Branch if plus (not negative) | `N == 0` |
| `0100` | BCS | Branch if carry set | `C == 1` |
| `0101` | BCC | Branch if carry clear | `C == 0` |
| `0110` | BVS | Branch if overflow set | `V == 1` |
| `0111` | BVC | Branch if overflow clear | `V == 0` |
| `1000` | JMP | Unconditional jump | always taken |
| `1001`–`1111` | (reserved) | — | — |

Unsigned comparisons: after `SUB a, b`, `BCC` (C==0) means `a < b` unsigned (borrow), `BCS` (C==1) means `a >= b` unsigned (no borrow).  
Signed comparisons: after `SUB a, b`, `BMI` (N==1) approximates `a < b` signed when no overflow occurred (`V==0`). For full signed greater/less including overflow, software combines flag tests; v0.1 provides the primitive single-flag branches.

### Format S — Special / Control

| Bits | Field | Width |
|------|-------|-------|
| 15:12 | Opcode (`1111`) | 4 |
| 11:8 | Sub-opcode | 4 |
| 7:4 | Register (`rs`) | 4 |
| 3:0 | (unused / don't-care) | 4 |

Instruction: `SPECIAL subop, rs`.

Sub-opcode encodings:

| Sub-op | Mnemonic | Behavior | `rs` used? |
|--------|----------|----------|------------|
| `0000` | NOP | No operation (also opcode `0000`) | No |
| `0001` | HALT | Stop execution (also opcode `0001`) | No |
| `0010` | RET | `PC ← R15` (return from subroutine) | No |
| `0011` | JMP_R | `PC ← rs` (jump to register address) | Yes |
| `0100` | CALL | `R15 ← PC + 1; PC ← rs` (call subroutine) | Yes |
| `0101`–`1111` | (reserved) | — | — |

> Note: `NOP` and `HALT` appear both as dedicated opcodes (`0000`, `0001`) and as sub-opcodes `0000`/`0001` under SPECIAL. They are identical in behavior; the dedicated opcodes are preferred.

### MOV pseudo-instruction

There is no dedicated `MOV` opcode. `MOV rd, rs` is assembled as `OR rd, rs, rs` (Format R, OR opcode `0100`), since `rs | rs == rs`.

## 4. ALU integration

The ISA maps each arithmetic/logical instruction to an existing ALU opcode (`alu_16bit.sv`, bits `[2:0]` of `alu_op`). The ALU is **not modified**.

| Instruction | ALU `alu_op` | ALU operand A | ALU operand B | Result written to | Flags updated |
|-------------|--------------|---------------|---------------|-------------------|---------------|
| `ADD rd, rs1, rs2` | `3'b000` (ADD) | `rs1` | `rs2` | `rd` | Z, N, C, V |
| `SUB rd, rs1, rs2` | `3'b001` (SUB) | `rs1` | `rs2` | `rd` | Z, N, C, V |
| `AND rd, rs1, rs2` | `3'b010` (AND) | `rs1` | `rs2` | `rd` | Z, N, C=0, V=0 |
| `OR rd, rs1, rs2` | `3'b011` (OR) | `rs1` | `rs2` | `rd` | Z, N, C=0, V=0 |
| `XOR rd, rs1, rs2` | `3'b100` (XOR) | `rs1` | `rs2` | `rd` | Z, N, C=0, V=0 |
| `NOT rd, rs1` | `3'b101` (NOT A) | `rs1` | (unused) | `rd` | Z, N, C=0, V=0 |
| `ADDI rd, rs1, imm4` | `3'b000` (ADD) | `rs1` | `sext(imm4)` | `rd` | Z, N, C, V |
| `LOAD rd, base, off` | `3'b000` (ADD) | `base` | `sext(off)` | `rd` ← memory data (address only via ALU) | No |
| `STORE rs, base, off` | `3'b000` (ADD) | `base` | `sext(off)` | memory (data from `rs`) | No |

### Control signals generated during execution

| Signal | Source / derivation |
|--------|---------------------|
| ALU operand A | Register file read port A (`read_data_a`), selected by the instruction's `rs1`/`base` field |
| ALU operand B | Register file read port B (`read_data_b`), selected by `rs2`/`base`, OR sign-extended immediate (ADDI/LOAD/STORE) |
| ALU operation selector | Decoded from instruction opcode (table above) |
| Destination register | Instruction `rd` field |
| Register write enable | Asserted for all instructions that write a register (ADD, SUB, AND, OR, XOR, NOT, ADDI, MOVI, LOAD, CALL); deasserted for STORE, branches, NOP, HALT, RET, JMP_R |
| Flag update enable | Asserted for ALU-type instructions (ADD, SUB, AND, OR, XOR, NOT, ADDI); deasserted for MOVI, LOAD, STORE, branches, control |

## 5. Memory architecture

- **Data width:** 16 bits per word (matches register and ALU width).
- **Addressing:** Word-addressable. Every instruction and data item occupies one 16-bit word at one address.
- **Address width:** 16 bits → 65,536 words = 128 KiB address space (`0x0000`–`0xFFFF`).
- **Alignment:** All accesses are word-aligned by construction (addresses are word indices). No byte-level addressing in v0.1.
- **LOAD/STORE:** Base register plus 4-bit signed offset. Effective address = `base + sext(offset4)`. No auto-increment, no indexed, no absolute addressing in v0.1; absolute addresses are constructed by loading a base register (via `MOVI` + arithmetic) then using offset 0.
- **Memory is implemented** in `rtl/memory/`. Instruction memory has a zero-cycle combinational read; data memory has a zero-cycle read when `read_enable` is asserted and a one-cycle synchronous write. Both are 65,536 × 16 and are initialized from `$readmemh` images. See `docs/memory-architecture.md`.

## 6. Program counter semantics

- **PC width:** 16 bits.
- **Reset address:** `0x0000`. Execution begins at address 0 after reset.
- **Sequential advancement:** After each instruction, `PC ← PC + 1` (one word per instruction). Because memory is word-addressable, "one word" == one addressable unit == 2 bytes.
- **Jump:** `PC ← target` (absolute via register, or relative via branch offset).
- **Conditional branch:** If the condition is true, `PC ← PC + sext(offset8)`; otherwise `PC ← PC + 1`. Offset units are words; `PC` is the address of the branch instruction.
- **CALL:** `R15 ← PC + 1` (return address = address of the instruction after CALL), then `PC ← rs`.
- **RET:** `PC ← R15`.
- Instructions advance the PC by **one word** (not two bytes). PC values are word addresses.
- **HALT:** raises `cpu_halt`; fetch stops and the PC remains on the HALT word. No architectural state changes.
- **Illegal instruction:** reserved primary opcode, reserved branch condition, or reserved SPECIAL sub-operation raises `cpu_illegal_instruction`; no side effects and the PC remains on the offending word.
- **Execution model:** single-cycle. The instruction word presented to the decoder is always the word at the current PC; one instruction retires per rising edge. PC wraparound from `0xFFFF` to `0x0000` is natural 16-bit arithmetic.

## 7. Flags and conditions

### Flag updates

| Instruction class | Z | N | C | V |
|-------------------|---|---|---|---|
| ADD, SUB | ✓ | ✓ | ✓ | ✓ |
| AND, OR, XOR | ✓ | ✓ | 0 | 0 |
| NOT | ✓ | ✓ | 0 | 0 |
| ADDI | ✓ | ✓ | ✓ | ✓ |
| MOVI | — | — | — | — |
| LOAD, STORE | — | — | — | — |
| Branches, CALL, RET, NOP, HALT, JMP_R | read only | read only | read only | read only |

`C` and `V` are 0 for logical operations because the existing ALU hardwires them to 0 for AND/OR/XOR/NOT.

### Conditional branch conditions

Primitive conditions (single flag):

| Mnemonic | `cond` | Meaning | Use after |
|----------|--------|---------|-----------|
| BEQ | `0000` | `Z == 1` | `SUB` / `ADD` equality test |
| BNE | `0001` | `Z == 0` | inequality test |
| BMI | `0010` | `N == 1` | signed negative result |
| BPL | `0011` | `N == 0` | signed non-negative result |
| BCS | `0100` | `C == 1` | unsigned `a >= b` (no borrow) after SUB |
| BCC | `0101` | `C == 0` | unsigned `a < b` (borrow) after SUB |
| BVS | `0110` | `V == 1` | overflow occurred |
| BVC | `0111` | `V == 0` | no overflow |
| JMP | `1000` | always | unconditional jump |

Signed greater/less-than are not single-flag conditions because signed comparison depends on `N XOR V`. v0.1 exposes the primitive flags; software constructs compound conditions by testing multiple flags sequentially. This avoids adding flag-combination hardware not present in the current ALU.

## 8. Example assembly and machine-code encodings

| Assembly | Encoding (hex) | Binary | Notes |
|----------|---------------|--------|-------|
| `NOP` | `0x0000` | `0000 0000 0000 0000` | Opcode 0x0 |
| `HALT` | `0x1000` | `0001 0000 0000 0000` | Opcode 0x1 |
| `ADD r1, r2, r3` | `0x2123` | `0010 0001 0010 0011` | rd=1, rs1=2, rs2=3 |
| `SUB r4, r5, r6` | `0x3456` | `0011 0100 0101 0110` | rd=4, rs1=5, rs2=6 |
| `AND r1, r2, r3` | `0x4123` | `0100 0001 0010 0011` | |
| `OR r1, r2, r3` | `0x5123` | `0101 0001 0010 0011` | |
| `XOR r1, r2, r3` | `0x6123` | `0110 0001 0010 0011` | |
| `NOT r1, r2` | `0x7120` | `0111 0001 0010 0000` | rs2=0 (don't-care) |
| `ADDI r1, r2, 5` | `0x8125` | `1000 0001 0010 0101` | imm4=5 |
| `ADDI r1, r2, -3` | `0x812D` | `1000 0001 0010 1101` | imm4=0xD sign-extended = −3 |
| `MOVI r1, 100` | `0x9164` | `1001 0001 0110 0100` | imm8=100 (0x64) |
| `LOAD r1, r2, 3` | `0xC123` | `1100 0001 0010 0011` | rd=1, base=2, off=3 |
| `STORE r1, r2, 3` | `0xD123` | `1101 0001 0010 0011` | rs=1, base=2, off=3 |
| `BEQ +10` | `0xE00A` | `1110 0000 0000 1010` | cond=BEQ, offset8=10 |
| `BCC −5` | `0xE5FB` | `1110 0101 1111 1011` | cond=BCC, offset8=0xFB=−5 |
| `JMP +20` | `0xE814` | `1110 1000 0001 0100` | cond=JMP, offset8=20 |
| `RET` | `0xF200` | `1111 0010 0000 0000` | subop=RET, rs unused |
| `JMP_R r5` | `0xF350` | `1111 0011 0101 0000` | subop=JMP_R, rs=5 |
| `CALL r5` | `0xF450` | `1111 0100 0101 0000` | subop=CALL, rs=5 |

## 9. Validation

A machine-readable validation script (`scripts/validate_isa.py`) checks the specification for internal consistency:

1. **No duplicate opcodes** — each assigned opcode is unique; reserved opcodes are explicitly marked.
2. **No overlapping fields** — within each format, field bit ranges are disjoint and cover exactly 16 bits.
3. **Register identifiers fit in 4 bits** — all register fields are 4 bits (values 0–15).
4. **Every instruction has a defined operand interpretation** — each mnemonic maps to exactly one format with defined fields.
5. **Immediate width and extension defined** — `imm4` sign-extended (ADDI, LOAD/STORE offset), `imm8` zero-extended (MOVI), `offset8` sign-extended (branch).
6. **Branch offset signedness and units defined** — `offset8` signed, units = words, relative to branch instruction's PC.
7. **ALU mappings match the existing ALU** — every ISA ALU opcode corresponds to a real `alu_16bit.sv` `alu_op` value (`000`–`101`); reserved `110`/`111` are never used by the ISA.
8. **Reserved encodings have defined behavior** — opcodes `1010`/`1011` and SPECIAL subops `0101`–`1111` are documented as reserved (trap / undefined).

The validation script encodes every example above and re-decodes it to confirm round-trip correctness.

### Running validation

```fish
python3 scripts/validate_isa.py
```

Expected output: all checks pass, no errors.

## 10. Files

| File | Purpose |
|------|---------|
| `docs/ISA.md` | This specification (authoritative ISA) |
| `docs/cpu-architecture.md` | CPU integration, execution model, datapath |
| `docs/memory-architecture.md` | Memory model, latency, image format |
| `docs/interfaces.md` | Module interface contracts |
| `docs/assembler.md` | Assembler syntax and formats |
| `docs/verification.md` | Verification strategy and program suites |
| `docs/images/isa-instruction-formats.dot` | Graphviz source: instruction format bit layouts |
| `docs/images/isa-instruction-formats.svg` | Rendered diagram of the formats |
| `scripts/validate_isa.py` | Machine-readable validation of the ISA spec |
| `rtl/core/dustin16_cpu.sv` | Complete CPU top level |
| `tools/dustin16-as/` | Rust assembler |
| `tools/refmodel/` | Independent Python reference model |
| `tools/runner/` | Program runner and randomized suite |

## 11. Roadmap

| Milestone | Status |
|-----------|--------|
| M1: 1-bit full adder | Done |
| M2: Hierarchical 16-bit adder | Done |
| M3: 16-bit ALU | Done |
| M4: 16×16 register file | Done |
| M5: ISA specification v0.1 | Done |
| M6A: Instruction decoder + control path | Done |
| M6B: Program counter & instruction fetch | Done |
| M7: Memory interface (LOAD/STORE) | Done |
| M8: CPU integration + system testbench | Done |
| M9: Rust assembler | Done |
| M10: Independent reference model + program/random verification | Done |
| M11: Exceptions, byte addressing, pipelining | Planned |
