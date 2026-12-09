# DUSTIN-16

**A complete 16-bit RISC processor built from scratch — and verified instruction by instruction.**

SystemVerilog RTL · its own ISA · a Rust assembler · an independent Python reference model

[![CI](https://github.com/dustin04x/dustin-16/actions/workflows/ci.yml/badge.svg)](https://github.com/dustin04x/dustin-16/actions/workflows/ci.yml)
[![Release](https://img.shields.io/badge/release-v1.0.0-blue.svg)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

<p align="center">
  <img src="docs/diagrams/01-architecture-overview.svg" alt="DUSTIN-16 architecture: program counter and instruction memory feed an instruction decoder and control unit; the register file and ALU form the datapath; data memory and status flags connect to a branch unit." width="100%">
</p>

<p align="center"><em>One block diagram of the implemented processor. Solid paths are real hardware; the dashed lines are control signals.</em></p>

<p align="center"><sub>All diagrams are vector SVGs. Open any of them from the <a href="#teaching-diagrams">teaching diagrams table</a> for full resolution.</sub></p>

<p align="center"><sub>Verified release v1.0.0 — <a href="CHANGELOG.md">changelog</a> · <a href="CONTRIBUTING.md">contributing</a> · <a href="LICENSE">MIT license</a></sub></p>

`v1.0.0` · `Single-cycle` · `16-bit` · `24 instructions` · `16 registers` · `65,536 words per memory` · `ISA v0.1`

[How it works](#how-the-cpu-works) · [Instruction set](#the-instruction-set) · [Examples](#three-programs-traced) · [Verification](#how-we-know-it-works) · [Build it](#build-and-run-it) · [Docs](#documentation) · [License](#license)

---

## Interactive Website

The DUSTIN-16 project includes an interactive educational website built with React, TypeScript, SVG visualizations, and Motion:

**Visit the live site:** https://dustin04x.github.io/dustin-16/

### Website Features

| Section | Description |
|---|---|
| **Signal Map** | Selectable processor blocks, real signal paths, animated instruction tracing, and a guided module inspector |
| **Learning Path** | A short route from architecture to datapath behavior and verification |
| **Architecture** | Accessible SVG map of the 11 implemented RTL blocks and their connections |
| **Datapath Animation** | Animated five-phase ADD signal-flow explorer with step-by-step playback |
| **Instruction Execution** | Full CPU simulator with assembly editor and live state |
| **Register File** | Interactive 16-register inspector with clickable registers and binary/hex display |
| **ALU Playground** | Operation selector, operand inputs, real-time flag visualization |
| **ISA Reference** | Interactive ISA v0.1 explorer with all 24 instructions, 9 branch conditions, and 6 formats |
| **Memory Architecture** | Separate 64K-word I-Mem/D-Mem, word addressing, `$readmemh` format, and CALL/RET conventions |
| **Verification** | Documented v1.0.0 gates (15,072+ checks, 18 directed + 50 random programs) and RTL-vs-model trace |
| **Assembler Guide** | Animated two-pass pipeline (`BNE loop` → `0xE1FE`) and live browser assembler |

### Local Development

```sh
cd website
npm install
npm run dev          # Development server at http://localhost:3000
npm run build        # Production build
GITHUB_PAGES=true npm run build  # Build with /dustin-16/ base path for GitHub Pages
npm run preview      # Preview production build locally
```

The website is configured for GitHub Pages deployment via `.github/workflows/pages.yml`.

---

## What DUSTIN-16 is

DUSTIN-16 is a small processor designed from first principles. It has a fixed
16-bit instruction word, sixteen general-purpose registers, a 16-bit
word-addressed program counter, separate instruction and data memories, and a
single-cycle datapath. Every instruction is fetched, decoded, executed and
committed in one clock cycle.

The project is more than the RTL. A two-pass Rust assembler turns readable
assembly into memory images. A Python model implements the same ISA without
sharing any RTL code. A runner executes every directed and randomized program
on both and compares the complete architectural state after every instruction.

| | |
|---|---|
| **Word size** | 16 bits |
| **Instruction set** | 24 mnemonics, plus `MOV` as an ISA-defined alias for `OR rd, rs, rs` |
| **Registers** | 16 × 16 bits. R0 is writable. R14 is the software stack pointer; R15 is the architectural link register. Both are ordinary entries in the same register file. |
| **Memory** | Separate instruction and data memories, each 65,536 × 16 bits, addressed by word index |
| **Execution** | Single-cycle, non-pipelined. One instruction retires per clock. |
| **Flags** | Z (zero), N (negative), C (carry / no-borrow), V (signed overflow) |
| **Control flow** | Nine branch conditions, `JMP_R`, `CALL`, `RET` |
| **Status** | v1.0.0 — implemented and verified end-to-end. The five-stage pipeline is planned, not implemented. |

> **Accuracy note.** Everything in this README describes the RTL in `rtl/` at
> ISA v0.1. The pipeline in Diagram 10 is explicitly a future direction; no
> pipelined RTL or measured speedup exists in this repository.

---

## How the CPU works

<p align="center">
  <img src="docs/diagrams/04-instruction-execution.svg" alt="Six logical stages of ADD R3, R1, R2: fetch word 0x2312 using PC 0x0002, decode opcode 0010 as ADD, read R1=5 and R2=3, compute 8 in the ALU, skip memory, and write 8 into R3 while the PC advances to 3." width="100%">
</p>

Six things happen for every instruction:

1. **Fetch** — the PC selects one word in instruction memory.
2. **Decode** — the 16-bit word is split into opcode, register fields and immediates.
3. **Read** — the register file returns both source operands at once.
4. **Execute** — the ALU computes a result and the four condition flags.
5. **Memory** — `LOAD` or `STORE` accesses data memory; other instructions skip this.
6. **Write back** — the result and new PC commit on the rising clock edge.

These are **logical stages inside one clock cycle**, not pipeline stages. There
are no pipeline registers, no stalls, and no hazard logic. The next instruction
is fetched on the next clock edge.

### One instruction, bit by bit

`ADD R3, R1, R2` is encoded as `0x2312`:

```text
0010  0011  0001  0010
opcode  rd    rs1   rs2
ADD     R3    R1    R2
```

Starting from `R1 = 5` and `R2 = 3`, the ALU produces `8`, writes it to `R3`,
and the PC advances from `0x0002` to `0x0003`. The flags become `Z=0 N=0 C=0
V=0`.

---

## Inside the ALU

<details>
<summary><strong>Open the ALU diagram</strong></summary>

<p align="center">
  <img src="docs/diagrams/02-alu.svg" alt="ALU block with operand A, operand B, a 3-bit operation selector, a 16-bit result, and Z, N, C, V flags. Worked examples show 5 + 3 = 8, 9 − 4 = 5, and 5 AND 3 = 1." width="100%">
</p>

</details>

The ALU supports ADD, SUB, AND, OR, XOR and NOT. ADD and SUB share exactly one
16-bit adder; SUB is implemented as `a + ~b + 1`. AND, OR, XOR and NOT do not
use the adder.

The Z, N, C and V flags are captured only for ALU operations and `ADDI`.
`MOVI`, `LOAD`, `STORE`, branches and control instructions leave the flags
unchanged. Branches read the stored flags; they never write them.

| Operation | Result | Flags |
|---|---|---|
| `ADD R3, R1, R2` with 5 + 3 | `0x0008` | Z=0 N=0 C=0 V=0 |
| `SUB R3, R1, R2` with 9 − 4 | `0x0005` | Z=0 N=0 C=1 V=0 |
| `AND R3, R1, R2` with 5 & 3 | `0x0001` | Z=0 N=0 C=0 V=0 |

C=1 after SUB means **no borrow** (`a >= b`). C=0 means a borrow occurred. C is
an unsigned concept; V is signed overflow.

---

## The register file

<details>
<summary><strong>Open the register-file diagram</strong></summary>

<p align="center">
  <img src="docs/diagrams/03-register-file.svg" alt="Sixteen 16-bit registers R0 through R15, with R0 marked writable and R14 and R15 marked SP and LR. ADD R3, R1, R2 reads R1=5 and R2=3 through two read ports and writes 8 into R3 through one write port." width="100%">
</p>

</details>

All sixteen registers are general-purpose and all are writable. There is no
hardwired zero register. Two registers have architectural or software roles:

- **R14 = SP** — the stack pointer, by software convention.
- **R15 = LR** — the link register, written by `CALL` and read by `RET`.

Neither role adds a separate hardware resource: both are ordinary entries in
the same 16-register file, and R15 is selected by the CALL/RET control path.

The register file has two asynchronous read ports and one synchronous write
port, so `ADD R3, R1, R2` reads both sources in the same cycle and commits the
result at the edge.

---

## The instruction set

<details>
<summary><strong>Open the complete instruction-set diagram</strong></summary>

<p align="center">
  <img src="docs/diagrams/05-instruction-set.svg" alt="DUSTIN-16 instruction set grouped into arithmetic, logical, data movement, memory, branching, subroutines, and processor control, with a short description and assembly example for each category." width="100%">
</p>

</details>

Instructions fall into seven groups:

| Group | Instructions |
|---|---|
| Arithmetic | `ADD`, `SUB`, `ADDI` |
| Logical | `AND`, `OR`, `XOR`, `NOT` |
| Data movement | `MOVI`, `MOV` (alias) |
| Memory | `LOAD`, `STORE` |
| Branching | `BEQ`, `BNE`, `BMI`, `BPL`, `BCS`, `BCC`, `BVS`, `BVC`, `JMP` |
| Subroutines | `CALL`, `RET`, `JMP_R` |
| Processor control | `NOP`, `HALT` |

Every instruction is exactly 16 bits. There are no delay slots, no hidden
microcode, and no instruction that expands into several machine words. The
authoritative encodings and operand ranges are in [`docs/ISA.md`](docs/ISA.md).

---

## Three programs, traced

All three programs are assembled and executed by `make test-programs`. Their
per-instruction traces are compared with the Python reference model, so the
values below are observed results rather than hand-written expectations.

### A — Arithmetic

[`programs/07_example_arithmetic.asm`](programs/07_example_arithmetic.asm)

```asm
MOVI R1, 5
MOVI R2, 3
ADD  R3, R1, R2
HALT
```

| PC | Instruction | R1 | R2 | R3 | Note |
|---|---|---|---|---|---|
| 0 | `MOVI R1, 5` | 5 | 0 | 0 | |
| 1 | `MOVI R2, 3` | 5 | 3 | 0 | |
| 2 | `ADD R3, R1, R2` | 5 | 3 | 8 | Z=0 N=0 C=0 V=0 |
| 3 | `HALT` | 5 | 3 | 8 | Not clocked; PC stays at 3 |

Three instructions retire. `HALT` stops fetch and leaves the PC on its own
address.

### B — Memory

[`programs/08_example_memory.asm`](programs/08_example_memory.asm)

```asm
MOVI  R2, 32         ; base address
MOVI  R1, 190        ; value to store (0x00BE)
STORE R1, R2, 0      ; mem[32] <- 190
MOVI  R1, 0
LOAD  R3, R2, 0      ; R3 <- mem[32]
HALT
```

| Address | Before | After |
|---|---|---|
| `mem[32]` | `0x0000` | `0x00BE` (190) |

Final registers: `R1 = 0`, `R2 = 32`, `R3 = 190`, `R0 = 0`. The effective
address is `R2 + 0 = 32`; address 32 means the 32nd **word**, not byte 32.

### C — Control flow

[`programs/09_example_loop.asm`](programs/09_example_loop.asm)

```asm
MOVI R1, 3
MOVI R3, 0
loop:
ADDI R3, R3, 1
ADDI R1, R1, -1
BNE  loop
HALT
```

The program iterates three times. The decrement is immediately before `BNE`
because `ADDI` updates the flags.

```text
PC:  0 → 1 → 2 → 3 → 4 → 2 → 3 → 4 → 2 → 3 → 4 → 5
```

Eleven instructions retire. Final state: `R1 = 0`, `R3 = 3`, `Z = 1`. The
`BNE` at PC 4 branches back to word 2 with offset −2 while R1 is non-zero, then
falls through to `HALT` at word 5.

Two more control-flow traces are in Diagram 7: a taken `BEQ` that skips word 4,
and a `CALL`/`RET` pair that resumes at the instruction after the call.

---

## How memory works

<p align="center">
  <img src="docs/diagrams/06-memory-architecture.svg" alt="Instruction memory selected by PC 0x0002 returns ADD at word 2. Data memory is word-addressed; storing 190 to address 32 changes mem[32] from 0 to 0x00BE. Each memory contains 65,536 16-bit words. LOAD and STORE use base plus a signed 4-bit word offset." width="100%">
</p>

Instruction memory and data memory are separate arrays. Each contains 65,536
16-bit words (128 KiB). The PC is a word index, so consecutive instructions
live at addresses 0, 1, 2 — never 0, 2, 4.

`LOAD` and `STORE` use three operands: `LOAD rd, base, offset4`. The effective
address is:

```text
EA = (base + sign_extend(offset4)) mod 65536
```

`offset4` is a signed word offset in −8..+7. There is no byte addressing, no
auto-increment, and no indexed mode. The notation `LOAD R1, [R2 + 4]` is
explanatory only; the assembler expects `LOAD R1, R2, 4`.

`LOAD` reads in the same cycle and writes the destination register at the edge.
`STORE` writes memory at the edge. Neither changes a flag.

---

## Branching, CALL and RET

<details>
<summary><strong>Open the control-flow diagram</strong></summary>

<p align="center">
  <img src="docs/diagrams/07-control-flow.svg" alt="Three PC traces: sequential execution 0 to 3; a taken BEQ that jumps from 3 to 5 and skips word 4; and CALL/RET execution 0, 1, 4, 5, 2 with R15 holding return address 2." width="100%">
</p>

</details>

Normal execution adds one to the PC. Control-flow instructions overwrite it:

- **Conditional branch:** `target = PC_of_branch + sign_extend(offset8)`.
  Offset is measured in words (−128..+127). The condition tests the stored
  flags.
- **`JMP`:** condition `1000`, always taken.
- **`JMP_R Rs`:** `PC <- Rs`, no link write.
- **`CALL Rs`:** `R15 <- PC + 1; PC <- Rs`.
- **`RET`:** `PC <- R15`.

`CALL` saves the address of the instruction *after* the call. In the example,
`CALL` at PC 1 writes `R15 = 2`, jumps to the subroutine at 4, and `RET` at 5
returns to 2. R15 is a software convention: a routine that makes another call
must save it first.

---

## From assembly to machine code

<details>
<summary><strong>Open the assembler-workflow diagram</strong></summary>

<p align="center">
  <img src="docs/diagrams/08-assembler-workflow.svg" alt="Assembly workflows from source through parsing, pass-one label resolution, pass-two encoding, a hexadecimal image, instruction memory, and CPU execution. The loop label resolves to word 2 and BNE at word 4 encodes as 0xE1FE." width="100%">
</p>

</details>

The Rust assembler in `tools/dustin16-as` uses two passes:

1. **Resolve labels.** A label names the word address of the next instruction
   and does not consume a word. In the loop example, `loop` is word `0x0002`.
2. **Encode.** With every label known, branches can compute a signed
   displacement. `BNE loop` at PC 4 becomes `offset = 2 − 4 = −2`, encoded as
   `0xE1FE`.

```sh
make assembler
./tools/dustin16-as/target/debug/dustin16-as programs/09_example_loop.asm -f mem -o build/loop.hex
```

The `mem` output is a `$readmemh` image beginning with `@0000`, ready for the
simulation. Undefined labels, duplicate labels and out-of-range operands are
reported with a source line number. See [`docs/assembler.md`](docs/assembler.md).

---

## How we know it works

<p align="center">
  <img src="docs/diagrams/09-verification-architecture.svg" alt="The same program image runs on the RTL CPU and on an independent Python model. Their observed and expected traces are compared field by field: PC, flags, all registers, memory writes, and halt status. The result is PASS or the first divergent instruction." width="100%">
</p>

The RTL and the Python model are independent implementations of ISA v0.1. The
runner executes both on the same image and compares:

- the PC, ZNVC flags and all 16 registers after **every** retired instruction;
- every data-memory write and its final value;
- final halt/illegal status and the retired-instruction count.

A failure stops at the first divergent instruction and prints the address, raw
word and differing field. Final-register-only checking would hide bugs; this
does not.

### Verification gates

| Layer | What runs | Scale |
|---|---|---|
| Adder | 4-bit exhaustive, 16-bit directed + seeded random | 512 + 1,012 checks |
| ALU | all six operations, reserved opcodes, random operands | 6,031 checks |
| Register file | reset, writes, R0, boundaries, random | 4,056 checks |
| Control path | decoder, immediates, branch unit, control unit | 1,602 checks |
| PC and fetch | PC, incrementer, next-PC, fetch unit | 1,746 checks |
| Memory | image load, latency, writes, reset, read-enable | 13 checks |
| Directed programs | seven hex images + eleven assembled programs | 18 images |
| Random programs | seeded, forward-branching programs | 50 programs |
| Assembler | Rust unit + CLI integration | 16 + 7 tests |
| Reference model | ISA semantics in Python | 23 tests |
| ISA validation | encodings, fields, ranges, mappings | 96 checks |
| Static gates | Icarus elaboration, Yosys, `py_compile`, Clippy; Yosys synthesis check | `make lint`, `make synth` |

The latest full regression, `make test-all`, passed every gate, including all
18 directed images and 50/50 random programs.

**Not verified:** formal RTL/model equivalence, clock-frequency timing, and
FPGA place-and-route. `make synth` is a generic Yosys synthesis and
`check -assert`, not a timing sign-off. See
[`docs/verification.md`](docs/verification.md).

---

## Current architecture vs future pipeline

<p align="center">
  <img src="docs/diagrams/10-pipeline-roadmap.svg" alt="Left: the implemented single-cycle CPU, where one instruction occupies the whole datapath for one clock. Right: a planned five-stage IF, ID, EX, MEM, WB pipeline with five instructions overlapping, clearly marked planned, plus data, control and structural hazard notes." width="100%">
</p>

The implemented CPU is single-cycle: one instruction occupies the datapath for
a full clock, and there are no pipeline registers or hazards to resolve.

The five-stage pipeline on the right is a **development plan**, not shipped
hardware. Pipelining would overlap IF, ID, EX, MEM and WB across instructions,
which introduces data hazards (forwarding or stalls), control hazards (branch
redirection) and structural hazards (shared resources). No pipelined RTL exists
here, and no performance improvement is claimed without a measurement.

---

## Repository structure

```text
.
├── rtl/
│   ├── alu/                     # full adder, 4/16-bit adders, 16-bit ALU
│   ├── registers/               # 16 × 16-bit dual-read register file
│   ├── control/                 # decoder, immediates, branches, PC, fetch
│   ├── memory/                  # instruction and data memory
│   └── core/
│       ├── dustin16_cpu.sv      # single-cycle top level
│       └── status_register.sv   # Z N C V
├── sim/                         # self-checking testbenches and raw images
├── programs/                    # assembled directed programs, incl. examples
├── tools/
│   ├── dustin16-as/             # Rust assembler + tests
│   ├── refmodel/                # independent Python ISA model
│   ├── runner/                  # RTL-vs-model runner and random suite
│   └── diagrams/                # deterministic SVG generator for this README
├── .github/workflows/ci.yml     # test-all, lint and synth on every pull request
├── docs/
│   ├── ISA.md                   # authoritative ISA v0.1
│   ├── cpu-architecture.md
│   ├── memory-architecture.md
│   ├── assembler.md
│   ├── verification.md
│   ├── implementation-notes.md  # module-level deep dives
│   ├── diagrams/                # 10 teaching diagrams (SVG)
│   └── social/                  # LinkedIn-ready posters (PNG + SVG)
├── scripts/                     # ISA validator, waveform renderer
├── CHANGELOG.md                 # release history
├── CONTRIBUTING.md              # how to build, test and submit changes
├── LICENSE                      # MIT
├── Makefile
└── build/                       # generated output (gitignored)
```

---

## Build and run it

Requirements: Icarus Verilog, Yosys, a Rust toolchain, Python 3, and
`rsvg-convert` only if you regenerate the social PNGs.

```sh
make test-all        # full regression: modules, CPU, assembler, programs, random
make test-programs   # assemble programs/*.asm and compare RTL with the model
make test-random     # 50 seeded random programs
make lint            # elaboration, Yosys front end, Python, Clippy
make synth           # Yosys synthesis check of the CPU core
```

Assemble and run one program:

```sh
make assembler
make sim-program
./tools/dustin16-as/target/debug/dustin16-as programs/07_example_arithmetic.asm -f mem -o build/arith.hex
python3 tools/runner/run_program.py build/arith.hex
```

Regenerate the documentation images:

```sh
make diagrams        # 10 SVG diagrams
make social          # diagrams plus 4 PNG posters (needs rsvg-convert)
```

The generator is `tools/diagrams/generate.py`; it is deterministic and uses no
screenshots or image-generation services. Raw module-level simulations,
waveforms and GTKWave commands are in
[`docs/implementation-notes.md`](docs/implementation-notes.md).

---

## Documentation

| Document | Contents |
|---|---|
| [`docs/ISA.md`](docs/ISA.md) | Authoritative ISA v0.1 specification |
| [`docs/cpu-architecture.md`](docs/cpu-architecture.md) | Execution model, datapath, control flow |
| [`docs/memory-architecture.md`](docs/memory-architecture.md) | Address space, latencies, image format |
| [`docs/interfaces.md`](docs/interfaces.md) | Module interface contracts |
| [`docs/assembler.md`](docs/assembler.md) | Assembly syntax, labels, outputs, errors |
| [`docs/verification.md`](docs/verification.md) | Reference model, runner, suites, limitations |
| [`docs/implementation-notes.md`](docs/implementation-notes.md) | Adder hierarchy, ALU, register file, control path, waveforms, raw commands |
| [`CHANGELOG.md`](CHANGELOG.md) | What shipped in v1.0.0 and what is not implemented |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Toolchain, the three gates, test conventions, commit style |

### Teaching diagrams

| | |
|---|---|
| [01 — Meet DUSTIN-16](docs/diagrams/01-architecture-overview.svg) | The complete processor on one page |
| [02 — Inside the ALU](docs/diagrams/02-alu.svg) | Operands, operations, result and flags |
| [03 — The register file](docs/diagrams/03-register-file.svg) | Two reads, one write, R0/R14/R15 |
| [04 — How an instruction works](docs/diagrams/04-instruction-execution.svg) | Six logical stages in one clock |
| [05 — The instruction set](docs/diagrams/05-instruction-set.svg) | All 24 mnemonics by category |
| [06 — How memory works](docs/diagrams/06-memory-architecture.svg) | Word addressing and LOAD/STORE |
| [07 — Branching, CALL and RET](docs/diagrams/07-control-flow.svg) | Three verified PC traces |
| [08 — Assembly to machine code](docs/diagrams/08-assembler-workflow.svg) | Two-pass assembly of a real program |
| [09 — How we know it works](docs/diagrams/09-verification-architecture.svg) | RTL vs independent model |
| [10 — Pipeline roadmap](docs/diagrams/10-pipeline-roadmap.svg) | Implemented vs planned |

### Shareable visuals

- [Architecture overview](docs/social/architecture-overview.png) — 1200 × 627
- [How an instruction executes](docs/social/instruction-execution.png) — 1080 × 1350
- [From assembly to hardware](docs/social/assembly-to-hardware.png) — 1080 × 1350
- [Building a CPU from scratch](docs/social/building-a-cpu.png) — 1200 × 627

---

## Roadmap

1. **Exceptions and interrupts** — trap vector, saved PC/status, timer.
2. **Extended arithmetic** — shifts and a wider immediate path.
3. **Five-stage pipeline** — IF/ID/EX/MEM/WB with forwarding and hazard handling, then a timing-closed target.
4. **Formal verification** — equivalence properties between the reference model and RTL beyond simulation.

Current limitations: single-cycle only, no byte addressing, no exceptions, and
`CALL` takes a register target rather than a label. Memory initialization is a
simulation/FPGA-flow feature; the generic synthesized core has no ROM init.

---

## Contributing

Issues and pull requests are welcome. Every change is expected to keep the RTL,
the Python reference model, the assembler and the documentation in agreement,
and to pass the same three gates CI runs:

```sh
make test-all   # full regression
make lint       # elaboration, Yosys front end, Python, Clippy
make synth      # synthesis check of the CPU core
```

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for prerequisites, test conventions and
the rule that generated diagrams are edited in the generator, never by hand.

---

## License

DUSTIN-16 is released under the [MIT License](LICENSE). You may use, modify and
redistribute the RTL, assembler, tooling and documentation, with the copyright
notice retained.

---

<p align="center"><sub>DUSTIN-16 · v1.0.0 · ISA v0.1 · built from scratch, one verified block at a time</sub></p>
