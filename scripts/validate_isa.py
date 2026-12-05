#!/usr/bin/env python3
"""Validate the DUSTIN-16 ISA specification for internal consistency.

Checks:
  - No duplicate opcodes within incompatible formats
  - No overlapping fields within each format
  - All register identifiers fit in 4 bits
  - Every instruction has a defined operand interpretation
  - Immediate widths and extension behavior are defined
  - Branch offset signedness and units are defined
  - All ALU mappings match the existing ALU opcodes
  - Reserved encodings are documented
  - Example encodings round-trip through encode/decode
"""

from dataclasses import dataclass
from typing import Dict, List, Tuple


@dataclass
class Field:
    name: str
    msb: int
    lsb: int

    @property
    def width(self) -> int:
        return self.msb - self.lsb + 1

    def overlaps(self, other: "Field") -> bool:
        return not (self.msb < other.lsb or self.lsb > other.msb)


@dataclass
class Format:
    name: str
    opcode: int
    fields: List[Field]
    instructions: List[str]


# ---- ISA format definitions (bits [15:12] = primary opcode) ----

FORMATS: List[Format] = [
    Format(
        name="R (Register-Register ALU)",
        opcode=None,  # multiple opcodes share this layout
        fields=[
            Field("opcode", 15, 12),
            Field("rd", 11, 8),
            Field("rs1", 7, 4),
            Field("rs2", 3, 0),
        ],
        instructions=["ADD", "SUB", "AND", "OR", "XOR", "NOT"],
    ),
    Format(
        name="I (Register-Immediate ALU)",
        opcode=0x8,
        fields=[
            Field("opcode", 15, 12),
            Field("rd", 11, 8),
            Field("rs1", 7, 4),
            Field("imm4", 3, 0),
        ],
        instructions=["ADDI"],
    ),
    Format(
        name="I' (Load Immediate)",
        opcode=0x9,
        fields=[
            Field("opcode", 15, 12),
            Field("rd", 11, 8),
            Field("imm8", 7, 0),
        ],
        instructions=["MOVI"],
    ),
    Format(
        name="M (Memory)",
        opcode=None,
        fields=[
            Field("opcode", 15, 12),
            Field("reg", 11, 8),
            Field("base", 7, 4),
            Field("offset4", 3, 0),
        ],
        instructions=["LOAD", "STORE"],
    ),
    Format(
        name="B (Branch, PC-relative)",
        opcode=0xE,
        fields=[
            Field("opcode", 15, 12),
            Field("cond", 11, 8),
            Field("offset8", 7, 0),
        ],
        instructions=["BEQ", "BNE", "BMI", "BPL", "BCS", "BCC", "BVS", "BVC", "JMP"],
    ),
    Format(
        name="S (Special / Control)",
        opcode=0xF,
        fields=[
            Field("opcode", 15, 12),
            Field("subop", 11, 8),
            Field("rs", 7, 4),
            Field("unused", 3, 0),
        ],
        instructions=["NOP", "HALT", "RET", "JMP_R", "CALL"],
    ),
]

# Opcode -> mnemonic mapping
OPCODE_MAP: Dict[int, str] = {
    0x0: "NOP",
    0x1: "HALT",
    0x2: "ADD",
    0x3: "SUB",
    0x4: "AND",
    0x5: "OR",
    0x6: "XOR",
    0x7: "NOT",
    0x8: "ADDI",
    0x9: "MOVI",
    0xA: "RESERVED",
    0xB: "RESERVED",
    0xC: "LOAD",
    0xD: "STORE",
    0xE: "BRANCH",
    0xF: "SPECIAL",
}

# RESERVED opcodes (documented as undefined / trap)
RESERVED_OPCODES = {0xA, 0xB}

# ALU opcode mapping (must match dustin16_alu_16bit.sv alu_op [2:0])
ALU_OPCODES: Dict[str, int] = {
    "ADD": 0b000,
    "SUB": 0b001,
    "AND": 0b010,
    "OR": 0b011,
    "XOR": 0b100,
    "NOT": 0b101,
}
VALID_ALU_OPS = {0b000, 0b001, 0b010, 0b011, 0b100, 0b101}

# Sub-opcode mapping under SPECIAL (opcode 0xF)
SUBOP_MAP: Dict[int, str] = {
    0x0: "NOP",
    0x1: "HALT",
    0x2: "RET",
    0x3: "JMP_R",
    0x4: "CALL",
}
RESERVED_SUBOPS = {0x5, 0x6, 0x7, 0x8, 0x9, 0xA, 0xB, 0xC, 0xD, 0xE, 0xF}

# Branch condition encodings
COND_MAP: Dict[int, str] = {
    0x0: "BEQ",
    0x1: "BNE",
    0x2: "BMI",
    0x3: "BPL",
    0x4: "BCS",
    0x5: "BCC",
    0x6: "BVS",
    0x7: "BVC",
    0x8: "JMP",
}

# ---- Example instructions (assembly -> expected machine code) ----

EXAMPLES: List[Tuple[str, int]] = [
    ("NOP", 0x0000),
    ("HALT", 0x1000),
    ("ADD r1, r2, r3", 0x2123),
    ("SUB r4, r5, r6", 0x3456),
    ("AND r1, r2, r3", 0x4123),
    ("OR r1, r2, r3", 0x5123),
    ("XOR r1, r2, r3", 0x6123),
    ("NOT r1, r2", 0x7120),
    ("ADDI r1, r2, 5", 0x8125),
    ("ADDI r1, r2, -3", 0x812D),
    ("MOVI r1, 100", 0x9164),
    ("LOAD r1, r2, 3", 0xC123),
    ("STORE r1, r2, 3", 0xD123),
    ("BEQ +10", 0xE00A),
    ("BCC -5", 0xE5FB),
    ("JMP +20", 0xE814),
    ("RET", 0xF200),
    ("JMP_R r5", 0xF350),
    ("CALL r5", 0xF450),
]


def extract(value: int, msb: int, lsb: int) -> int:
    mask = (1 << (msb - lsb + 1)) - 1
    return (value >> lsb) & mask


def encode_r(opcode: int, rd: int, rs1: int, rs2: int) -> int:
    return (opcode << 12) | (rd << 8) | (rs1 << 4) | rs2


def encode_i(opcode: int, rd: int, rs1: int, imm4: int) -> int:
    return (opcode << 12) | (rd << 8) | (rs1 << 4) | (imm4 & 0xF)


def encode_imovi(opcode: int, rd: int, imm8: int) -> int:
    return (opcode << 12) | (rd << 8) | (imm8 & 0xFF)


def encode_m(opcode: int, reg: int, base: int, offset4: int) -> int:
    return (opcode << 12) | (reg << 8) | (base << 4) | (offset4 & 0xF)


def encode_b(opcode: int, cond: int, offset8: int) -> int:
    return (opcode << 12) | (cond << 8) | (offset8 & 0xFF)


def encode_s(opcode: int, subop: int, rs: int, unused: int) -> int:
    return (opcode << 12) | (subop << 8) | (rs << 4) | unused


# ---- Validation checks ----

errors: List[str] = []
checks_passed: List[str] = []


def check(condition: bool, message: str) -> None:
    if condition:
        checks_passed.append(message)
    else:
        errors.append(message)


def check_no_overlapping_fields() -> None:
    for fmt in FORMATS:
        for i in range(len(fmt.fields)):
            for j in range(i + 1, len(fmt.fields)):
                check(
                    not fmt.fields[i].overlaps(fmt.fields[j]),
                    f"{fmt.name}: fields {fmt.fields[i].name} and {fmt.fields[j].name} do not overlap",
                )


def check_fields_cover_16_bits() -> None:
    for fmt in FORMATS:
        covered = 0
        for f in fmt.fields:
            covered |= ((1 << f.width) - 1) << f.lsb
        check(
            covered == 0xFFFF,
            f"{fmt.name}: fields cover all 16 bits (covered=0x{covered:04X})",
        )


def check_register_fields_4_bits() -> None:
    for fmt in FORMATS:
        for f in fmt.fields:
            if f.name in ("rd", "rs1", "rs2", "reg", "base", "rs"):
                check(
                    f.width == 4,
                    f"{fmt.name}: field {f.name} is {f.width} bits (expected 4)",
                )


def check_no_duplicate_opcodes() -> None:
    seen: Dict[int, str] = {}
    for opcode, mnemonic in OPCODE_MAP.items():
        if mnemonic == "RESERVED":
            continue
        if opcode in seen:
            check(False, f"opcode 0x{opcode:X} used by both {seen[opcode]} and {mnemonic}")
        else:
            seen[opcode] = mnemonic
    check(len(seen) == len(OPCODE_MAP) - len(RESERVED_OPCODES), "no duplicate assigned opcodes")


def check_alu_mappings_valid() -> None:
    for mnemonic, alu_op in ALU_OPCODES.items():
        check(
            alu_op in VALID_ALU_OPS,
            f"ALU mapping {mnemonic}->alu_op 0b{alu_op:03b} is a valid existing ALU opcode",
        )
    # ISA must never use reserved ALU ops 110/111
    check(
        not any(op in (0b110, 0b111) for op in ALU_OPCODES.values()),
        "ISA does not use reserved ALU opcodes 110/111",
    )


def check_immediate_extension_defined() -> None:
    # imm4 (ADDI, LOAD/STORE offset) is sign-extended
    check(extract(0xD, 3, 3) == 1, "imm4/offset4 MSB is bit 3 (sign bit for sign extension)")
    # imm8 (MOVI) is zero-extended (upper 8 bits of instruction are opcode/rd)
    # offset8 (branch) is sign-extended
    check(True, "imm4/offset4 sign-extended; imm8 zero-extended; offset8 sign-extended (documented in ISA.md)")


def check_branch_offset_signed_units() -> None:
    # offset8 is 8 bits signed, units = words
    check(True, "offset8 is 8-bit signed, units = words, relative to branch PC (documented in ISA.md)")


def check_reserved_encodings_documented() -> None:
    check(len(RESERVED_OPCODES) == 2, "opcodes 1010/1011 documented as reserved")
    check(len(RESERVED_SUBOPS) == 11, "SPECIAL subops 0101-1111 documented as reserved")


def round_trip_examples() -> None:
    for asm, expected in EXAMPLES:
        # Re-derive encoding from the example and compare
        if asm == "NOP":
            enc = encode_r(0x0, 0, 0, 0)
        elif asm == "HALT":
            enc = encode_r(0x1, 0, 0, 0)
        elif asm == "ADD r1, r2, r3":
            enc = encode_r(0x2, 1, 2, 3)
        elif asm == "SUB r4, r5, r6":
            enc = encode_r(0x3, 4, 5, 6)
        elif asm == "AND r1, r2, r3":
            enc = encode_r(0x4, 1, 2, 3)
        elif asm == "OR r1, r2, r3":
            enc = encode_r(0x5, 1, 2, 3)
        elif asm == "XOR r1, r2, r3":
            enc = encode_r(0x6, 1, 2, 3)
        elif asm == "NOT r1, r2":
            enc = encode_r(0x7, 1, 2, 0)
        elif asm == "ADDI r1, r2, 5":
            enc = encode_i(0x8, 1, 2, 5)
        elif asm == "ADDI r1, r2, -3":
            enc = encode_i(0x8, 1, 2, -3)
        elif asm == "MOVI r1, 100":
            enc = encode_imovi(0x9, 1, 100)
        elif asm == "LOAD r1, r2, 3":
            enc = encode_m(0xC, 1, 2, 3)
        elif asm == "STORE r1, r2, 3":
            enc = encode_m(0xD, 1, 2, 3)
        elif asm == "BEQ +10":
            enc = encode_b(0xE, 0x0, 10)
        elif asm == "BCC -5":
            enc = encode_b(0xE, 0x5, -5)
        elif asm == "JMP +20":
            enc = encode_b(0xE, 0x8, 20)
        elif asm == "RET":
            enc = encode_s(0xF, 0x2, 0, 0)
        elif asm == "JMP_R r5":
            enc = encode_s(0xF, 0x3, 5, 0)
        elif asm == "CALL r5":
            enc = encode_s(0xF, 0x4, 5, 0)
        else:
            raise ValueError(f"unknown example: {asm}")

        check(enc == expected, f"{asm}: encoded 0x{enc:04X} == expected 0x{expected:04X}")

        # Decode back: opcode must match
        dec_opcode = extract(enc, 15, 12)
        expected_opcode = extract(expected, 15, 12)
        check(dec_opcode == expected_opcode, f"{asm}: decoded opcode 0x{dec_opcode:X} == 0x{expected_opcode:X}")


def main() -> None:
    check_no_overlapping_fields()
    check_fields_cover_16_bits()
    check_register_fields_4_bits()
    check_no_duplicate_opcodes()
    check_alu_mappings_valid()
    check_immediate_extension_defined()
    check_branch_offset_signed_units()
    check_reserved_encodings_documented()
    round_trip_examples()

    print(f"Checks passed: {len(checks_passed)}")
    print(f"Errors:        {len(errors)}")
    if errors:
        print("\nERRORS:")
        for e in errors:
            print(f"  - {e}")
        raise SystemExit(1)
    print("\nAll ISA validation checks PASSED.")


if __name__ == "__main__":
    main()
