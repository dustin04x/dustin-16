# Changelog

All notable changes to DUSTIN-16 are recorded here.

The project version describes the whole repository (RTL + assembler + tooling +
documentation). The instruction set has its own version, `ISA v0.1`, documented
in [`docs/ISA.md`](docs/ISA.md).

## [1.0.0] — 2026-12-06

First complete, verified release of the single-cycle DUSTIN-16 processor.

### Added

- **ISA v0.1** — a fixed 16-bit instruction word covering arithmetic, logical,
  immediate, load/store, branch, jump, call/return, and halt instructions.
  24 mnemonics plus `MOV` as an ISA-defined alias for `OR rd, rs, rs`.
- **Datapath** — a hierarchical 16-bit ripple-carry adder, a 16-bit ALU with
  `Z N C V` flags, and a 16 × 16-bit dual-read, single-write register file.
- **Control path** — instruction decoder, immediate generator, branch unit,
  control unit, PC incrementer, program counter, next-PC selection, and fetch
  unit.
- **Memory** — separate instruction and data memories, each 65,536 × 16-bit
  words and addressed by word index.
- **Core** — `rtl/core/dustin16_cpu.sv`, integrating every block into a
  single-cycle processor with one instruction retiring per clock, plus a
  dedicated status register.
- **Assembler** — a two-pass Rust assembler (`tools/dustin16-as`) with labels,
  directives, `-f mem` memory images, and human-readable error messages.
- **Verification** — an independent Python reference model that shares no code
  with the RTL, an instruction-level runner that compares complete
  architectural state, 11 directed programs, and a deterministic 50-program
  seeded random suite.
- **Tooling** — a Makefile with per-module gates plus aggregate `test-all`,
  `lint`, `synth`, `validate-isa`, `diagrams`, and `social` targets, and a
  GitHub Actions workflow that runs `test-all`, `lint`, and `synth` on every
  pull request.
- **Documentation** — ISA, architecture, memory, interface, assembler,
  verification, and implementation notes, 10 teaching SVG diagrams, 4
  LinkedIn-ready posters, and a README that walks through the whole machine.

### Known limitations

- Single-cycle only; the five-stage pipeline in Diagram 10 is a plan, not
  implemented hardware.
- Word addressing only — no byte-addressed memory.
- No exceptions or interrupts.
- `CALL` takes a register target rather than a label.
- Memory initialization is a simulation/FPGA-flow feature; the generic
  synthesized core has no ROM init.
