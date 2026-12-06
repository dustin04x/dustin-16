# Contributing to DUSTIN-16

Thanks for looking at the project. This repository is a complete, verified
single-cycle processor, so changes are expected to keep the RTL, the reference
model, the assembler and the documentation telling the same story.

## Prerequisites

| Tool | Used for |
|---|---|
| Icarus Verilog (`iverilog`, `vvp`) | simulation and testbenches |
| Yosys | lint front end and synthesis check |
| Rust toolchain (`cargo`, `clippy`) | assembler and its tests |
| Python 3 | reference model, runner, ISA validator, diagram generator |
| Graphviz (`dot`) | regenerating `.dot` diagrams |
| `rsvg-convert` | optional — rasterizing the social PNG posters |

## Before you open a pull request

Run the three gates. CI runs exactly the same commands.

```sh
make test-all   # modules, CPU, assembler, directed programs, random suite, ISA
make lint       # elaboration, Yosys front end, Python syntax, Clippy
make synth      # Yosys synthesis of the CPU core
```

If you touched an instruction, also run `make validate-isa`. A change is only
complete when the RTL and the Python reference model agree, so a new
instruction or behavior normally needs changes in all of:

- `rtl/` — the hardware,
- `docs/ISA.md` — the authoritative specification,
- `tools/refmodel/` — the independent model,
- `tools/dustin16-as/` — encoding and parsing,
- `sim/` and `programs/` — a testbench and/or directed program that covers it.

## Adding tests

- Testbenches live in `sim/tb_*.sv`, are self-checking, print `PASS`/`FAIL`
  per case, and exit nonzero through `$fatal` on failure.
- Directed programs live in `programs/*.asm` and are compared against the
  reference model by `make test-programs`; raw memory images belong in
  `sim/programs/*.hex`.
- The random suite is seeded and deterministic — never commit a seed that
  only passes by chance.

## Documentation and generated assets

- The teaching diagrams and posters are generated: edit
  `tools/diagrams/generate.py`, then run `make diagrams` (SVGs) and
  `make social` (SVGs + PNGs). Do not hand-edit files under `docs/diagrams/`
  or `docs/social/`.
- Graphviz diagrams are edited in their `.dot` source, never in the `.svg`.
- Every image must keep a meaningful `alt`/`<desc>` so the documentation stays
  accessible.

## Style

- SystemVerilog is the source of truth: use `always_ff` for sequential logic
  and `always_comb` for combinational logic, and keep modules small and named
  `dustin16_*`.
- Prefer clear names and short comments explaining *why* a block exists over
  restating what the code already says.
- Keep the README beginner-facing: plain language, no unexplained jargon, and
  no claim that the repository does not back up.

## Commits

History follows Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`,
`build:`), scoped by area where useful, for example
`fix(alu): correct carry-out on subtraction`.

Please keep pull requests focused on one change. Commits that mix an RTL
behavior change with unrelated documentation edits are hard to review.
