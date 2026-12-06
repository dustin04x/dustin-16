# DUSTIN-16

A custom 16-bit CPU built from the ground up for learning digital hardware design.

---

## Description

DUSTIN-16 is an educational project that constructs a 16-bit CPU entirely from scratch using SystemVerilog. The goal is to learn digital hardware design by implementing every component — starting with basic arithmetic units and progressing through the ALU, register file, instruction decode, control logic, and memory interface. No third-party IP cores or pre-built CPU frameworks are used; every module is written and verified by hand.

This repository currently contains verified arithmetic building blocks: a 4-bit ripple-carry adder, a 16-bit ripple-carry adder built hierarchically from four 4-bit blocks, a 16-bit ALU (ADD/SUB/AND/OR/XOR/NOT) that reuses the 16-bit adder, a 16×16-bit register file with dual-read/single-write ports, and the control path: instruction decoder (`dustin16_instruction_decoder`), immediate generator (`dustin16_immediate_generator`), branch unit (`dustin16_branch_unit`), and control unit (`dustin16_control_unit`). An ISA v0.1 specification (`docs/ISA.md`) defines the machine-code encoding, register conventions, memory model, program counter semantics, and flag behavior.

---

## Project Status

| Category      | Items                                                                                           |
|---------------|--------------------------------------------------------------------------------------------------|
| **Implemented** | `dustin16_full_adder` (1-bit full adder, `rtl/alu/full_adder.sv`)<br>`dustin16_adder_4bit` (4-bit ripple-carry adder, `rtl/alu/adder_4bit.sv`, internal `carry[2:0]`, `carry_in` at bit 0, `carry_out` from bit 3)<br>`dustin16_adder_16bit` (16-bit ripple-carry adder, `rtl/alu/adder_16bit.sv`, four `dustin16_adder_4bit` blocks chained via `carry[3:0]`)<br>`dustin16_alu_16bit` (16-bit ALU, `rtl/alu/alu_16bit.sv`, ADD/SUB/AND/OR/XOR/NOT via one `dustin16_adder_16bit` + logical units)<br>`dustin16_register_file` (16×16-bit register file, `rtl/registers/register_file_16bit.sv`, sync active-high reset, `write_enable`, dual async read ports, reg 0 writable)<br>`dustin16_instruction_decoder` (opcode/field/classification decode, `rtl/control/instruction_decoder.sv`)<br>`dustin16_immediate_generator` (4-way immediate sign/zero extension, `rtl/control/immediate_generator.sv`)<br>`dustin16_branch_unit` (9 branch conditions + reserved detection, `rtl/control/branch_unit.sv`)<br>`dustin16_control_unit` (control signals, PC mux, link write, halt, `rtl/control/control_unit.sv`)<br>`dustin16_pc_incrementer` (combinational PC + 1, `rtl/control/pc_incrementer.sv`)<br>`dustin16_program_counter` (16-bit PC, sync active-high reset, write enable, `rtl/control/program_counter.sv`)<br>`dustin16_next_pc` (next-PC selection: sequential/branch/jump/return, `rtl/control/next_pc.sv`)<br>`dustin16_fetch_unit` (fetch unit integrating PC, next-PC, instruction memory interface, `rtl/control/fetch_unit.sv`)<br>Self-checking testbenches (`sim/tb_full_adder.sv`, `sim/tb_adder_4bit.sv`, `sim/tb_adder_16bit.sv`, `sim/tb_alu_16bit.sv`, `sim/tb_register_file_16bit.sv`, `sim/tb_instruction_decoder.sv`, `sim/tb_immediate_generator.sv`, `sim/tb_branch_unit.sv`, `sim/tb_control_unit.sv`, `sim/tb_program_counter.sv`, `sim/tb_pc_incrementer.sv`, `sim/tb_next_pc.sv`, `sim/tb_fetch_unit.sv`)<br>VCD waveform outputs (`build/adder_4bit.vcd`, `build/adder_16bit.vcd`, `build/alu_16bit.vcd`, `build/register_file_16bit.vcd`, `build/instruction_decoder.vcd`, `build/immediate_generator.vcd`, `build/branch_unit.vcd`, `build/control_unit.vcd`, `build/program_counter.vcd`, `build/pc_incrementer.vcd`, `build/next_pc.vcd`, `build/fetch_unit.vcd`)<br>Architectural block diagrams, ripple-carry flow diagram, ALU block diagram, register file block diagram, ISA diagrams (instruction formats, opcode map, register map, memory addressing, flags/conditions, execution flow, datapath), PC/fetch architecture diagram, Yosys gate-level schematics, static timing diagram SVG |
| **Planned**   | Memory interface (instruction/data RAM, LOAD/STORE)<br>Full CPU integration & system-level testbench |

> **Note:** The 4-bit adder is a *building block*, not the completed CPU. No CPU-level features (registers, instruction set, control flow) exist yet.

---

## Architecture

![4-bit ripple-carry adder architecture](docs/images/adder-4bit-architecture.svg)

*Architectural block diagram: four `dustin16_full_adder` stages (`fa0`–`fa3`) with the carry chain rippling from `carry_in` through `carry[0]`, `carry[1]`, `carry[2]` to `carry_out`. Operand bits `a[3:0]`, `b[3:0]` feed each stage; sum bits `sum[3:0]` exit each stage. This is a structural view, not a gate-level schematic.*

---

## The 4-Bit Ripple-Carry Adder

### Half Adder vs. Full Adder

A **half adder** adds two bits (`a`, `b`) producing `sum = a ^ b` and `carry = a & b`. It cannot accept an incoming carry, so it cannot be chained.

A **full adder** adds three bits (`a`, `b`, `carry_in`):

```text
sum       = a ^ b ^ carry_in
carry_out = (a & b) | ((a ^ b) & carry_in)
```

The `dustin16_full_adder` module computes an intermediate `partial_sum = a ^ b`, then reuses it:

```systemverilog
assign partial_sum = a ^ b;
assign sum         = partial_sum ^ carry_in;
assign carry_out   = (a & b) | (partial_sum & carry_in);
```

### Ripple-Carry Chain

The 4-bit adder (`dustin16_adder_4bit`) instantiates four full adders. The carry ripples leftward (toward more significant bits):

```text
carry_in → fa0 → fa1 → fa2 → fa3 → carry_out
       carry[0]  carry[1]  carry[2]
```

- `fa0` adds `a[0]`, `b[0]`, `carry_in` → produces `carry[0]`
- `fa1` adds `a[1]`, `b[1]`, `carry[0]`  → produces `carry[1]`
- `fa2` adds `a[2]`, `b[2]`, `carry[1]`  → produces `carry[2]`
- `fa3` adds `a[3]`, `b[3]`, `carry[2]`  → produces `carry_out`

This is why it is called a **ripple-carry** adder: each stage waits for the carry from the stage to its right.

### Why Five Bits?

Adding two 4-bit numbers can produce a 5-bit result:

```text
  1111  (15)
+ 0001  ( 1)
-------
 1 0000 (16)
```

The lower four bits are `sum[3:0]` = `0000`; the fifth bit is `carry_out` = `1`. The full result is the 5-bit concatenation `{carry_out, sum}`. The testbench compares against a 5-bit expected value computed the same way.

[Full from-scratch guide → `docs/adder-design.md`](docs/adder-design.md)

![ripple-carry flow](docs/images/ripple-carry-flow.svg)

*Focused carry-propagation diagram: `carry_in` enters at bit 0, ripples through FA0–FA3 via internal `carry[0..2]`, exits as `carry_out`.*

---

## The 16-Bit Ripple-Carry Adder (Hierarchical)

The 4-bit adder is a building block, not a dead end. The 16-bit adder (`dustin16_adder_16bit`) composes **four verified `dustin16_adder_4bit` blocks** (`add0`–`add3`) into a wider ripple-carry chain. Each block owns four bits of the sum; the carry ripples from one block to the next:

```text
carry_in → add0(bits 3:0) → add1(bits 7:4) → add2(bits 11:8) → add3(bits 15:12) → carry_out
          carry[0]          carry[1]         carry[2]
```

- `add0` adds `a[3:0]`, `b[3:0]`, `carry_in` → produces `carry[0]`
- `add1` adds `a[7:4]`, `b[7:4]`, `carry[0]` → produces `carry[1]`
- `add2` adds `a[11:8]`, `b[11:8]`, `carry[1]` → produces `carry[2]`
- `add3` adds `a[15:12]`, `b[15:12]`, `carry[2]` → produces `carry_out` (the 17th bit)

The result is the 17-bit concatenation `{carry_out, sum}`. No new full-adder logic is written — the 16-bit module wires together existing, verified 4-bit blocks. That is the point of hierarchical design: each layer is verified once, then reused.

![16-bit adder architecture](docs/images/adder-16bit-architecture.svg)

*Hierarchical block diagram: four `dustin16_adder_4bit` blocks (`add0`–`add3`) chained by the internal carry bus `carry[3:0]`. This is a structural view, not a gate-level schematic.*

### Verification

The 16-bit testbench (`sim/tb_adder_16bit.sv`) uses a reusable `run_test` task that applies inputs, waits for combinational settle, compares `{carry_out, sum}` against a 17-bit expected value using case inequality (`!==`), and counts pass/fail.

Directed tests cover: zero + zero, maximum + one (full carry propagation), carry stopping at a 4-bit boundary, carry entering a new 4-bit block, alternating `0xAAAA + 0x5555`, high-bit overflow `0x8000 + 0x8000`, all ones + all ones, and maximum operands with `carry_in`. Plus 1,000 deterministic pseudo-random cases with a fixed seed (`32'h12345678`) for reproducibility.

```
---------------------------------------------
Total tests: 1012
Passed:      1012
Failed:      0
---------------------------------------------
```

The VCD (`build/adder_16bit.vcd`) records the top-level signals plus the internal `dut.carry[3:0]` bus so you can watch the carry ripple across blocks in GTKWave.


---

## The 16-Bit Arithmetic Logic Unit (ALU)

The ALU (`dustin16_alu_16bit`) is DUSTIN-16's computational datapath. It operates on two 16-bit operands (`a`, `b`) selected by a 3-bit operation code (`alu_op`) and produces a 16-bit result plus four status flags.

**Key design principle:** the existing `dustin16_adder_16bit` is instantiated **exactly once** and shared by both ADD and SUB. No separate subtractor or second adder is written. Logical operations (AND, OR, XOR, NOT) are computed independently and do not touch the adder.

### Operation codes

| `alu_op` | Operation | Description |
|----------|-----------|-------------|
| 3'b000   | ADD       | `a + b` |
| 3'b001   | SUB       | `a - b` = `a + ~b + 1` |
| 3'b010   | AND       | `a & b` |
| 3'b011   | OR        | `a | b` |
| 3'b100   | XOR       | `a ^ b` |
| 3'b101   | NOT A     | `~a` |
| 3'b110   | Reserved  | deterministic zero result |
| 3'b111   | Reserved  | deterministic zero result |

### Two's-complement subtraction

SUB reuses the adder by inverting `B` and asserting carry-in:

```
A - B  =  A + (~B + 1)
```

The adder computes `a + ~b + 1` with `carry_in = 1`. The adder's `carry_out` is reused directly as the ALU's `carry_out`, interpreted with the conventional unsigned **no-borrow** semantics: `carry_out = 1` means `a >= b` (no borrow), `carry_out = 0` means `a < b` (borrow occurred).

### Status flags

All four flags are computed from the final result and the arithmetic path:

| Flag | Meaning | ADD / SUB | Logical / Reserved |
|------|---------|-----------|-------------------|
| `zero` | Result equals 0 | from result | from result |
| `negative` | MSB of result (`result[15]`) | from result | from result |
| `carry_out` | Unsigned carry / no-borrow | adder `carry_out` | `0` |
| `overflow` | Signed two's-complement overflow | see below | `0` |

**Overflow** (signed two's-complement) is distinct from carry:

- **ADD:** `~(a[15] ^ b[15]) & (result[15] ^ a[15])` — overflow when both operands have the same sign but the result differs.
- **SUB:** `(a[15] ^ b[15]) & (result[15] ^ a[15])` — overflow when operands differ in sign but the result matches the wrong sign.

Carry is an **unsigned** concept (borrow for SUB); overflow is a **signed** concept. They can differ: e.g. `0x7FFF + 0x0001 = 0x8000` sets overflow but not carry.

![16-bit ALU architecture](docs/images/alu-16bit-architecture.svg)

*Hierarchical block diagram: operands feed a shared 16-bit adder (with B-inversion for SUB) and independent logical units; a result mux selects by `alu_op`; status flags are generated from the result and adder outputs. This is a structural view, not a gate-level schematic.*

### Verification

The ALU testbench (`sim/tb_alu_16bit.sv`) uses a reusable `run_test` task that applies inputs, waits for combinational settle, computes expected values independently from the DUT, and compares all five outputs (`result`, `zero`, `negative`, `carry_out`, `overflow`) using case inequality (`!__`).

Directed tests cover every operation with zero operands, maximum operands, alternating patterns, sign-bit results, zero results, and arithmetic edge cases (`0x7FFF + 1`, `0x8000 + 0x8000`, `3 - 5`, `0 - 1`, `0x8000 - 1`, `0x7FFF - 0xFFFF`), plus both reserved opcodes. Plus **1,000 deterministic pseudo-random cases per valid operation** (seed `32'h12345678`, 6,000 random cases total):

```
---------------------------------------------
Total passed: 6031
Total failed: 0
---------------------------------------------
Per-opcode results:
  000 ADD : passed=1007 failed=0
  001 SUB : passed=1007 failed=0
  010 AND : passed=1004 failed=0
  011 OR  : passed=1004 failed=0
  100 XOR : passed=1004 failed=0
  101 NOT : passed=1003 failed=0
  110 RSV : passed=1 failed=0
  111 RSV : passed=1 failed=0
```
The VCD (`build/alu_16bit.vcd`) records all ALU inputs, outputs, and status flags for interactive GTKWave inspection.



---

## The 16-Bit Register File

The register file (`dustin16_register_file`) is DUSTIN-16's general-purpose storage: **16 registers of 16 bits each** (`regs[15:0]`), addressed by a 4-bit index.

### Interface

| Signal | Direction | Width | Description |
|--------|-----------|-------|-------------|
| `clk` | Input | 1 | Rising-edge clock |
| `rst` | Input | 1 | Synchronous active-high reset |
| `write_enable` | Input | 1 | Write strobe; sampled at `posedge clk` |
| `read_addr_a` | Input | 4 | Asynchronous read port A address |
| `read_addr_b` | Input | 4 | Asynchronous read port B address |
| `write_addr` | Input | 4 | Write address (sampled at `posedge clk`) |
| `write_data` | Input | 16 | Write data (sampled at `posedge clk`) |
| `read_data_a` | Output | 16 | Asynchronous read port A data |
| `read_data_b` | Output | 16 | Asynchronous read port B data |

### Behavior

- **Reset:** synchronous, active-high. All 16 registers are cleared to `16'h0000` on `posedge clk` when `rst = 1`.
- **Write:** sampled at `posedge clk`. When `write_enable = 1`, `write_data` is stored into `regs[write_addr]`. When `write_enable = 0`, no write occurs.
- **Read:** purely combinational / asynchronous. `read_data_a = regs[read_addr_a]` and `read_data_b = regs[read_addr_b]` update whenever the address changes. No clock or write_enable gating.
- **Register 0:** writable — there is no hardwired zero register.

![16-bit register file architecture](docs/images/register-file-architecture.svg)

*Architectural block diagram: 16 × 16-bit storage with sync write (`clk`, `rst`, `write_enable`, `write_addr`, `write_data`) and two independent asynchronous read ports (`read_addr_a`/`read_data_a`, `read_addr_b`/`read_data_b`). This is a structural view, not a gate-level schematic.*

### Verification

The testbench (`sim/tb_register_file_16bit.sv`) runs **4,056 directed + randomized tests** covering:

- Reset clears all registers
- Single write then read on port A and port B
- Simultaneous writes to different addresses
- Writes with `write_enable = 0` (no change)
- Write then read the same register
- Register 0 is writable (reads back the written value)
- Repeated writes to the same address (last write wins)
- Boundary addresses (reg 0 and reg 15)
- Reset after populating (clears all registers back to zero)
- 2,000 randomized operations (random we/addr/data pairs) with fixed seed `32'hDEADBEEF`

```
Passed: 4056, Failed: 0
```

The VCD (`build/register_file_16bit.vcd`) records all inputs, outputs, and the internal `regs` memory for interactive GTKWave inspection.



---

## Control Path: Decoder, Immediate Generator, Branch Unit, Control Unit

The control path (`rtl/control/`) decodes instructions and generates all control signals for the CPU datapath.

### Instruction Decoder (`dustin16_instruction_decoder`)

Decodes the 16-bit instruction word into:
- **Primary opcode** (`[15:12]`) and all operand fields (rd, rs1, rs2, imm4, imm8, base, offset4, cond, offset8, subop)
- **Format classification**: R, I, I′, M, B, S
- **Instruction class**: ALU, memory, branch, control
- **Individual decodes**: ADD, SUB, AND, OR, XOR, NOT, ADDI, MOVI, LOAD, STORE, NOP, HALT, RET, JMP_R, CALL
- **Error detection**: illegal opcodes (0xA, 0xB), reserved branch conditions (1001–1111), reserved SPECIAL sub-ops (0101–1111)

### Immediate Generator (`dustin16_immediate_generator`)

4-way immediate extension selected by a 2-bit `sel`:
- `00`: imm4 sign-extended to 16 bits (ADDI)
- `01`: imm8 zero-extended to 16 bits (MOVI)
- `10`: offset4 sign-extended to 16 bits (LOAD/STORE address)
- `11`: offset8 sign-extended to 16 bits (branch PC-relative)

### Branch Unit (`dustin16_branch_unit`)

Evaluates 9 branch conditions (BEQ, BNE, BMI, BPL, BCS, BCC, BVS, BVC, JMP) from the Z, N, C, V flags. Reserved conditions (1001–1111) are never taken and flagged as invalid.

### Control Unit (`dustin16_control_unit`)

Generates all datapath control signals from decoded instruction fields:
- Register write enable, address, and data mux (ALU result / immediate / memory / PC+1)
- ALU operation and operand-B select (register vs. immediate)
- Flag update enable
- Memory read/write enables
- PC next select (sequential / branch / jump / return)
- Link write enable (CALL writes PC+1 to R15)
- Halt and illegal-instruction outputs

All control signals have deterministic defaults (inactive) when no valid instruction is recognized.

![ISA datapath relationship](docs/images/isa-datapath.svg)

*How the ISA maps onto the existing hardware: instruction register → control unit → register file / ALU / PC / (future) data memory. Status flags flow from the ALU back to the control unit for branch decisions.*

### Verification

All four control-path modules are verified with self-checking testbenches:

| Module | Tests | Passed | Failed |
|--------|-------|--------|--------|
| `dustin16_instruction_decoder` | 528 | 528 | 0 |
| `dustin16_immediate_generator` | 526 | 526 | 0 |
| `dustin16_branch_unit` | 528 | 528 | 0 |
| `dustin16_control_unit` | 20 | 20 | 0 |

```
---------------------------------------------
Total control-path tests: 1602
Total failed: 0
---------------------------------------------
```

The decoder testbench checks all 16 opcodes, field extraction, format/classification consistency, reserved opcode/branch/subop detection, plus 500 deterministic pseudo-random consistency tests. The immediate generator tests all four sign/zero-extension modes with boundary values (−8..+7, 0..255, −128..+127) plus 500 random cases. The branch unit tests all 9 valid conditions plus all 7 reserved conditions across all flag combinations, plus 500 random cases. The control unit tests all 16 instruction types (NOP, HALT, ADD, SUB, AND, OR, XOR, NOT, ADDI, MOVI, LOAD, STORE, CALL, RET, JMP_R, branch taken/not-taken) plus illegal opcode, register 0 and register 15 destinations.

The VCD files (`build/instruction_decoder.vcd`, `build/immediate_generator.vcd`, `build/branch_unit.vcd`, `build/control_unit.vcd`) record all inputs, outputs, and internal signals for interactive GTKWave inspection.

---

## Program Counter & Instruction Fetch

The PC & fetch unit (`rtl/control/`) implements the program counter and instruction fetch stage of the DUSTIN-16 CPU.

### Program Counter (`dustin16_program_counter`)

16-bit PC register with:
- **Clock** input (`clk`)
- **Synchronous active-high reset** (`rst`) — resets PC to `16'h0000`
- **Write enable** (`write_enable`) — when 0, PC holds its current value
- **Next-PC input** (`next_pc` [15:0])
- **PC output** (`pc` [15:0])

### PC Incrementer (`dustin16_pc_incrementer`)

Combinational 16-bit incrementer:
- **Input:** `pc` [15:0]
- **Output:** `pc_plus1` [15:0] = `pc + 1`
- Correct 16-bit wraparound (`0xFFFF` → `0x0000`)
- No sequential state

### Next-PC Selection (`dustin16_next_pc`)

Combinational next-PC mux driven by `pc_next_sel` from the control unit:

| `pc_next_sel` | Operation | Source |
|---|---|---|
| `00` | Sequential | `pc + 1` |
| `01` | Branch | `pc + sext(offset8)` |
| `10` | Register jump | `reg_jump_target` |
| `11` | Return | `ret_target` (R15) |

Unknown/reserved encodings default to sequential (PC + 1). Branch target = `PC + sext(offset8)`, where PC is the address of the branch instruction itself (not PC+1).

### Fetch Unit (`dustin16_fetch_unit)

Integrates the PC, incrementer, and next-PC mux into a fetch stage:

- **Outputs current PC** as the instruction-memory address (`pc`)
- **Accepts instruction** from instruction memory (`instruction_in` [15:0])
- **Exposes fetched instruction** (`instruction` [15:0], registered)
- **Fetch valid** (`fetch_valid`) — asserted when `fetch_enable` is high
- **Fetch enable** (`fetch_enable`) — gates PC advancement and instruction capture
- Reset clears PC to 0 and `fetch_valid` to 0

The instruction-memory interface is intentionally separate from the fetch logic — no instruction RAM is implemented in this milestone. A future RAM/ROM module can connect to `pc` (address) and `instruction_in` (data) without redesigning the fetch unit.

![PC & fetch architecture](docs/images/pc-fetch-architecture.svg)

*Fetch unit: PC register → next-PC mux → PC (instruction memory address). Instruction memory responds with `instruction_in`, captured into the registered `instruction` output when `fetch_enable` is asserted. Control signals (`pc_next_sel`, branch offset, jump target, return target) come from the control unit.*

### Verification

| Module | Tests | Passed | Failed |
|--------|-------|--------|--------|
| `dustin16_pc_incrementer` | 507 | 507 | 0 |
| `dustin16_program_counter` | 209 | 209 | 0 |
| `dustin16_next_pc` | 515 | 515 | 0 |
| `dustin16_fetch_unit` | 316 | 316 | 0 |

```
---------------------------------------------
Total PC/fetch tests: 1547
Total failed: 0
---------------------------------------------
```

Directed tests cover: reset to zero, sequential advancement, positive/negative branch offsets, zero offset, branch at address zero, wraparound from 0xFFFF, register jump, RET via R15, CALL target, HALT/hold, reset priority. Plus 1,300+ deterministic pseudo-random tests across all modules.

The VCD files (`build/program_counter.vcd`, `build/pc_incrementer.vcd`, `build/next_pc.vcd`, `build/fetch_unit.vcd`) record all inputs and outputs for interactive GTKWave inspection.

---

DUSTIN-16 now has a formal instruction set specification in `docs/ISA.md`. The ISA is designed to be implementable using only the existing verified hardware — the 16-bit ALU and the 16×16-bit register file — with no RTL changes required.

![ISA instruction execution flow](docs/images/isa-execution-flow.svg)

*End-to-end execution flow: fetch 16-bit word from instruction memory, decode the opcode and operand fields, read the register file, execute in the ALU or memory, write back, and advance the PC.*

### Design highlights

- **16-bit fixed-width instructions** — every instruction is one 16-bit word; the top nibble (`[15:12]`) is the primary opcode.
- **16 general-purpose 16-bit registers** (R0–R15), 4-bit register identifiers. R0 is writable (no hardwired zero).
- **Two asynchronous read ports, one synchronous write port** — matches the register file exactly.
- **ALU ops reused directly** — ADD/SUB/AND/OR/XOR/NOT map 1:1 to existing `alu_16bit.sv` opcodes; the ALU is not modified.
- **Separate status flags** (Z, N, C, V) held outside the register file; conditional branches test single flags.
- **Word-addressable memory** — 16-bit words, 16-bit address space (65,536 words), base + 4-bit signed offset addressing for LOAD/STORE.
- **16-bit PC** — reset at 0x0000, advances one word per instruction; PC-relative branches, CALL/RET via link register R15.

![ISA register map](docs/images/isa-register-map.svg)

*Register map: 16 general-purpose registers (R0–R15). R14 = stack pointer, R15 = link register by software convention. PC and status flags live outside the register file.*

### Instruction formats

| Format | Bits [15:12] | Instructions | Layout |
|--------|-------------|--------------|--------|
| R | 0x2–0x7 | ADD, SUB, AND, OR, XOR, NOT | opcode(4) + rd(4) + rs1(4) + rs2(4) |
| I | 0x8 | ADDI | opcode(4) + rd(4) + rs1(4) + imm4(4, signed) |
| I' | 0x9 | MOVI | opcode(4) + rd(4) + imm8(8, unsigned) |
| M | 0xC, 0xD | LOAD, STORE | opcode(4) + reg(4) + base(4) + offset4(4, signed) |
| B | 0xE | BEQ, BNE, BMI, BPL, BCS, BCC, BVS, BVC, JMP | opcode(4) + cond(4) + offset8(8, signed) |
| S | 0xF | NOP, HALT, RET, JMP_R, CALL | opcode(4) + subop(4) + rs(4) + unused(4) |
| — | 0xA, 0xB | reserved | undefined (trap) |

![ISA instruction formats](docs/images/isa-instruction-formats.svg)

*Instruction format bit layouts: primary opcode at [15:12], operand fields interpreted per format. Blue = opcode, green = destination register, amber = source register, red = immediate/offset, orange = branch condition, gray = unused.*

![ISA opcode map](docs/images/isa-opcode-map.svg)

*Opcode map: all 16 primary opcodes at a glance. Assigned opcodes are colored by category (blue = ALU arithmetic, green = data movement, amber = memory, orange = control flow); gray = reserved.*

### Status flags

![ISA status flags and branch conditions](docs/images/isa-flags-conditions.svg)

*Status flags (Z, N, C, V) produced by the ALU and consumed by the branch condition mux. Each branch condition tests a single flag; signed comparisons require combining flags in software.*

| Flag | Meaning | Updated by |
|------|---------|------------|
| Z | Result == 0 | ADD, SUB, AND, OR, XOR, NOT, ADDI |
| N | Result bit 15 | ADD, SUB, AND, OR, XOR, NOT, ADDI |
| C | Unsigned carry / no-borrow | ADD, SUB, ADDI |
| V | Signed overflow | ADD, SUB, ADDI |

Logical operations force C=0 and V=0 (as the existing ALU does).

### Memory addressing

![ISA memory addressing](docs/images/isa-memory-addressing.svg)

*Memory addressing: base register plus 4-bit signed offset forms the effective address. LOAD reads from memory into a register; STORE writes a register to memory. All accesses are word-aligned.*

### Example encodings

| Assembly | Machine code | Notes |
|----------|-------------|-------|
| `NOP` | `0x0000` | No operation |
| `ADD r1, r2, r3` | `0x2123` | rd=1, rs1=2, rs2=3 |
| `ADDI r1, r2, -3` | `0x812D` | imm4=0xD sign-extended = −3 |
| `MOVI r1, 100` | `0x9164` | imm8=100 (0x64) zero-extended |
| `LOAD r1, r2, 3` | `0xC123` | rd=1, base=2, offset=+3 words |
| `BEQ +10` | `0xE00A` | Branch if Z==1, PC-relative +10 words |
| `CALL r5` | `0xF450` | R15 ← PC+1, PC ← r5 |
| `RET` | `0xF200` | PC ← R15 |

![ISA datapath relationship](docs/images/isa-datapath.svg)

*How the ISA maps onto the existing hardware: instruction register → control unit → register file / ALU / PC / (future) data memory. Status flags flow from the ALU back to the control unit for branch decisions.*

Full opcode table, binary layouts, flag semantics, PC semantics, and validation results are in [`docs/ISA.md`](docs/ISA.md). A machine-readable validation script (`scripts/validate_isa.py`) confirms the spec has no duplicate opcodes, no overlapping fields, and all example encodings round-trip correctly.




---

## Waveform Visualization

![4-bit adder waveform](docs/images/adder-4bit-waveform.svg)

**This is a static SVG rendered from REAL simulation data in `build/adder_4bit.vcd`** (not an interactive viewer). The Python script `scripts/vcd_waveform.py` parses the VCD, locates four hand-picked test vectors by their actual input values, samples every signal at the settling edge, and draws a self-contained dark-themed timing diagram. The VCD remains the source for interactive GTKWave inspection.

### Highlighted Vectors (real values from the VCD)

| # | `a` | `b` | `carry_in` | `sum` | `carry_out` | Notes |
|---|-----|-----|------------|-------|-------------|-------|
| 1 | 0   | 0   | 0          | 0000  | 0           | Baseline: all zeros |
| 2 | 7   | 1   | 0          | 1000  | 0           | `carry[2:0]` = `111` (ripple through stages 0–2, stops at stage 3) |
| 3 | 15  | 1   | 0          | 0000  | 1           | `1111 + 0001 = 1 0000`; `carry[2:0]` = `111`, `carry_out` = 1 |
| 4 | 10  | 5   | 1          | 0000  | 1           | `1010 + 0101 + 1 = 1 0000`; `carry[2:0]` = `111`, `carry_out` = 1 |

Vectors 3 and 4 both produce `carry_out = 1`, demonstrating the 5-bit result `{1, 0000}` = 16.

### Signal Color Legend

| Color | Signals | Role |
|-------|---------|------|
| Blue (`#58a6ff`) | `a[3:0]`, `b[3:0]` | Operands |
| Green (`#3fb950`) | `sum[3:0]` | Sum result |
| Amber (`#d29922`) | `carry_in`, `carry[2:0]` | Carry chain |
| Red (`#f85149`) | `carry_out` | Final carry (5th bit) |

---

## Synthesized Schematic

![synthesized schematic](docs/images/adder-4bit-schematic.svg)

**This is the Yosys gate-level schematic**, generated by synthesis (`make diagram-adder4`). It shows the actual logic gates (XOR, AND, OR) the tool inferred from the RTL. This is a different level of detail from the architectural block diagram above — the block diagram shows structural stages; the schematic shows the gate-level implementation.

---

## Verification Results

### 1-bit full adder

All 8 input combinations exercised manually (`sim/tb_full_adder.sv`).

### 4-bit ripple-carry adder (exhaustive)

The testbench (`sim/tb_adder_4bit.sv`) exhaustively tests all 512 combinations:

- `carry_in` ∈ {0, 1} (2 values)
- `a` ∈ 0..15 (16 values)
- `b` ∈ 0..15 (16 values)
- Total = 2 × 16 × 16 = **512 cases**

Comparison uses 5-bit `{carry_out, sum}` vs. expected with `!==` (case inequality) so any `X`/`Z` is caught as a failure. On mismatch, `$fatal(1)` terminates with nonzero exit.

```
---------------------------------------------
Total tests: 512
Passed:      512
Failed:      0
---------------------------------------------
```

### 16-bit ripple-carry adder (directed + random)

The testbench (`sim/tb_adder_16bit.sv`) runs 12 directed tests plus 1,000 deterministic pseudo-random cases (seed `32'h12345678`):

```
---------------------------------------------
Total tests: 1012
Passed:      1012
Failed:      0
---------------------------------------------
```

Directed targets include zero + zero, maximum + one (full 16-bit carry propagation), carry stopping at a 4-bit boundary, carry entering a new block, `0xAAAA + 0x5555`, `0x8000 + 0x8000`, all ones + all ones, and maximum operands with `carry_in`. Random cases exercise the full 16-bit operand space with carry_in toggled.

### 16-bit ALU (directed + random)

The testbench (`sim/tb_alu_16bit.sv`) runs directed tests for all 8 opcodes plus 1,000 deterministic pseudo-random cases per valid operation (seed `32'h12345678`, 6,000 random cases total):

```
---------------------------------------------
Total passed: 6031
Total failed: 0
---------------------------------------------
Per-opcode results:
  000 ADD : passed=1007 failed=0
  001 SUB : passed=1007 failed=0
  010 AND : passed=1004 failed=0
  011 OR  : passed=1004 failed=0
  100 XOR : passed=1004 failed=0
  101 NOT : passed=1003 failed=0
  110 RSV : passed=1 failed=0
   111 RSV : passed=1 failed=0
```

Directed targets cover ADD (`0x7FFF + 1` overflow, `0x8000 + 0x8000` overflow+carry), SUB (`5 - 3`, `3 - 5` borrow, `0 - 1`, `0x8000 - 1` overflow, `0x7FFF - 0xFFFF` overflow), AND/OR/XOR/NOT with zero/max/alternating/high-bit operands, and both reserved opcodes producing a deterministic zero result.

### 16-bit register file (directed + random)

The testbench (`sim/tb_register_file_16bit.sv`) runs 4,056 directed + randomized tests:

```
Passed: 4056, Failed: 0
```

Directed targets cover reset clearing all registers, single/double writes, simultaneous writes, write_enable=0 (no change), register 0 writable, repeated writes to same address, boundary addresses (reg 0 / reg 15), reset-after-populate, plus 2,000 randomized we/addr/data operations with fixed seed `32'hDEADBEEF`.

### Program counter & instruction fetch

The PC testbench (`sim/tb_program_counter.sv`) runs 209 directed tests. The PC incrementer testbench (`sim/tb_pc_incrementer.sv`) runs 507 directed tests (every 4-bit nibble boundary plus random). The next-PC testbench (`sim/tb_next_pc.sv`) runs 515 directed tests. The fetch unit testbench (`sim/tb_fetch_unit.sv`) runs 316 directed tests.

```
---------------------------------------------
Total PC/fetch tests: 1547
Total passed:       1547
Total failed:         0
---------------------------------------------
```

Directed targets cover reset to zero, sequential advancement, positive/negative branch offsets, zero offset, branch at address zero, wraparound from `0xFFFF`, register jump, RET via R15, CALL target, HALT/hold, reset priority over enable, plus random variation across all modules.

---
## Project Structure

```
.
├── README.md
├── Makefile
├── rtl/
│   ├── alu/
│   │   ├── full_adder.sv     # 1-bit full adder (dustin16_full_adder)
│   │   ├── adder_4bit.sv     # 4-bit ripple-carry adder (dustin16_adder_4bit)
│   │   ├── adder_16bit.sv    # 16-bit ripple-carry adder (dustin16_adder_16bit)
│   │   └── alu_16bit.sv      # 16-bit ALU (dustin16_alu_16bit)
│   └── registers/
│       └── register_file_16bit.sv  # 16x16-bit register file (dustin16_register_file)
│   └── control/
│       ├── instruction_decoder.sv  # opcode/field/classification decode (dustin16_instruction_decoder)
│       ├── immediate_generator.sv  # 4-way immediate extension (dustin16_immediate_generator)
│       ├── branch_unit.sv          # 9 branch conditions (dustin16_branch_unit)
│       └── control_unit.sv         # control signals, PC mux, link write (dustin16_control_unit)
├── sim/
│   ├── tb_full_adder.sv      # 1-bit full adder testbench (8 manual cases)
│   ├── tb_adder_4bit.sv      # 512-case exhaustive testbench
│   ├── tb_adder_16bit.sv     # 1012-case directed + random testbench
│   ├── tb_alu_16bit.sv       # 6031-case directed + per-op random testbench
│   ├── tb_register_file_16bit.sv   # 4056-case directed + random testbench
│   ├── tb_instruction_decoder.sv   # 528-case decoder testbench
│   ├── tb_immediate_generator.sv   # 526-case immediate generator testbench
│   ├── tb_branch_unit.sv     # 528-case branch unit testbench
│   └── tb_control_unit.sv    # 20-case control unit testbench
├── scripts/
│   ├── vcd_waveform.py       # Renders static SVG timing diagram from VCD
│   └── validate_isa.py       # Validates ISA spec consistency (no duplicate opcodes, etc.)
├── docs/
│   ├── adder-design.md       # Detailed from-scratch guide
│   ├── ISA.md                # DUSTIN-16 instruction set architecture specification
│   ├── adder_4bit_block.dot  # Architectural block diagram source (Graphviz)
│   └── images/
│       ├── adder-4bit-architecture.dot
│       ├── adder-4bit-architecture.svg
│       ├── adder-4bit-schematic.svg   # Yosys synthesized gate-level
│       ├── adder-4bit-waveform.svg    # Static timing diagram from VCD
│       ├── adder-16bit-architecture.dot   # 16-bit block diagram source
│       ├── adder-16bit-architecture.svg   # 16-bit block diagram
│       ├── alu-16bit-architecture.dot     # ALU block diagram source
│       ├── alu-16bit-architecture.svg     # ALU block diagram
│       ├── isa-execution-flow.dot           # ISA execution flow diagram source
│       ├── isa-execution-flow.svg           # ISA execution flow diagram
│       ├── isa-instruction-formats.dot        # ISA instruction format bit layouts source
│       ├── isa-instruction-formats.svg        # ISA instruction format diagram
│       ├── isa-opcode-map.dot             # ISA opcode map source (all 16 opcodes)
│       ├── isa-opcode-map.svg             # ISA opcode map diagram
│       ├── isa-register-map.dot           # ISA register map source (R0–R15 roles)
│       ├── isa-register-map.svg           # ISA register map diagram
│       ├── isa-memory-addressing.dot      # ISA LOAD/STORE addressing source
│       ├── isa-memory-addressing.svg      # ISA memory addressing diagram
│       ├── isa-flags-conditions.dot       # ISA status flags & branch conditions source
│       ├── isa-flags-conditions.svg       # ISA flags/conditions diagram
│       ├── isa-datapath.svg               # ISA-to-hardware datapath relationship
│       ├── register-file-architecture.dot     # Register file block diagram source
│       ├── register-file-architecture.svg     # Register file block diagram
│       ├── ripple-carry-flow.dot
│       └── ripple-carry-flow.svg
└── build/                    # Generated (gitignored)
    ├── adder_4bit.out        # Compiled simulation binary
    ├── adder_4bit.vcd        # Waveform dump (source for GTKWave + SVG)
    ├── adder_16bit.out       # Compiled simulation binary (16-bit)
    ├── adder_16bit.vcd       # Waveform dump (16-bit)
    ├── alu_16bit.out         # Compiled simulation binary (ALU)
    ├── alu_16bit.vcd         # Waveform dump (ALU)
    ├── register_file_16bit.out       # Compiled simulation binary (register file)
    ├── register_file_16bit.vcd       # Waveform dump (register file)
    ├── instruction_decoder.out       # Compiled simulation binary (decoder)
    ├── instruction_decoder.vcd       # Waveform dump (decoder)
    ├── immediate_generator.out       # Compiled simulation binary (immediate generator)
    ├── immediate_generator.vcd       # Waveform dump (immediate generator)
    ├── branch_unit.out               # Compiled simulation binary (branch unit)
    ├── branch_unit.vcd               # Waveform dump (branch unit)
    ├── control_unit.out              # Compiled simulation binary (control unit)
    ├── control_unit.vcd              # Waveform dump (control unit)
    ├── adder_4bit_block.svg  # Architectural diagram (from adder_4bit_block.dot)
    ├── adder_4bit_block.pdf
    └── adder_4bit_synth.svg  # Yosys gate-level schematic
```

---

## Build / Simulation / GTKWave Instructions

All commands below are **FISH shell** commands. Run from the project root (`/home/dustin/Projects/dustin-16`).

### Install Tools (Arch Linux)

```fish
sudo pacman -S iverilog yosys graphviz gtkwave python
```

### Makefile Targets

```fish
# Run full verification (compile + simulate + pass/fail summary)
make test-adder4

# Just compile and simulate (writes VCD, prints summary)
make sim-adder4

# Run simulation and open GTKWave (backgrounded)
make wave-adder4

# Regenerate the static waveform SVG from the VCD
make wave-svg

# Regenerate ALL README images (architectural, ripple-carry, schematic, waveform)
make images

# Regenerate Yosys schematic + architectural block diagram (PDF + SVG)
make diagram-adder4

# Clean generated files
make clean

# ---- 16-bit adder ----
make test-adder16   # compile + run 1012-case 16-bit testbench
make sim-adder16    # just compile and simulate the 16-bit adder
make wave-adder16   # run 16-bit sim and open GTKWave

# ---- 16-bit ALU ----
make test-alu16     # compile + run 6031-case ALU testbench
make sim-alu16      # just compile and simulate the 16-bit ALU
make wave-alu16     # run ALU sim and open GTKWave

# ---- 16-bit register file ----
make test-regfile   # compile + run 4056-case register file testbench
make sim-regfile    # just compile and simulate the register file
make wave-regfile   # run register file sim and open GTKWave
make diagram-regfile # regenerate register file architecture SVG
make diagram-isa     # regenerate all ISA diagrams (opcode map, register map, formats, flags, memory, flow, datapath)

# ---- Control path ----
make test-control-all   # run all 4 control-path testbenches (1602 tests)
make test-decoder       # instruction decoder (528 tests)
make test-immediate     # immediate generator (526 tests)
make test-branch        # branch unit (528 tests)
make test-control       # control unit (20 tests)
make sim-decoder        # just compile and simulate the decoder
make sim-immediate      # just compile and simulate the immediate generator
make sim-branch         # just compile and simulate the branch unit
make sim-control        # just compile and simulate the control unit

# ---- ISA validation ----
make validate-isa   # validate ISA spec consistency (no duplicate opcodes, etc.)
```

### Raw Tool Commands (what `make` runs internally)

```fish
# Compile RTL + testbench
iverilog -g2012 -o build/adder_4bit.out rtl/alu/full_adder.sv rtl/alu/adder_4bit.sv sim/tb_adder_4bit.sv

# Run simulation (writes build/adder_4bit.vcd, prints summary)
vvp build/adder_4bit.out

# Open GTKWave interactively
gtkwave build/adder_4bit.vcd

# Generate Yosys gate-level schematic
yosys -p "read_verilog -sv rtl/alu/full_adder.sv rtl/alu/adder_4bit.sv; hierarchy -top dustin16_adder_4bit; proc; opt; show -prefix build/adder_4bit_synth -format svg -colors 2 -width dustin16_adder_4bit"

# Render architectural diagrams from Graphviz sources
dot -Tsvg docs/adder_4bit_block.dot -o build/adder_4bit_block.svg
dot -Tpdf docs/adder_4bit_block.dot -o build/adder_4bit_block.pdf
dot -Tsvg docs/images/adder-4bit-architecture.dot -o docs/images/adder-4bit-architecture.svg
dot -Tsvg docs/images/ripple-carry-flow.dot -o docs/images/ripple-carry-flow.svg

# Render static waveform SVG from VCD
python3 scripts/vcd_waveform.py

# Compile the 16-bit adder with its 4-bit and full-adder dependencies
iverilog -g2012 -o build/adder_16bit.out rtl/alu/full_adder.sv rtl/alu/adder_4bit.sv rtl/alu/adder_16bit.sv sim/tb_adder_16bit.sv

# Run the 16-bit simulation (writes build/adder_16bit.vcd, prints summary)
vvp build/adder_16bit.out

# Open GTKWave on the 16-bit waveform
gtkwave build/adder_16bit.vcd

# Compile the 16-bit ALU with its full adder hierarchy
iverilog -g2012 -o build/alu_16bit.out rtl/alu/full_adder.sv rtl/alu/adder_4bit.sv rtl/alu/adder_16bit.sv rtl/alu/alu_16bit.sv sim/tb_alu_16bit.sv

# Run the 16-bit ALU simulation (writes build/alu_16bit.vcd, prints summary)
vvp build/alu_16bit.out

# Open GTKWave on the ALU waveform
gtkwave build/alu_16bit.vcd

# Compile the 16-bit register file
iverilog -g2012 -o build/register_file_16bit.out rtl/registers/register_file_16bit.sv sim/tb_register_file_16bit.sv

# Run the register file simulation (writes build/register_file_16bit.vcd, prints summary)
vvp build/register_file_16bit.out

# Open GTKWave on the register file waveform
gtkwave build/register_file_16bit.vcd

# Regenerate register file architecture diagram
dot -Tsvg docs/images/register-file-architecture.dot -o docs/images/register-file-architecture.svg

# Regenerate all ISA diagrams
dot -Tsvg docs/images/isa-execution-flow.dot -o docs/images/isa-execution-flow.svg
dot -Tsvg docs/images/isa-instruction-formats.dot -o docs/images/isa-instruction-formats.svg
dot -Tsvg docs/images/isa-opcode-map.dot -o docs/images/isa-opcode-map.svg
dot -Tsvg docs/images/isa-register-map.dot -o docs/images/isa-register-map.svg
dot -Tsvg docs/images/isa-memory-addressing.dot -o docs/images/isa-memory-addressing.svg
dot -Tsvg docs/images/isa-flags-conditions.dot -o docs/images/isa-flags-conditions.svg
dot -Tsvg docs/images/isa-datapath.dot -o docs/images/isa-datapath.svg

# ---- Control path ----
iverilog -g2012 -o build/instruction_decoder.out rtl/control/instruction_decoder.sv rtl/control/immediate_generator.sv rtl/control/branch_unit.sv rtl/control/control_unit.sv sim/tb_instruction_decoder.sv
vvp build/instruction_decoder.out

iverilog -g2012 -o build/immediate_generator.out rtl/control/instruction_decoder.sv rtl/control/immediate_generator.sv rtl/control/branch_unit.sv rtl/control/control_unit.sv sim/tb_immediate_generator.sv
vvp build/immediate_generator.out

iverilog -g2012 -o build/branch_unit.out rtl/control/instruction_decoder.sv rtl/control/immediate_generator.sv rtl/control/branch_unit.sv rtl/control/control_unit.sv sim/tb_branch_unit.sv
vvp build/branch_unit.out

iverilog -g2012 -o build/control_unit.out rtl/control/instruction_decoder.sv rtl/control/immediate_generator.sv rtl/control/branch_unit.sv rtl/control/control_unit.sv sim/tb_control_unit.sv
vvp build/control_unit.out
```

---

## Limitations & Next Milestones

### Limitations

- **Ripple-carry propagation delay grows with bit width.** Each stage waits for the carry from the stage to its right. Worst-case delay is proportional to the number of bits (4 stages here; 64 stages would be 16× slower). Carry-lookahead and other parallel-prefix schemes address this but are not yet implemented.
- **No CPU yet.** The ALU, register file, control path, and ISA v0.1 are verified standalone blocks, but no program counter, sequential fetch, memory interface, or CPU integration exists yet.

### Next Milestones

1. **Program counter & sequential fetch** — PC register, fetch from instruction memory, PC-relative branches.
2. **Memory interface** — instruction/data memory, LOAD/STORE with base+offset addressing.
3. **Full CPU integration & system-level testbench** — end-to-end program execution.

---

*DUSTIN-16 — built from scratch, one verified block at a time.*