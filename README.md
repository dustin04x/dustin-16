# DUSTIN-16

A custom 16-bit CPU built from the ground up for learning digital hardware design.

---

## Description

DUSTIN-16 is an educational project that constructs a 16-bit CPU entirely from scratch using SystemVerilog. The goal is to learn digital hardware design by implementing every component — starting with basic arithmetic units and progressing through the ALU, register file, instruction decode, control logic, and memory interface. No third-party IP cores or pre-built CPU frameworks are used; every module is written and verified by hand.

This repository currently contains the foundational arithmetic building block: a **4-bit ripple-carry adder** with a self-checking testbench, waveform visualization, and synthesized gate-level diagrams. The adder is a verified, standalone module that will later be extended to 16 bits and integrated into the ALU.

---

## Project Status

| Category      | Items                                                                                           |
|---------------|--------------------------------------------------------------------------------------------------|
| **Implemented** | `dustin16_full_adder` (1-bit full adder, `rtl/alu/full_adder.sv`)<br>`dustin16_adder_4bit` (4-bit ripple-carry adder, `rtl/alu/adder_4bit.sv`, internal `carry[2:0]`, `carry_in` at bit 0, `carry_out` from bit 3)<br>Self-checking testbench (`sim/tb_adder_4bit.sv`) — 512 cases, `$fatal` on failure<br>VCD waveform output (`build/adder_4bit.vcd`)<br>Architectural block diagram, ripple-carry flow diagram, Yosys gate-level schematic, static timing diagram SVG |
| **Planned**   | 16-bit ripple-carry adder<br>ALU (arithmetic, logic, shift, compare)<br>Register file<br>Instruction decode & control unit<br>Program counter, branch logic<br>Memory interface<br>Full CPU integration & system-level testbench |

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

---

## Project Structure

```
.
├── README.md
├── Makefile
├── rtl/
│   └── alu/
│       ├── full_adder.sv     # 1-bit full adder (dustin16_full_adder)
│       └── adder_4bit.sv     # 4-bit ripple-carry adder (dustin16_adder_4bit)
├── sim/
│   ├── tb_full_adder.sv      # (exists, not yet used by Makefile)
│   └── tb_adder_4bit.sv      # 512-case self-checking testbench
├── scripts/
│   └── vcd_waveform.py       # Renders static SVG timing diagram from VCD
├── docs/
│   ├── adder-design.md       # Detailed from-scratch guide
│   ├── adder_4bit_block.dot  # Architectural block diagram source (Graphviz)
│   └── images/
│       ├── adder-4bit-architecture.dot
│       ├── adder-4bit-architecture.svg
│       ├── adder-4bit-schematic.svg   # Yosys synthesized gate-level
│       ├── adder-4bit-waveform.svg    # Static timing diagram from VCD
│       ├── ripple-carry-flow.dot
│       └── ripple-carry-flow.svg
└── build/                    # Generated (gitignored)
    ├── adder_4bit.out        # Compiled simulation binary
    ├── adder_4bit.vcd        # Waveform dump (source for GTKWave + SVG)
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
```

---

## Limitations & Next Milestones

### Limitations

- **Ripple-carry propagation delay grows with bit width.** Each stage waits for the carry from the stage to its right. Worst-case delay is proportional to the number of bits (4 stages here; 64 stages would be 16× slower). Carry-lookahead and other parallel-prefix schemes address this but are not yet implemented.
- **Only the adder exists so far.** No ALU, no registers, no instruction decode, no control logic, no memory interface, no CPU integration.

### Next Milestones

1. **16-bit ripple-carry adder** — extend `dustin16_adder_4bit` to 16 bits (straightforward chaining).
2. **ALU** — add arithmetic (sub, increment, decrement), logic (and, or, xor, not), shifts, compares.
3. **Register file** — 16 × 16-bit general-purpose registers with dual-read, single-write ports.
4. **Instruction decode & control** — define a minimal ISA, build decoder, control signal generation.
5. **Program counter & branch logic** — sequential fetch, conditional/unconditional branches.
6. **Memory interface** — instruction/data memory, load/store.
7. **Full CPU integration & system-level testbench** — end-to-end program execution.

---

*DUSTIN-16 — built from scratch, one verified block at a time.*