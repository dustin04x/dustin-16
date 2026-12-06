#!/usr/bin/env python3
"""Generate randomized DUSTIN-16 programs and compare RTL against the model.

Programs are straight-line or forward-branching only, so they always
terminate. They exercise random ALU operations, ADDI, MOVI, LOAD, STORE,
conditional branches and forward JMPs over random register/immediate values.
CALL/RET nesting is covered by the directed programs instead.
"""

from __future__ import annotations

import argparse
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, ROOT)
sys.path.insert(0, os.path.join(ROOT, "tools"))

from runner.run_program import compare, run_sim  # noqa: E402
from refmodel.dustin16_ref import load_hex  # noqa: E402

R_OPS = [0x2, 0x3, 0x4, 0x5, 0x6, 0x7]
CONDS = list(range(0x9))  # BEQ..JMP


def enc_r(op: int, rd: int, rs1: int, rs2: int) -> int:
    return (op << 12) | (rd << 8) | (rs1 << 4) | rs2


def generate(seed: int, length: int) -> list[int]:
    rng = random.Random(seed)
    words: list[int] = []
    for index in range(length):
        # Keep every forward branch target at or before the trailing HALT.
        remaining = length - index
        max_forward = max(1, min(4, remaining))
        kind = rng.random()
        if kind < 0.34:
            op = rng.choice(R_OPS)
            if op == 0x7:
                words.append(enc_r(op, rng.randrange(16), rng.randrange(16), 0))
            else:
                words.append(enc_r(op, rng.randrange(16), rng.randrange(16), rng.randrange(16)))
        elif kind < 0.48:
            imm = rng.randrange(-8, 8) & 0xF
            words.append((0x8 << 12) | (rng.randrange(16) << 8) | (rng.randrange(16) << 4) | imm)
        elif kind < 0.62:
            words.append((0x9 << 12) | (rng.randrange(16) << 8) | rng.randrange(256))
        elif kind < 0.74:
            words.append((0xC << 12) | (rng.randrange(16) << 8) | (rng.randrange(16) << 4) | rng.randrange(16))
        elif kind < 0.86:
            words.append((0xD << 12) | (rng.randrange(16) << 8) | (rng.randrange(16) << 4) | rng.randrange(16))
        elif kind < 0.94:
            # Forward conditional branch: displacement 1..4 words.
            words.append((0xE << 12) | (rng.choice(CONDS[:8]) << 8) | rng.randint(1, max_forward))
        else:
            words.append((0xE << 12) | (0x8 << 8) | rng.randint(1, max_forward))
    words.append(0x1000)  # HALT
    return words


def write_hex(path: str, words: list[int]) -> None:
    with open(path, "w", encoding="utf-8") as handle:
        handle.write("@0000\n")
        for word in words:
            handle.write(f"{word:04X}\n")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=50)
    parser.add_argument("--seed", type=int, default=0xD0051)
    parser.add_argument("--length", type=int, default=24)
    parser.add_argument("--outdir", default=os.path.join(ROOT, "build", "random"))
    parser.add_argument("--sim", default=os.path.join(ROOT, "build", "tb_program.out"))
    args = parser.parse_args()

    os.makedirs(args.outdir, exist_ok=True)
    failures = 0
    for index in range(args.count):
        seed = args.seed + index
        words = generate(seed, args.length)
        path = os.path.join(args.outdir, f"random_{index:03d}.hex")
        write_hex(path, words)
        program = load_hex(path)
        sim = run_sim(args.sim, path, max_cycles=len(words) * 8 + 64)
        errors = compare(program, sim, max_cycles=len(words) * 8 + 64,
                         label=f"random seed={seed}")
        for error in errors:
            print(error, file=sys.stderr)
        failures += 1 if errors else 0

    print(f"random programs: {args.count - failures}/{args.count} passed")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
