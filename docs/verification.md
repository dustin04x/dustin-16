# DUSTIN-16 Verification

**Philosophy:** the RTL is checked against an independently written
architectural model, at whole-program granularity, with exact reporting of the
first divergent instruction. Compiling is not evidence that the processor
works; successful end-to-end execution is.

---

## 1. Layers

| Layer | What it checks | Command |
|-------|----------------|---------|
| Unit testbenches | each module against directed + randomized vectors | `make test-adder4`, `test-alu16`, `test-regfile`, `test-control-all`, `test-fetch-all` |
| Memory subsystem | initialization, latency, writes, reset semantics | `make test-memory` |
| CPU integration | a directed program halts with expected registers | `make test-cpu` |
| Reference model | ISA semantics in Python, independent of RTL | `make test-reference` |
| Assembler | encoding, labels, ranges, CLI formats, errors | `make test-assembler` |
| Program runner | RTL vs reference model on directed images | `make test-programs` |
| Random suite | seeded straight-line / forward-branch programs | `make test-random` |
| Static gates | elaboration, synthesis, lint | `make lint`, `make synth` |
| Aggregate | all of the above | `make test-all` |

## 2. Independent reference model

`tools/refmodel/dustin16_ref.py` implements the ISA from the specification
only. It has its own decoder, register file, PC, flags, memory dictionary and
instruction semantics; it imports no RTL and shares no generated tables with
the CPU. `tools/refmodel/test_ref.py` contains 23 unit tests covering every
instruction class, flags, sign extension, branch conditions, CALL/RET,
wraparound, memory side effects and reserved encodings.

The model defines the observed cycle contract:

- HALT and illegal words are **not** clocked and leave the PC on their own
  address;
- every other instruction is one step and advances the PC (or redirects it);
- data memory is a sparse word-addressed map, defaulting to zero.

## 3. Program runner

`tools/runner/run_program.py`:

1. loads a `$readmemh` image (the assembled program);
2. runs `build/tb_program.out` with `+PROGRAM=<image>` and `+TRACE`;
3. parses `TRACE`, `STATE`, `REG` and `MEM` lines;
4. runs the reference model on the same image;
5. compares, in order:
   - every per-instruction post-state (PC, flags, all registers) to find the
     **first divergent instruction**;
   - final PC, halted/illegal status, retired-instruction count, flags and all
     16 registers;
   - the union of written data-memory addresses and their final values.

On a mismatch it prints the instruction address, raw word, disassembly and the
differing fields:

```
FAIL build/programs/03_call_nested.hex
  first divergence at step 4: PC 0007: F450 CALL r5; r15 0008 != 0009
  final pc: RTL 0009 != reference 000A
```

`sim/tb_program.sv` also captures every STORE into a shadow array so a write
that one side performed and the other did not is detected.

## 4. Directed programs

| Image | Covers | Expected result |
|-------|--------|-----------------|
| `sim/programs/test1_basic.hex` | MOVI/ADD/HALT | r1=10, r2=20, r3=30 |
| `sim/programs/test2_arithmetic.hex` | all R-type ops, ADDI, NOT | arithmetic/logical results |
| `sim/programs/test3_branch.hex` | BEQ taken, skipped word | r1=42 |
| `sim/programs/test4_call_ret.hex` | CALL/RET | r2=200, r3=172, link return |
| `sim/programs/test5_load_store.hex` | STORE/LOAD | mem[10]=100, r4=100 |
| `sim/programs/test6_invalid.hex` | reserved opcode | illegal, PC=0, no writes |
| `sim/programs/test7_pc_wrap.hex` | JMP_R to 0xFFFF, PC wrap | halt at 0xFFFF |
| `programs/01_arithmetic.asm` | R-type + ADDI + borrow branch | r3=0x12 … r12=1 |
| `programs/02_branches.asm` | all nine branch conditions | r10=9 |
| `programs/03_call_nested.asm` | nested CALL/RET with saved LR | r1=11 |
| `programs/04_memory.asm` | positive + negative offsets | mem[0x20], mem[0x38], r8=1 |
| `programs/05_jmp_r.asm` | register jump skips words | r3=0x2A, r2=0 |
| `programs/06_halt.asm` | HALT as first word | halted, zero steps |
| `programs/07_example_arithmetic.asm` | MOVI + ADD example | r1=5, r2=3, r3=8 |
| `programs/08_example_memory.asm` | STORE then LOAD at word 32 | mem[32]=190, r3=190 |
| `programs/09_example_loop.asm` | countdown loop with BNE | r1=0, r3=3, Z=1 |
| `programs/10_example_branch_skip.asm` | taken BEQ skips one word | r3=7, Z=1 |
| `programs/11_example_call.asm` | CALL/RET return through R15 | r3=42, r15=2 |

All 18 are compared against the reference model; none is checked only by
hand-written expected registers.

## 5. Random programs

`tools/runner/random_suite.py` generates seeded programs of 24 words mixing:

- ADD/SUB/AND/OR/XOR/NOT over random registers;
- ADDI with valid signed immediates;
- MOVI with 8-bit immediates;
- LOAD/STORE with random base registers and offsets;
- forward-only conditional branches and JMPs (displacement clamped so the
  trailing HALT is always reachable);
- a final HALT.

Forward-only control flow guarantees termination without assuming branch
outcomes. Default: 50 programs, seed `20261206`, reproducible. Each is run on
the RTL and the reference model and compared exactly.

## 6. What is not verified

- **Formal equivalence** between RTL and the reference model. Verification is
  simulation-based over directed and seeded-random programs.
- **Timing / clock frequency.** No static timing analysis or FPGA place-and-
  route is run; `make synth` is a generic Yosys synthesis and `check -assert`,
  not a timing sign-off.
- **Byte addressing, exceptions, interrupts, pipelining.** Not implemented in
  v0.1 and therefore not tested.
- **Memory image loading in hardware.** `$readmemh` initialization is a
  simulation and FPGA-flow feature; the generic synthesized core has no ROM
  init.
