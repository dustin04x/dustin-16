# DUSTIN-16 Assembler (`dustin16-as`)

**Location:** `tools/dustin16-as/` · **Language:** Rust 2021
**Source of truth:** `docs/ISA.md` (ISA v0.1)

A two-pass assembler for every instruction defined by ISA v0.1. It does not
invent opcodes for pseudo-instructions: the only pseudo-instruction is `MOV`,
which the ISA itself defines as `OR rd, rs, rs`.

---

## 1. Build and run

```sh
cd tools/dustin16-as
cargo build --release
./target/release/dustin16-as input.asm -o output.hex -f mem
```

From the repository root:

```sh
make assembler                 # debug build
make test-assembler            # unit + integration tests
```

## 2. Command line

```
dustin16-as <INPUT> [-o FILE] [-f hex|mem|bin] [--origin ADDR] [--limit N]
```

| Option | Meaning |
|--------|---------|
| `-o, --output` | Output file (default: stdout) |
| `-f, --format` | `hex` (default), `mem`, or `bin` |
| `--origin` | Word address of the first instruction (decimal or `0x` hex) |
| `--limit` | Emit at most N words |

Output formats:

- **`hex`** — one 4-digit uppercase hex word per line. An `@ADDR` header is
  added when `--origin` is nonzero.
- **`mem`** — always starts with `@ADDR`; a `$readmemh` image usable directly
  by the simulator.
- **`bin`** — one 16-character binary word per line.

## 3. Source syntax

```asm
; comment to end of line
// also a comment

start:  MOVI r1, 10          ; label and instruction may share a line
        MOVI r2, 0x14
        ADD  r3, r1, r2
        BEQ  done            ; label target
        JMP  start           ; signed displacement resolved by the assembler
done:   HALT
```

- Mnemonics and register names are case-insensitive.
- Operands are separated by whitespace and/or commas.
- Labels may appear alone or at the start of an instruction line.
- Label names start with a letter, `_`, or `.` and continue with letters,
  digits, `_`, or `.`.
- Immediates may be decimal, `0x` hex, `0b` binary, and may be signed
  (`-3`, `-0x3`).

### Registers

`r0`–`r15`, plus `sp` (= r14), `lr` and `ra` (= r15). R0 is a normal writable
register.

### Instructions

| Form | Mnemonics | Operands | Range / notes |
|------|-----------|----------|---------------|
| R | `ADD SUB AND OR XOR` | `rd, rs1, rs2` | registers |
| R | `NOT` | `rd, rs1` | `rs2` encoded as 0 |
| I | `ADDI` | `rd, rs1, imm4` | −8..7, sign-extended |
| I' | `MOVI` | `rd, imm8` | 0..255, zero-extended |
| M | `LOAD` | `rd, base, offset4` | −8..7 words |
| M | `STORE` | `rs, base, offset4` | −8..7 words |
| B | `BEQ BNE BMI BPL BCS BCC BVS BVC JMP` | `offset` or `label` | −128..127 words |
| S | `RET` | — | `PC ← R15` |
| S | `JMP_R` | `rs` | `PC ← rs` |
| S | `CALL` | `rs` | `R15 ← PC+1; PC ← rs` |
| S | `NOP`, `HALT` | — | dedicated opcodes |
| pseudo | `MOV` | `rd, rs` | encodes `OR rd, rs, rs` |

There is **no** PC-relative `CALL label` form in v0.1. To call a labelled
routine, load its address into a register first:

```asm
MOVI r2, routine      ; ERROR: MOVI takes an 8-bit number, not a label
MOVI r2, 5            ; OK when routine is at word address 5
CALL r2
```

`MOVI` cannot take a label because the ISA immediate is only 8 bits and the
label would require relocation into a zero-extended field. Compute the
address in software or use an absolute numeric address.

## 4. Two-pass resolution

1. **Pass 1** walks the parsed lines, records each label at the current word
   address, and assigns an address to each instruction.
2. **Pass 2** encodes instructions. Branch labels become
   `label_address − instruction_address` (word units) and are checked against
   −128..127.

Labels are 16-bit word addresses. Duplicate labels, undefined labels, and
out-of-range branch displacements are errors.

## 5. Errors

Errors are printed to stderr and the process exits nonzero. Every syntax and
semantic error carries a 1-based source line:

```
error at line 2: 8-bit unsigned immediate out of range: 999 (allowed 0..=255)
error at line 7: undefined label `loop_end`
error at line 1: branch displacement 200 from PC 0x0000 is out of range (-128..=127 words)
error at line 4: invalid register `r16` (expected r0-r15, sp, lr, or ra)
```

The line number is preserved through both passes, so undefined-label and
range errors point at the branch, not at end of file.

## 6. Tests

- `cargo test` runs 16 unit tests (parser, encoding of every documented ISA
  example, labels, ranges, aliases) and 7 CLI integration tests (hex/mem/bin
  output, origin handling, output file, line-numbered errors, overflow).
- `make test-programs` assembles `programs/*.asm` and executes each image on
  the RTL CPU, comparing full architectural state and memory effects against
  the independent Python reference model.
