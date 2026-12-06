# DUSTIN-16 Memory Architecture

**Modules:** `rtl/memory/instruction_memory.sv`,
`rtl/memory/data_memory.sv` · **Status:** implemented and verified

---

## 1. Address space

- **Word-addressed:** an address is an index into an array of 16-bit words.
- **16-bit addresses:** `0x0000`–`0xFFFF`, i.e. 65,536 words (128 KiB of
  storage, 16 bits per address).
- **No byte addressing:** byte offsets and alignment do not exist in ISA v0.1.
  Accesses are naturally word-aligned because instruction and data addresses
  are word indices.
- **PC and data addresses use the same space.** Instruction and data memory
  are separate physical arrays in this implementation; the ISA does not
  require a unified address map. Programs place code at word 0.

## 2. Instruction memory

| Property | Value |
|----------|-------|
| Depth × width | 65,536 × 16 |
| Read latency | 0 cycles (combinational) |
| Write port | none |
| Initialization | all zeros, then optional `$readmemh` image |

The CPU drives `instr_addr` from the PC and receives `instr_data_in` in the
same cycle. The fetch stage requires this zero-cycle latency.

## 3. Data memory

| Property | Value |
|----------|-------|
| Depth × width | 65,536 × 16 |
| Read latency | 0 cycles when `read_enable = 1`; else 0x0000 |
| Write latency | 1 cycle, committed on the rising edge |
| Reset effect | none (contents preserved) |

`LOAD` computes its effective address in the same cycle, reads the word
combinationally, and writes it to `rd` at the edge. `STORE` presents address
and data in the same cycle and commits at the edge. A `STORE` followed by a
`LOAD` of the same address observes the new value.

## 4. Effective address

```
EA = base_register + sign_extend(offset4)      (mod 2^16)
```

`offset4` is a 4-bit signed word offset, range −8..+7. The addition uses the
CPU's shared 16-bit adder, so the address wraps modulo 65,536. There is no
auto-increment, indexed or absolute addressing mode; load a base register and
use offset 0 for absolute access.

## 5. Image format

Both memories accept `$readmemh` files:

```
@0000            ; section address (optional, hex)
910A             ; one 16-bit hex word per line
9214
1000
@0100            ; jump to another section
BEEF
```

The assembler emits this format:

```sh
dustin16-as program.asm -f mem -o program.hex   # @origin + words
dustin16-as program.asm -f hex -o program.hex   # bare words (origin 0)
dustin16-as program.asm -f bin -o program.bin   # 16 binary digits per word
```

`-f mem` always emits an `@origin` header (`@0000` by default), making the
file directly usable with `$readmemh`. `-f hex` omits the header when the
origin is 0. `make assemble-programs` writes `build/programs/*.hex` in `mem`
format.

## 6. Simulation and synthesis

In simulation, the modules clear their arrays to zero and optionally load
`MEM_FILE`. The testbench can also call `load_file(path)` to load a runtime
path. Under the `SYNTHESIS` macro (defined by Yosys and most vendor flows) the
`string` task and `initial` block are excluded, leaving a plain array with a
read port and a synchronous write port for ROM/BRAM inference. A board-level
ROM image is supplied by the vendor flow or a generated init file; the CPU
core itself contains no memories.

## 7. Verification

`sim/tb_memory.sv` checks:

- image loading at word addresses 0–3 and zero-filled untouched words;
- combinational read latency (address change visible without a clock);
- uninitialized reads returning zero;
- `read_enable = 0` returning zero;
- synchronous write then read at `0x0020`;
- non-aliasing of adjacent words `0x0020`/`0x0021`;
- top-of-space word `0xFFFF`;
- data contents surviving reset;
- writes ignored while `write_enable = 0`.

End-to-end, `programs/04_memory.asm` and `sim/programs/test5_load_store.hex`
exercise LOAD/STORE through the CPU, including a negative offset, and are
compared against the independent reference model.
