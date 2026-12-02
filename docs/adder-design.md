# The 4-Bit Ripple-Carry Adder — A From-Scratch Guide

This document explains how the adder in this project works, why it is built the
way it is, and how to build, simulate, and look at it. It assumes you are new to
digital logic and SystemVerilog, so every idea is introduced from the ground up.

The actual design lives in two files:

- `rtl/alu/full_adder.sv` — a **1-bit** full adder (`dustin16_full_adder`).
- `rtl/alu/adder_4bit.sv` — four of those chained into a **4-bit** adder
  (`dustin16_adder_4bit`).

---

## 1. Half adders vs. full adders

### The half adder

A **half adder** adds two single bits (`a` and `b`) and produces a 2-bit answer:

| a | b | sum | carry |
|---|---|-----|-------|
| 0 | 0 |  0  |   0   |
| 0 | 1 |  1  |   0   |
| 1 | 0 |  1  |   0   |
| 1 | 1 |  0  |   1   |

In equations:

```text
sum   = a XOR b
carry = a AND b
```

It is called a *half* adder because it can only add **two** inputs. It has no way
to accept a carry that came in from a previous column.

### Why the half adder is not enough

When you add multi-bit numbers by hand, each column can receive a carry from the
column to its right. A half adder cannot take that incoming carry, so you cannot
chain half adders together to build a wide adder.

### The full adder

A **full adder** adds **three** single bits: `a`, `b`, and `carry_in`. It is a
half adder that also accepts the carry coming from the previous stage. That third
input is exactly what lets us chain adders together.

```text
sum       = a XOR b XOR carry_in
carry_out = (a AND b) OR (carry_in AND (a XOR b))
```

This is the equation implemented in `rtl/alu/full_adder.sv`.

---

## 2. The full-adder equations, term by term

### Sum

```text
sum = a XOR b XOR carry_in
```

XOR (`^`) returns `1` when an **odd** number of its inputs are `1`. So `sum` is
`1` when one or three of `{a, b, carry_in}` are `1` — which is exactly the
"ones digit" of adding three bits.

### Carry out

```text
carry_out = (a AND b) OR (carry_in AND (a XOR b))
```

Read this as two separate ways to produce a carry, OR'd together:

- **`a AND b`** — both `a` and `b` are `1`, so this column already produces a
  carry regardless of what came in. (This is the "generate" case.)
- **`carry_in AND (a XOR b)`** — exactly one of `a` or `b` is `1` (so
  `a XOR b` is `1`), *and* a carry came in. The incoming carry "propagates"
  through this column. (This is the "propagate" case.)

If either case is true, `carry_out` is `1`.

In the RTL, an intermediate signal `partial_sum = a ^ b` is computed once and
reused by both equations:

```systemverilog
assign partial_sum = a ^ b;
assign sum         = partial_sum ^ carry_in;
assign carry_out   = (a & b) | (partial_sum & carry_in);
```

---

## 3. What carry-in and carry-out mean

- **`carry_in`** is the carry produced by the stage to the *right* (the less
  significant column). For the very first stage it is an external input (usually
  `0`, but the testbench also tries `1`).
- **`carry_out`** is the carry this stage sends to the stage on its *left* (the
  more significant column).

A carry means "this column added up to 2 or more, so 1 belongs in the next
column to the left" — exactly like carrying a `1` when you add by hand.

---

## 4. How the ripple-carry architecture works

The 4-bit adder (`dustin16_adder_4bit`) instantiates four full adders named
`fa0`, `fa1`, `fa2`, `fa3`. The carry produced by each stage feeds the next
stage to its left:

```text
carry_in -> fa0 -> fa1 -> fa2 -> fa3 -> carry_out
```

Concretely (from `rtl/alu/adder_4bit.sv`):

- `fa0` adds `a[0]`, `b[0]`, and `carry_in`; its carry becomes `carry[0]`.
- `fa1` adds `a[1]`, `b[1]`, and `carry[0]`; its carry becomes `carry[1]`.
- `fa2` adds `a[2]`, `b[2]`, and `carry[1]`; its carry becomes `carry[2]`.
- `fa3` adds `a[3]`, `b[3]`, and `carry[2]`; its carry becomes `carry_out`.

The carry "ripples" from stage 0 up to stage 3, which is why this is called a
**ripple-carry** adder.

---

## 5. Why the carry chain starts at bit 0

Bit `0` is the **least significant bit** (the rightmost column). We start there
because that is how we add by hand: right-to-left, with each column passing its
carry to the column on the left. Starting at the least significant bit and
rippling toward the most significant bit matches that process exactly.

---

## 6. Why the 4-bit result can need five bits

Adding two 4-bit numbers can produce a 5-bit answer. The classic example:

```text
  1111   (15)
+ 0001   ( 1)
------
 1 0000  (16)
```

The lower four bits are `0000` and the fifth bit (the final `carry_out`) is `1`,
giving `1 0000` = 16. The 5-bit result is `{carry_out, sum}` — `carry_out` is the
5th (most significant) bit. The testbench builds a 5-bit `expected` value the same
way so nothing is lost:

```systemverilog
expected = {4'b0, carry_in} + {1'b0, a} + {1'b0, b};
actual   = {carry_out, sum};
```

---

## 7. Block diagram

This is the structural view: four full-adder stages with the carry rippling up
the chain. (The boxes `fa0`..`fa3` are the full adders; `a0..a3` and `b0..b3`
are the operand bits; `sum[0..3]` are the sum outputs.)

```mermaid
flowchart LR
    CI[carry_in] --> FA0
    subgraph FA0[Full Adder 0]
        A0[a0] --> FA0
        B0[b0] --> FA0
        FA0 --> S0[sum0]
    end
    FA0 -->|carry0| FA1
    subgraph FA1[Full Adder 1]
        A1[a1] --> FA1
        B1[b1] --> FA1
        FA1 --> S1[sum1]
    end
    FA1 -->|carry1| FA2
    subgraph FA2[Full Adder 2]
        A2[a2] --> FA2
        B2[b2] --> FA2
        FA2 --> S2[sum2]
    end
    FA2 -->|carry2| FA3
    subgraph FA3[Full Adder 3]
        A3[a3] --> FA3
        B3[b3] --> FA3
        FA3 --> S3[sum3]
    end
    FA3 -->|carry_out| CO[carry_out]
```

---

## 8. Building, simulating, and testing

All commands below are **FISH shell** commands — type them in a fish terminal from
the project root (`/home/dustin/Projects/dustin-16`). They are *not* Makefile
internals; the Makefile just runs the equivalent commands for you.

### Run the full verification test (compile + simulate)

```fish
make test-adder4
```

This compiles the RTL and testbench, runs all **512** cases (carry_in 0..1 × a
0..15 × b 0..15), prints a pass/fail summary, and exits nonzero if anything
fails.

### Just compile and simulate (no extra message)

```fish
make sim-adder4
```

### The raw tools, by hand (what `make` runs under the hood)

```fish
# Compile the 1-bit adder, the 4-bit adder, and the testbench:
iverilog -g2012 -o build/adder_4bit.out rtl/alu/full_adder.sv rtl/alu/adder_4bit.sv sim/tb_adder_4bit.sv

# Run the simulation (writes build/adder_4bit.vcd and prints the summary):
vvp build/adder_4bit.out
```

### Open the waveforms

```fish
make wave-adder4
```

This runs the simulation (to produce a fresh `build/adder_4bit.vcd`) and opens
GTKWave in the background so your shell returns immediately.

### Clean up generated files

```fish
make clean
```

This deletes the `build/` directory. The authoritative block-diagram source lives
in `docs/adder_4bit_block.dot`, so cleaning never destroys it.

---

## 9. Generating and viewing the diagrams

```fish
make diagram-adder4
```

This produces, under `build/`:

- `adder_4bit_block.svg` and `adder_4bit_block.pdf` — the **architectural /
  structural block diagram**, rendered by Graphviz `dot` from the hand-authored
  source `docs/adder_4bit_block.dot`. This shows the four full-adder stages and
  how the carry ripples between them.
- `adder_4bit_synth.svg` — the **Yosys gate-level schematic**, generated by
  synthesis. This shows the actual logic gates the tools inferred from your RTL.

**The difference matters:** the block diagram is a human-friendly structural
picture (boxes and arrows). The Yosys schematic is the real gate-level view the
synthesis tool produced. They describe the same circuit at different levels of
detail.

View them by opening the files directly:

- Open `build/adder_4bit_block.svg` in a web browser (SVG renders in any browser).
- Open `build/adder_4bit_block.pdf` in a PDF viewer.

---

## 10. Reading the waveform in GTKWave

After `make wave-adder4`, GTKWave opens `build/adder_4bit.vcd`. Add these signals
to the waveform window (select them in the signal list on the left and drag or
click to add):

- `a` and `b` — the two 4-bit operands.
- `carry_in` — the external carry into stage 0.
- `sum` — the 4-bit sum result.
- `carry_out` — the final carry (the 5th bit of the answer).
- `dut.carry` — the internal 3-bit carry bus `carry[2:0]` between stages. (Expand
  `dut` in the hierarchy to find it, then add `carry`.)

### How to read carry propagation

Each test case occupies a **10 ns** slot in time (the testbench waits `#10`
between cases). Within a slot:

1. Watch `carry[0]` light up first — stage 0 produces its carry earliest.
2. Then the carry ripples upward: `carry[1]`, then `carry[2]`, then `carry_out`.
   You can literally see the carry move up the chain one stage at a time.
3. The **5th bit** of the result is `carry_out`. For example, when `a = 1111`
   and `b = 0001`, you will see `sum = 0000` and `carry_out = 1`, i.e. the answer
   `1 0000`.

Because every case is a fixed 10 ns wide, you can step through the 512 cases one
slot at a time and watch the carry ripple for each.

---

## 11. Limitations of ripple-carry adders

The ripple-carry design is simple and correct, but it has one real drawback:
**propagation delay grows with bit width.**

Each stage must wait for the carry from the stage to its right before it can
produce its own carry and sum. So the worst-case delay is roughly proportional to
the number of bits — a 4-bit adder ripples through 4 stages, a 64-bit adder would
ripple through 64. The carry has to "walk" the whole chain.

Faster schemes exist. **Carry-lookahead** adders, for example, compute the carries
in parallel from the inputs instead of waiting for them to ripple, trading extra
hardware for much shorter delay. That is good future reading once you are
comfortable with the ripple-carry design here.