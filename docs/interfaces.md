# DUSTIN-16 Module Interface Contracts

**ISA:** v0.1 (`docs/ISA.md`, authoritative)
**Clock/reset:** every sequential module uses a single rising-edge clock `clk`
and an **active-high synchronous** reset `rst`. Reset is sampled at the rising
edge; it is not asynchronous. All state is deterministic after reset.

These contracts are the integration boundary between the CPU, memories, and
the verification harness. Signal names, widths, and latencies here are the
ones actually implemented.

---

## 1. CPU top level — `rtl/core/dustin16_cpu.sv`

Module: `dustin16_cpu`

| Signal | Dir | Width | Meaning |
|--------|-----|-------|---------|
| `clk` | in | 1 | Clock, all state on rising edge |
| `rst` | in | 1 | Active-high synchronous reset |
| `instr_addr` | out | 16 | Word address presented to instruction memory (= PC) |
| `instr_data_in` | in | 16 | Instruction word at `instr_addr` |
| `data_read_enable` | out | 1 | LOAD request qualifier |
| `data_write_enable` | out | 1 | STORE request |
| `data_addr` | out | 16 | Effective word address (ALU result) |
| `data_write_data` | out | 16 | STORE source register value |
| `data_read_data` | in | 16 | Data word at `data_addr` |
| `cpu_halt` | out | 1 | HALT decoded for the current instruction |
| `cpu_illegal_instruction` | out | 1 | Reserved encoding decoded |

**Behavior.** Single-cycle: one instruction retires per rising edge.
`instr_addr`/`instr_data_in` and the data-memory read path are combinational.
`cpu_halt` and `cpu_illegal_instruction` are combinational functions of the
instruction currently on `instr_addr`. When either is asserted, the PC stops
and memory writes are suppressed.

**Reset.** PC = 0, registers = 0, flags = 0. Memories retain their loaded
images (reset is not a memory clear).

---

## 2. Instruction memory — `rtl/memory/instruction_memory.sv`

Module: `dustin16_instruction_memory #(MEM_FILE, DEPTH)`

| Signal | Dir | Width | Meaning |
|--------|-----|-------|---------|
| `clk`, `rst` | in | 1 | Standard clock/reset (no effect on reads) |
| `addr` | in | 16 | Word address |
| `data_out` | out | 16 | Word at `addr` |

* **Read latency: 0 cycles** (combinational).
* **Writes:** none (read-only program image).
* **Initialization:** all words 0, then `$readmemh(MEM_FILE, mem)` if
  `MEM_FILE != ""`. Simulation task `load_file(path)` clears and reloads.
* **Synthesis:** under the `SYNTHESIS` macro, simulation loading is excluded
  and only the array plus read port are elaborated for ROM/BRAM inference.

## 3. Data memory — `rtl/memory/data_memory.sv`

Module: `dustin16_data_memory #(MEM_FILE, DEPTH)`

| Signal | Dir | Width | Meaning |
|--------|-----|-------|---------|
| `clk`, `rst` | in | 1 | Standard clock/reset |
| `read_enable` | in | 1 | Qualifies `read_data` |
| `write_enable` | in | 1 | Write request |
| `addr` | in | 16 | Word address |
| `write_data` | in | 16 | Data to store |
| `read_data` | out | 16 | `mem[addr]` when `read_enable`, else 0 |

* **Read latency: 0 cycles** (combinational) when `read_enable = 1`.
* **Write latency: 1 cycle**, committed on the rising edge when
  `write_enable = 1`.
* **Initialization:** as instruction memory. Reset does **not** clear memory.
* **Synthesis:** same `SYNTHESIS` guard as instruction memory.

---

## 4. Fetch — `rtl/control/fetch_unit.sv`

Module: `dustin16_fetch_unit`

| Signal | Dir | Width | Meaning |
|--------|-----|-------|---------|
| `clk`, `rst` | in | 1 | Standard |
| `fetch_enable` | in | 1 | Enables PC update; low holds PC |
| `pc_next_sel` | in | 2 | `00` +1, `01` PC+offset, `10` register, `11` R15 |
| `branch_offset_sext` | in | 16 | Sign-extended `offset8` |
| `reg_jump_target` | in | 16 | JMP_R / CALL target register value |
| `ret_target` | in | 16 | R15 value for RET |
| `instruction_in` | in | 16 | Instruction word at current PC |
| `pc` | out | 16 | Current word PC |
| `instruction` | out | 16 | Combinational alias of `instruction_in` |
| `fetch_valid` | out | 1 | `fetch_enable && !rst` |

**Contract:** the instruction presented to decode is always the word at the
current `pc`. There is no instruction register and therefore no branch delay
slot. PC updates only when `fetch_enable = 1`.

## 5. Control unit — `rtl/control/control_unit.sv`

| Output | Width | Encoding / meaning |
|--------|-------|--------------------|
| `reg_write_enable` | 1 | Register write |
| `reg_write_addr` | 4 | `rd`, or `R15` for CALL |
| `reg_write_data_sel` | 2 | `00` ALU, `01` immediate, `10` memory, `11` PC+1 |
| `alu_op` | 3 | `000` ADD, `001` SUB, `010` AND, `011` OR, `100` XOR, `101` NOT |
| `alu_operand_b_sel` | 1 | 0 = register B, 1 = extended immediate |
| `flag_update_enable` | 1 | ALU/ADDI only |
| `mem_read_enable` / `mem_write_enable` | 1 | LOAD / STORE |
| `pc_next_sel` | 2 | See fetch contract |
| `link_write_enable` | 1 | CALL link write (R15) |
| `halt` | 1 | HALT decoded |
| `illegal_instruction` | 1 | Reserved primary opcode |

Reserved branch conditions and reserved SPECIAL sub-operations are ORed into
the CPU's `cpu_illegal_instruction` at the top level.

## 6. ALU — `rtl/alu/alu_16bit.sv`

Operands `a`, `b` (16 bits), `alu_op` (3 bits). Outputs `result` (16) and
flags `zero`, `negative`, `carry_out`, `overflow`. Purely combinational.
Reserved `alu_op` values (`110`, `111`) return a deterministic zero result
with flags Z=1, N=0, C=0, V=0. The adder is instantiated **once** and shared
by ADD and SUB.

## 7. Register file — `rtl/registers/register_file_16bit.sv`

16 × 16-bit, dual **asynchronous** read ports (`read_data_a`, `read_data_b`)
and one synchronous write port (`write_addr`, `write_data`,
`write_enable`). All 16 registers, including R0, are writable. Reset clears
all registers. A read during the same edge as a write returns the old value
(currently unused by the single-cycle CPU).

## 8. Status register — `rtl/core/status_register.sv`

Captures Z/N/C/V on the rising edge when `write_enable = 1`; reset clears all
four flags. Branch decisions in the same cycle read the stored flags, so a
branch always observes the flags produced by the previous ALU/ADDI
instruction.

---

## 9. Error behavior

| Condition | Detection | Effect |
|-----------|-----------|--------|
| Primary opcode `1010` / `1011` | decoder | `cpu_illegal_instruction`, no side effects, PC held |
| Branch condition `1001`–`1111` | decoder | same |
| SPECIAL sub-op `0101`–`1111` | decoder | same |
| HALT (opcode `0001` or SPECIAL `0001`) | decoder | `cpu_halt`, no side effects, PC held |
| Reserved ALU opcode | ALU | deterministic zero result, flags Z only |

Illegal and HALT are **not** exceptions in v0.1: there is no trap vector and
no saved state. They are terminal conditions for the simulation harness.
