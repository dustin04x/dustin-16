#!/usr/bin/env python3
"""Unit tests for the independent DUSTIN-16 reference model.

Encodings used here are taken from the examples in docs/ISA.md, so the tests
also check that the model agrees with the specification's documented machine
code.
"""

import os
import tempfile
import unittest

from dustin16_ref import (
    MASK16,
    OP_ADD,
    OP_ADDI,
    OP_AND,
    OP_BRANCH,
    OP_LOAD,
    OP_MOVI,
    OP_NOT,
    OP_SPECIAL,
    OP_STORE,
    OP_SUB,
    ReferenceModel,
    decode,
    load_hex,
    sext,
)


def r_type(op, rd, rs1, rs2):
    return (op << 12) | (rd << 8) | (rs1 << 4) | rs2


def i_type(op, rd, rs1, imm4):
    return (op << 12) | (rd << 8) | (rs1 << 4) | (imm4 & 0xF)


def m_type(op, reg, base, off4):
    return (op << 12) | (reg << 8) | (base << 4) | (off4 & 0xF)


def branch(cond, off8):
    return (OP_BRANCH << 12) | (cond << 8) | (off8 & 0xFF)


def special(sub, rs=0):
    return (OP_SPECIAL << 12) | (sub << 8) | (rs << 4)


class EncodingTests(unittest.TestCase):
    def test_isa_examples_decode(self):
        self.assertEqual(decode(0x2123)["opcode"], 0x2)
        self.assertEqual(decode(0x2123)["rd"], 1)
        self.assertEqual(decode(0x2123)["rs1"], 2)
        self.assertEqual(decode(0x2123)["rs2"], 3)
        self.assertEqual(decode(0x9164)["imm8"], 0x64)
        self.assertEqual(decode(0xC123)["base"], 2)
        self.assertEqual(decode(0xC123)["offset4"], 3)
        self.assertEqual(decode(0xE5FB)["cond"], 5)
        self.assertEqual(decode(0xE5FB)["offset8"], 0xFB)
        self.assertEqual(decode(0xF450)["subop"], 4)
        self.assertEqual(decode(0xF450)["rs1"], 5)

    def test_sext(self):
        self.assertEqual(sext(0xD, 4), 0xFFFD)
        self.assertEqual(sext(0x7, 4), 0x0007)
        self.assertEqual(sext(0xFB, 8), 0xFFFB)
        self.assertEqual(sext(0x7F, 8), 0x007F)


class ArithmeticTests(unittest.TestCase):
    def run_word(self, model, word):
        model.step(word)
        return model

    def test_add_and_flags(self):
        m = ReferenceModel()
        m.regs[2], m.regs[3] = 0x7FFF, 1
        m.step(r_type(OP_ADD, 1, 2, 3))
        self.assertEqual(m.regs[1], 0x8000)
        self.assertEqual((m.zero, m.negative, m.carry, m.overflow), (0, 1, 0, 1))

    def test_add_carry(self):
        m = ReferenceModel()
        m.regs[1], m.regs[2] = 0xFFFF, 1
        m.step(r_type(OP_ADD, 3, 1, 2))
        self.assertEqual(m.regs[3], 0)
        self.assertEqual((m.zero, m.negative, m.carry, m.overflow), (1, 0, 1, 0))

    def test_sub_borrow(self):
        m = ReferenceModel()
        m.regs[1], m.regs[2] = 3, 5
        m.step(r_type(OP_SUB, 3, 1, 2))
        self.assertEqual(m.regs[3], 0xFFFE)
        self.assertEqual((m.zero, m.negative, m.carry, m.overflow), (0, 1, 0, 0))

    def test_sub_no_borrow(self):
        m = ReferenceModel()
        m.regs[1], m.regs[2] = 5, 3
        m.step(r_type(OP_SUB, 3, 1, 2))
        self.assertEqual(m.regs[3], 2)
        self.assertEqual(m.carry, 1)
        self.assertEqual(m.negative, 0)

    def test_logical_ops_clear_carry_overflow(self):
        m = ReferenceModel()
        m.regs[1], m.regs[2] = 0xF0F0, 0x0FF0
        m.step(r_type(OP_AND, 3, 1, 2))
        self.assertEqual(m.regs[3], 0x00F0)
        self.assertEqual((m.carry, m.overflow), (0, 0))
        m.step(r_type(0x5, 4, 1, 2))  # OR
        self.assertEqual(m.regs[4], 0xFFF0)
        m.step(r_type(0x6, 5, 1, 2))  # XOR
        self.assertEqual(m.regs[5], 0xFF00)
        m.step(r_type(OP_NOT, 6, 3, 0))
        self.assertEqual(m.regs[6], 0xFF0F)
        self.assertEqual((m.carry, m.overflow), (0, 0))

    def test_addi_sign_extends(self):
        m = ReferenceModel()
        m.regs[2] = 10
        m.step(i_type(OP_ADDI, 1, 2, 0xD))  # -3
        self.assertEqual(m.regs[1], 7)
        self.assertEqual((m.zero, m.negative, m.carry, m.overflow), (0, 0, 1, 0))

    def test_movi_zero_extends_and_keeps_flags(self):
        m = ReferenceModel()
        m.regs[1] = 0xFFFF
        m.step(r_type(OP_ADD, 0, 1, 1))  # flags now NZCV=1001
        before = m.flags
        m.regs[2] = 0
        m.step((OP_MOVI << 12) | (2 << 8) | 0xFF)
        self.assertEqual(m.regs[2], 0x00FF)
        self.assertEqual(m.flags, before)

    def test_r0_is_writable(self):
        m = ReferenceModel()
        m.step((OP_MOVI << 12) | (0 << 8) | 42)
        self.assertEqual(m.regs[0], 42)


class ControlFlowTests(unittest.TestCase):
    def test_branch_conditions(self):
        # After SUB 5,5 -> Z=1,N=0,C=1,V=0.
        base = [r_type(OP_SUB, 3, 1, 2)]
        cases = {0: True, 1: False, 2: False, 3: True, 4: True, 5: False, 6: False, 7: True, 8: True}
        for cond, expected in cases.items():
            m = ReferenceModel()
            m.regs[1] = m.regs[2] = 5
            m.step(base[0])
            m.pc = 10
            m.step(branch(cond, 4))
            self.assertEqual(m.pc, 14 if expected else 11, f"cond {cond}")

    def test_negative_branch_offset(self):
        m = ReferenceModel()
        m.pc = 20
        m.step(branch(8, 0xFC))  # -4
        self.assertEqual(m.pc, 16)

    def test_call_and_ret(self):
        m = ReferenceModel()
        m.regs[5] = 100
        m.pc = 7
        m.step(special(4, 5))  # CALL r5
        self.assertEqual(m.regs[15], 8)
        self.assertEqual(m.pc, 100)
        m.pc = 50
        m.step(special(2))  # RET
        self.assertEqual(m.pc, 8)

    def test_jmp_r(self):
        m = ReferenceModel()
        m.regs[6] = 0xBEEF
        m.step(special(3, 6))
        self.assertEqual(m.pc, 0xBEEF)

    def test_pc_wraparound(self):
        m = ReferenceModel()
        m.pc = 0xFFFF
        m.step(0x0000)  # NOP
        self.assertEqual(m.pc, 0x0000)
        m.pc = 0xFFFE
        m.step(branch(8, 4))
        self.assertEqual(m.pc, 2)

    def test_halt_does_not_advance_pc(self):
        m = ReferenceModel()
        m.pc = 9
        m.step(0x1000)
        self.assertTrue(m.halted)
        self.assertEqual(m.pc, 9)
        self.assertEqual(m.steps, 0)


class MemoryTests(unittest.TestCase):
    def test_store_load_effective_address(self):
        m = ReferenceModel()
        m.regs[10] = 200
        m.regs[1] = 0xABCD
        m.pc = 0
        m.step(m_type(OP_STORE, 1, 10, 0xD))  # base+(-3)
        m.step(m_type(OP_LOAD, 2, 10, 0xD))
        self.assertEqual(m.regs[2], 0xABCD)
        self.assertIn(197, m.mem)
        self.assertEqual(m.mem[197], 0xABCD)

    def test_uninitialized_memory_reads_zero(self):
        m = ReferenceModel()
        m.regs[3] = 0x1234
        m.step(m_type(OP_LOAD, 1, 3, 0))
        self.assertEqual(m.regs[1], 0)

    def test_address_wraps(self):
        m = ReferenceModel()
        m.regs[3] = 0
        m.regs[1] = 0x1234
        m.step(m_type(OP_STORE, 1, 3, 0xF))  # -1 -> 0xFFFF
        self.assertIn(0xFFFF, m.mem)


class IllegalTests(unittest.TestCase):
    def test_reserved_opcodes(self):
        for word in (0xA000, 0xB123):
            m = ReferenceModel()
            m.pc = 5
            m.step(word)
            self.assertTrue(m.illegal, f"{word:04X}")
            self.assertEqual(m.pc, 5)
            self.assertEqual(m.steps, 0)

    def test_reserved_special_subop(self):
        m = ReferenceModel()
        m.pc = 3
        m.step(special(5, 1))
        self.assertTrue(m.illegal)
        self.assertEqual(m.pc, 3)

    def test_reserved_branch_condition(self):
        m = ReferenceModel()
        m.pc = 3
        m.step(branch(9, 1))
        self.assertTrue(m.illegal)
        self.assertEqual(m.pc, 3)


class LoaderTests(unittest.TestCase):
    def test_addr_sections(self):
        with tempfile.NamedTemporaryFile("w", suffix=".hex", delete=False) as handle:
            handle.write("@0010\n2123\n3456\n@0000\n1000\n")
            path = handle.name
        try:
            image = load_hex(path)
        finally:
            os.unlink(path)
        self.assertEqual(image[0x10], 0x2123)
        self.assertEqual(image[0x11], 0x3456)
        self.assertEqual(image[0x00], 0x1000)


if __name__ == "__main__":
    unittest.main(verbosity=2)
