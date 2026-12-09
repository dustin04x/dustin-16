/**
 * Authoritative DUSTIN-16 ISA v0.1 specification & educational execution model.
 * Mirrors docs/ISA.md and tools/refmodel/dustin16_ref.py.
 */

export type ISACategory =
  | 'arithmetic'
  | 'logical'
  | 'data'
  | 'memory'
  | 'branching'
  | 'subroutines'
  | 'control';

export interface ISAInstructionDef {
  mnemonic: string;
  syntax: string;
  opcode: string;
  format: 'R' | 'I' | "I'" | 'M' | 'B' | 'S' | '—' | 'Pseudo';
  category: ISACategory;
  encoding: string;
  description: string;
  behavior: string;
  flags: string;
  exampleAsm: string;
  exampleHex: string;
  exampleNote: string;
}

export const ISA_INSTRUCTIONS: ISAInstructionDef[] = [
  // Arithmetic
  {
    mnemonic: 'ADD',
    syntax: 'ADD rd, rs1, rs2',
    opcode: '0010 (0x2)',
    format: 'R',
    category: 'arithmetic',
    encoding: '0010 | rd[3:0] | rs1[3:0] | rs2[3:0]',
    description: 'Add two registers (16-bit two’s complement)',
    behavior: 'rd ← rs1 + rs2',
    flags: 'Z N C V',
    exampleAsm: 'ADD R3, R1, R2',
    exampleHex: '0x2312',
    exampleNote: 'rd=3, rs1=1, rs2=2',
  },
  {
    mnemonic: 'SUB',
    syntax: 'SUB rd, rs1, rs2',
    opcode: '0011 (0x3)',
    format: 'R',
    category: 'arithmetic',
    encoding: '0011 | rd[3:0] | rs1[3:0] | rs2[3:0]',
    description: 'Subtract using shared adder (A + ~B + 1)',
    behavior: 'rd ← rs1 - rs2',
    flags: 'Z N C V',
    exampleAsm: 'SUB R4, R5, R6',
    exampleHex: '0x3456',
    exampleNote: 'C=1 means no borrow (rs1 >= rs2)',
  },
  {
    mnemonic: 'ADDI',
    syntax: 'ADDI rd, rs1, imm4',
    opcode: '1000 (0x8)',
    format: 'I',
    category: 'arithmetic',
    encoding: '1000 | rd[3:0] | rs1[3:0] | imm4[3:0]',
    description: 'Add sign-extended 4-bit immediate (−8..+7)',
    behavior: 'rd ← rs1 + sext(imm4)',
    flags: 'Z N C V',
    exampleAsm: 'ADDI R1, R2, -3',
    exampleHex: '0x812D',
    exampleNote: 'imm4=0xD sign-extended = -3',
  },
  // Logical
  {
    mnemonic: 'AND',
    syntax: 'AND rd, rs1, rs2',
    opcode: '0100 (0x4)',
    format: 'R',
    category: 'logical',
    encoding: '0100 | rd[3:0] | rs1[3:0] | rs2[3:0]',
    description: 'Bitwise AND of two registers (C=0, V=0)',
    behavior: 'rd ← rs1 & rs2',
    flags: 'Z N (C=0 V=0)',
    exampleAsm: 'AND R1, R2, R3',
    exampleHex: '0x4123',
    exampleNote: 'Bypasses adder',
  },
  {
    mnemonic: 'OR',
    syntax: 'OR rd, rs1, rs2',
    opcode: '0101 (0x5)',
    format: 'R',
    category: 'logical',
    encoding: '0101 | rd[3:0] | rs1[3:0] | rs2[3:0]',
    description: 'Bitwise OR of two registers (C=0, V=0)',
    behavior: 'rd ← rs1 | rs2',
    flags: 'Z N (C=0 V=0)',
    exampleAsm: 'OR R1, R2, R3',
    exampleHex: '0x5123',
    exampleNote: 'Bypasses adder',
  },
  {
    mnemonic: 'XOR',
    syntax: 'XOR rd, rs1, rs2',
    opcode: '0110 (0x6)',
    format: 'R',
    category: 'logical',
    encoding: '0110 | rd[3:0] | rs1[3:0] | rs2[3:0]',
    description: 'Bitwise XOR of two registers (C=0, V=0)',
    behavior: 'rd ← rs1 ^ rs2',
    flags: 'Z N (C=0 V=0)',
    exampleAsm: 'XOR R1, R2, R3',
    exampleHex: '0x6123',
    exampleNote: 'XOR r, r, r clears register',
  },
  {
    mnemonic: 'NOT',
    syntax: 'NOT rd, rs1',
    opcode: '0111 (0x7)',
    format: 'R',
    category: 'logical',
    encoding: '0111 | rd[3:0] | rs1[3:0] | 0000',
    description: 'Bitwise complement of rs1 (rs2 unused)',
    behavior: 'rd ← ~rs1',
    flags: 'Z N (C=0 V=0)',
    exampleAsm: 'NOT R1, R2',
    exampleHex: '0x7120',
    exampleNote: 'rs2=0 (don’t-care)',
  },
  // Data movement
  {
    mnemonic: 'MOVI',
    syntax: 'MOVI rd, imm8',
    opcode: '1001 (0x9)',
    format: "I'",
    category: 'data',
    encoding: '1001 | rd[3:0] | imm8[7:0]',
    description: 'Load zero-extended 8-bit unsigned immediate (0..255)',
    behavior: 'rd ← zext(imm8)',
    flags: 'Unchanged',
    exampleAsm: 'MOVI R1, 100',
    exampleHex: '0x9164',
    exampleNote: 'imm8=100 (0x64)',
  },
  {
    mnemonic: 'MOV',
    syntax: 'MOV rd, rs',
    opcode: '0101 (alias)',
    format: 'Pseudo',
    category: 'data',
    encoding: '0101 | rd[3:0] | rs[3:0] | rs[3:0]',
    description: 'ISA-defined pseudo-instruction assembled as OR rd, rs, rs',
    behavior: 'rd ← rs | rs',
    flags: 'Z N (C=0 V=0)',
    exampleAsm: 'MOV R1, R2',
    exampleHex: '0x5122',
    exampleNote: 'Assembles to OR R1, R2, R2',
  },
  // Memory
  {
    mnemonic: 'LOAD',
    syntax: 'LOAD rd, base, offset4',
    opcode: '1100 (0xC)',
    format: 'M',
    category: 'memory',
    encoding: '1100 | rd[3:0] | base[3:0] | offset4[3:0]',
    description: 'Word-addressed load from data memory (offset −8..+7)',
    behavior: 'rd ← DMem[base + sext(offset4)]',
    flags: 'Unchanged',
    exampleAsm: 'LOAD R1, R2, 3',
    exampleHex: '0xC123',
    exampleNote: 'EA computed by ALU adder',
  },
  {
    mnemonic: 'STORE',
    syntax: 'STORE rs, base, offset4',
    opcode: '1101 (0xD)',
    format: 'M',
    category: 'memory',
    encoding: '1101 | rs[3:0] | base[3:0] | offset4[3:0]',
    description: 'Word-addressed store to data memory (offset −8..+7)',
    behavior: 'DMem[base + sext(offset4)] ← rs',
    flags: 'Unchanged',
    exampleAsm: 'STORE R1, R2, 3',
    exampleHex: '0xD123',
    exampleNote: 'Writes on rising clock edge',
  },
  // Branching (opcode 1110, cond 0000..1000)
  {
    mnemonic: 'BEQ',
    syntax: 'BEQ offset8 / label',
    opcode: '1110 / 0000',
    format: 'B',
    category: 'branching',
    encoding: '1110 | 0000 | offset8[7:0]',
    description: 'Branch if equal (Z == 1)',
    behavior: 'if (Z == 1) PC ← PC + sext(offset8)',
    flags: 'Read only',
    exampleAsm: 'BEQ +10',
    exampleHex: '0xE00A',
    exampleNote: 'PC-relative word offset (−128..+127)',
  },
  {
    mnemonic: 'BNE',
    syntax: 'BNE offset8 / label',
    opcode: '1110 / 0001',
    format: 'B',
    category: 'branching',
    encoding: '1110 | 0001 | offset8[7:0]',
    description: 'Branch if not equal (Z == 0)',
    behavior: 'if (Z == 0) PC ← PC + sext(offset8)',
    flags: 'Read only',
    exampleAsm: 'BNE -2',
    exampleHex: '0xE1FE',
    exampleNote: 'offset8 = 0xFE (-2 words)',
  },
  {
    mnemonic: 'BMI',
    syntax: 'BMI offset8 / label',
    opcode: '1110 / 0010',
    format: 'B',
    category: 'branching',
    encoding: '1110 | 0010 | offset8[7:0]',
    description: 'Branch if minus / negative (N == 1)',
    behavior: 'if (N == 1) PC ← PC + sext(offset8)',
    flags: 'Read only',
    exampleAsm: 'BMI +4',
    exampleHex: '0xE204',
    exampleNote: 'Signed negative result',
  },
  {
    mnemonic: 'BPL',
    syntax: 'BPL offset8 / label',
    opcode: '1110 / 0011',
    format: 'B',
    category: 'branching',
    encoding: '1110 | 0011 | offset8[7:0]',
    description: 'Branch if plus / non-negative (N == 0)',
    behavior: 'if (N == 0) PC ← PC + sext(offset8)',
    flags: 'Read only',
    exampleAsm: 'BPL +4',
    exampleHex: '0xE304',
    exampleNote: 'Signed non-negative result',
  },
  {
    mnemonic: 'BCS',
    syntax: 'BCS offset8 / label',
    opcode: '1110 / 0100',
    format: 'B',
    category: 'branching',
    encoding: '1110 | 0100 | offset8[7:0]',
    description: 'Branch if carry set (C == 1, unsigned >=)',
    behavior: 'if (C == 1) PC ← PC + sext(offset8)',
    flags: 'Read only',
    exampleAsm: 'BCS +4',
    exampleHex: '0xE404',
    exampleNote: 'No borrow after SUB',
  },
  {
    mnemonic: 'BCC',
    syntax: 'BCC offset8 / label',
    opcode: '1110 / 0101',
    format: 'B',
    category: 'branching',
    encoding: '1110 | 0101 | offset8[7:0]',
    description: 'Branch if carry clear (C == 0, unsigned <)',
    behavior: 'if (C == 0) PC ← PC + sext(offset8)',
    flags: 'Read only',
    exampleAsm: 'BCC -5',
    exampleHex: '0xE5FB',
    exampleNote: 'offset8 = 0xFB (-5)',
  },
  {
    mnemonic: 'BVS',
    syntax: 'BVS offset8 / label',
    opcode: '1110 / 0110',
    format: 'B',
    category: 'branching',
    encoding: '1110 | 0110 | offset8[7:0]',
    description: 'Branch if signed overflow set (V == 1)',
    behavior: 'if (V == 1) PC ← PC + sext(offset8)',
    flags: 'Read only',
    exampleAsm: 'BVS +4',
    exampleHex: '0xE604',
    exampleNote: 'Signed overflow occurred',
  },
  {
    mnemonic: 'BVC',
    syntax: 'BVC offset8 / label',
    opcode: '1110 / 0111',
    format: 'B',
    category: 'branching',
    encoding: '1110 | 0111 | offset8[7:0]',
    description: 'Branch if signed overflow clear (V == 0)',
    behavior: 'if (V == 0) PC ← PC + sext(offset8)',
    flags: 'Read only',
    exampleAsm: 'BVC +4',
    exampleHex: '0xE704',
    exampleNote: 'No signed overflow',
  },
  {
    mnemonic: 'JMP',
    syntax: 'JMP offset8 / label',
    opcode: '1110 / 1000',
    format: 'B',
    category: 'branching',
    encoding: '1110 | 1000 | offset8[7:0]',
    description: 'Unconditional PC-relative jump',
    behavior: 'PC ← PC + sext(offset8)',
    flags: 'Unchanged',
    exampleAsm: 'JMP +20',
    exampleHex: '0xE814',
    exampleNote: 'Always taken',
  },
  // Subroutines (opcode 1111 SPECIAL)
  {
    mnemonic: 'CALL',
    syntax: 'CALL rs',
    opcode: '1111 / 0100',
    format: 'S',
    category: 'subroutines',
    encoding: '1111 | 0100 | rs[3:0] | 0000',
    description: 'Save return address in R15 (LR) and jump to register rs',
    behavior: 'R15 ← PC + 1; PC ← rs',
    flags: 'Unchanged',
    exampleAsm: 'CALL R5',
    exampleHex: '0xF450',
    exampleNote: 'subop=0100, rs=5',
  },
  {
    mnemonic: 'RET',
    syntax: 'RET',
    opcode: '1111 / 0010',
    format: 'S',
    category: 'subroutines',
    encoding: '1111 | 0010 | 0000 | 0000',
    description: 'Return from subroutine via link register R15',
    behavior: 'PC ← R15',
    flags: 'Unchanged',
    exampleAsm: 'RET',
    exampleHex: '0xF200',
    exampleNote: 'subop=0010, rs unused',
  },
  {
    mnemonic: 'JMP_R',
    syntax: 'JMP_R rs',
    opcode: '1111 / 0011',
    format: 'S',
    category: 'subroutines',
    encoding: '1111 | 0011 | rs[3:0] | 0000',
    description: 'Unconditional indirect jump to address in register rs',
    behavior: 'PC ← rs',
    flags: 'Unchanged',
    exampleAsm: 'JMP_R R5',
    exampleHex: '0xF350',
    exampleNote: 'subop=0011, rs=5',
  },
  // Processor control
  {
    mnemonic: 'NOP',
    syntax: 'NOP',
    opcode: '0000 (0x0)',
    format: '—',
    category: 'control',
    encoding: '0000 | 0000 | 0000 | 0000',
    description: 'No operation; advances PC by 1',
    behavior: 'PC ← PC + 1',
    flags: 'Unchanged',
    exampleAsm: 'NOP',
    exampleHex: '0x0000',
    exampleNote: 'Also SPECIAL subop 0000',
  },
  {
    mnemonic: 'HALT',
    syntax: 'HALT',
    opcode: '0001 (0x1)',
    format: '—',
    category: 'control',
    encoding: '0001 | 0000 | 0000 | 0000',
    description: 'Stop execution; raises cpu_halt and holds PC on HALT word',
    behavior: 'halted ← 1; PC unchanged',
    flags: 'Unchanged',
    exampleAsm: 'HALT',
    exampleHex: '0x1000',
    exampleNote: 'Also SPECIAL subop 0001',
  },
];

export const BRANCH_CONDITIONS = [
  { code: '0000', mnemonic: 'BEQ', name: 'Equal', condition: 'Z == 1' },
  { code: '0001', mnemonic: 'BNE', name: 'Not Equal', condition: 'Z == 0' },
  { code: '0010', mnemonic: 'BMI', name: 'Minus / Negative', condition: 'N == 1' },
  { code: '0011', mnemonic: 'BPL', name: 'Plus / Non-Negative', condition: 'N == 0' },
  { code: '0100', mnemonic: 'BCS', name: 'Carry Set (Unsigned >=)', condition: 'C == 1' },
  { code: '0101', mnemonic: 'BCC', name: 'Carry Clear (Unsigned <)', condition: 'C == 0' },
  { code: '0110', mnemonic: 'BVS', name: 'Overflow Set', condition: 'V == 1' },
  { code: '0111', mnemonic: 'BVC', name: 'Overflow Clear', condition: 'V == 0' },
  { code: '1000', mnemonic: 'JMP', name: 'Always (Unconditional)', condition: '1' },
];

export interface CPUState {
  pc: number;
  registers: number[];
  flags: { Z: number; N: number; C: number; V: number };
  halted: boolean;
  illegal: boolean;
  memory: Map<number, number>;
  cycle: number;
  lastReadRegs: number[];
  lastWriteReg: number | null;
  lastAluOp: string | null;
  lastSummary: string;
}

export function createInitialCPUState(): CPUState {
  return {
    pc: 0,
    registers: new Array(16).fill(0),
    flags: { Z: 0, N: 0, C: 0, V: 0 },
    halted: false,
    illegal: false,
    memory: new Map(),
    cycle: 0,
    lastReadRegs: [],
    lastWriteReg: null,
    lastAluOp: null,
    lastSummary: 'Reset: PC=0x0000, R0–R15=0, ZNCV=0000',
  };
}

export function signExtend4(val: number): number {
  const v = val & 0xF;
  return v & 0x8 ? v | 0xFFF0 : v;
}

export function signExtend8(val: number): number {
  const v = val & 0xFF;
  return v & 0x80 ? v | 0xFF00 : v;
}

export function aluAdd(a: number, b: number, carryIn: number): { result: number; carry: number; overflow: number } {
  const A = a & 0xFFFF;
  const B = b & 0xFFFF;
  const sum = A + B + (carryIn & 1);
  const result = sum & 0xFFFF;
  const carry = sum > 0xFFFF ? 1 : 0;
  const overflow = ((~(A ^ B) & 0x8000) !== 0 && ((result ^ A) & 0x8000) !== 0) ? 1 : 0;
  return { result, carry, overflow };
}

export function aluSub(a: number, b: number): { result: number; carry: number; overflow: number } {
  return aluAdd(a, (~b) & 0xFFFF, 1);
}

export function executeInstruction(state: CPUState, instr: number): CPUState {
  if (state.halted || state.illegal) return state;

  const newState: CPUState = {
    ...state,
    registers: [...state.registers],
    flags: { ...state.flags },
    memory: new Map(state.memory),
    lastReadRegs: [],
    lastWriteReg: null,
    lastAluOp: null,
  };

  const word = instr & 0xFFFF;
  const opcode = (word >> 12) & 0xF;
  const rd = (word >> 8) & 0xF;
  const rs1 = (word >> 4) & 0xF;
  const rs2 = word & 0xF;
  const imm4 = word & 0xF;
  const imm8 = word & 0xFF;
  const base = (word >> 4) & 0xF;
  const offset4 = word & 0xF;
  const cond = (word >> 8) & 0xF;
  const offset8 = word & 0xFF;
  const subop = (word >> 8) & 0xF;

  let nextPc = (state.pc + 1) & 0xFFFF;
  let writeReg = false;
  let writeAddr = 0;
  let writeData = 0;
  let newFlags = { ...state.flags };

  switch (opcode) {
    case 0x0: // NOP
      newState.cycle++;
      newState.lastSummary = `NOP: PC 0x${state.pc.toString(16).padStart(4, '0')} → 0x${nextPc.toString(16).padStart(4, '0')}`;
      break;

    case 0x1: // HALT (not clocked in RTL; PC stays on HALT word)
      newState.halted = true;
      nextPc = state.pc;
      newState.lastSummary = `HALT at PC 0x${state.pc.toString(16).padStart(4, '0')} (fetch stopped)`;
      break;

    case 0x2: { // ADD
      newState.cycle++;
      const res = aluAdd(newState.registers[rs1], newState.registers[rs2], 0);
      writeReg = true;
      writeAddr = rd;
      writeData = res.result;
      newFlags = {
        Z: writeData === 0 ? 1 : 0,
        N: (writeData >> 15) & 1,
        C: res.carry,
        V: res.overflow,
      };
      newState.lastReadRegs = [rs1, rs2];
      newState.lastAluOp = `ADD (${newState.registers[rs1]} + ${newState.registers[rs2]} = ${writeData})`;
      newState.lastSummary = `ADD R${rd}, R${rs1}, R${rs2} → R${rd} = ${writeData} (0x${writeData.toString(16).padStart(4, '0')})`;
      break;
    }

    case 0x3: { // SUB
      newState.cycle++;
      const res = aluSub(newState.registers[rs1], newState.registers[rs2]);
      writeReg = true;
      writeAddr = rd;
      writeData = res.result;
      newFlags = {
        Z: writeData === 0 ? 1 : 0,
        N: (writeData >> 15) & 1,
        C: res.carry,
        V: res.overflow,
      };
      newState.lastReadRegs = [rs1, rs2];
      newState.lastAluOp = `SUB (${newState.registers[rs1]} - ${newState.registers[rs2]} = ${writeData})`;
      newState.lastSummary = `SUB R${rd}, R${rs1}, R${rs2} → R${rd} = ${writeData}`;
      break;
    }

    case 0x4: // AND
      newState.cycle++;
      writeReg = true;
      writeAddr = rd;
      writeData = newState.registers[rs1] & newState.registers[rs2];
      newFlags = {
        Z: writeData === 0 ? 1 : 0,
        N: (writeData >> 15) & 1,
        C: 0,
        V: 0,
      };
      newState.lastReadRegs = [rs1, rs2];
      newState.lastAluOp = 'AND';
      newState.lastSummary = `AND R${rd}, R${rs1}, R${rs2} → R${rd} = 0x${writeData.toString(16).padStart(4, '0')}`;
      break;

    case 0x5: // OR (and MOV alias)
      newState.cycle++;
      writeReg = true;
      writeAddr = rd;
      writeData = newState.registers[rs1] | newState.registers[rs2];
      newFlags = {
        Z: writeData === 0 ? 1 : 0,
        N: (writeData >> 15) & 1,
        C: 0,
        V: 0,
      };
      newState.lastReadRegs = [rs1, rs2];
      newState.lastAluOp = 'OR';
      newState.lastSummary = `OR R${rd}, R${rs1}, R${rs2} → R${rd} = 0x${writeData.toString(16).padStart(4, '0')}`;
      break;

    case 0x6: // XOR
      newState.cycle++;
      writeReg = true;
      writeAddr = rd;
      writeData = newState.registers[rs1] ^ newState.registers[rs2];
      newFlags = {
        Z: writeData === 0 ? 1 : 0,
        N: (writeData >> 15) & 1,
        C: 0,
        V: 0,
      };
      newState.lastReadRegs = [rs1, rs2];
      newState.lastAluOp = 'XOR';
      newState.lastSummary = `XOR R${rd}, R${rs1}, R${rs2} → R${rd} = 0x${writeData.toString(16).padStart(4, '0')}`;
      break;

    case 0x7: // NOT
      newState.cycle++;
      writeReg = true;
      writeAddr = rd;
      writeData = (~newState.registers[rs1]) & 0xFFFF;
      newFlags = {
        Z: writeData === 0 ? 1 : 0,
        N: (writeData >> 15) & 1,
        C: 0,
        V: 0,
      };
      newState.lastReadRegs = [rs1];
      newState.lastAluOp = 'NOT';
      newState.lastSummary = `NOT R${rd}, R${rs1} → R${rd} = 0x${writeData.toString(16).padStart(4, '0')}`;
      break;

    case 0x8: { // ADDI
      newState.cycle++;
      const imm4se = signExtend4(imm4);
      const res = aluAdd(newState.registers[rs1], imm4se, 0);
      writeReg = true;
      writeAddr = rd;
      writeData = res.result;
      newFlags = {
        Z: writeData === 0 ? 1 : 0,
        N: (writeData >> 15) & 1,
        C: res.carry,
        V: res.overflow,
      };
      const signedImm = imm4 & 0x8 ? (imm4 & 0xF) - 16 : imm4;
      newState.lastReadRegs = [rs1];
      newState.lastAluOp = `ADDI (${newState.registers[rs1]} + ${signedImm} = ${writeData})`;
      newState.lastSummary = `ADDI R${rd}, R${rs1}, ${signedImm} → R${rd} = ${writeData}`;
      break;
    }

    case 0x9: // MOVI
      newState.cycle++;
      writeReg = true;
      writeAddr = rd;
      writeData = imm8;
      newState.lastSummary = `MOVI R${rd}, ${imm8} → R${rd} = ${imm8} (0x${imm8.toString(16).padStart(4, '0')})`;
      break;

    case 0xC: { // LOAD
      newState.cycle++;
      const offSe = signExtend4(offset4);
      const addr = (newState.registers[base] + offSe) & 0xFFFF;
      writeReg = true;
      writeAddr = rd;
      writeData = newState.memory.get(addr) ?? 0;
      newState.lastReadRegs = [base];
      newState.lastAluOp = `EA = R${base} + sext(${offset4}) = 0x${addr.toString(16).padStart(4, '0')}`;
      newState.lastSummary = `LOAD R${rd} ← DMem[0x${addr.toString(16).padStart(4, '0')}] = ${writeData}`;
      break;
    }

    case 0xD: { // STORE
      newState.cycle++;
      const offSe = signExtend4(offset4);
      const addr = (newState.registers[base] + offSe) & 0xFFFF;
      const val = newState.registers[rd];
      newState.memory.set(addr, val);
      newState.lastReadRegs = [rd, base];
      newState.lastAluOp = `EA = R${base} + sext(${offset4}) = 0x${addr.toString(16).padStart(4, '0')}`;
      newState.lastSummary = `STORE DMem[0x${addr.toString(16).padStart(4, '0')}] ← R${rd} (${val})`;
      break;
    }

    case 0xE: { // BRANCH
      newState.cycle++;
      const off8se = signExtend8(offset8);
      let taken: boolean | null = false;
      switch (cond) {
        case 0x0: taken = state.flags.Z === 1; break;
        case 0x1: taken = state.flags.Z === 0; break;
        case 0x2: taken = state.flags.N === 1; break;
        case 0x3: taken = state.flags.N === 0; break;
        case 0x4: taken = state.flags.C === 1; break;
        case 0x5: taken = state.flags.C === 0; break;
        case 0x6: taken = state.flags.V === 1; break;
        case 0x7: taken = state.flags.V === 0; break;
        case 0x8: taken = true; break;
        default: taken = null;
      }
      if (taken === null) {
        newState.illegal = true;
        nextPc = state.pc;
        newState.lastSummary = `Illegal branch condition 0x${cond.toString(16)} at PC 0x${state.pc.toString(16).padStart(4, '0')}`;
      } else if (taken) {
        nextPc = (state.pc + off8se) & 0xFFFF;
        newState.lastSummary = `Branch TAKEN → PC = 0x${nextPc.toString(16).padStart(4, '0')}`;
      } else {
        newState.lastSummary = `Branch NOT taken → PC = 0x${nextPc.toString(16).padStart(4, '0')}`;
      }
      break;
    }

    case 0xF: // SPECIAL
      switch (subop) {
        case 0x0: // NOP
          newState.cycle++;
          newState.lastSummary = `SPECIAL NOP → PC = 0x${nextPc.toString(16).padStart(4, '0')}`;
          break;
        case 0x1: // HALT
          newState.halted = true;
          nextPc = state.pc;
          newState.lastSummary = `SPECIAL HALT at PC 0x${state.pc.toString(16).padStart(4, '0')}`;
          break;
        case 0x2: // RET
          newState.cycle++;
          nextPc = newState.registers[15];
          newState.lastReadRegs = [15];
          newState.lastSummary = `RET → PC = R15 (0x${nextPc.toString(16).padStart(4, '0')})`;
          break;
        case 0x3: // JMP_R
          newState.cycle++;
          nextPc = newState.registers[rs1];
          newState.lastReadRegs = [rs1];
          newState.lastSummary = `JMP_R R${rs1} → PC = 0x${nextPc.toString(16).padStart(4, '0')}`;
          break;
        case 0x4: // CALL
          newState.cycle++;
          writeReg = true;
          writeAddr = 15;
          writeData = (state.pc + 1) & 0xFFFF;
          nextPc = newState.registers[rs1];
          newState.lastReadRegs = [rs1];
          newState.lastSummary = `CALL R${rs1} → R15 = 0x${writeData.toString(16).padStart(4, '0')}, PC = 0x${nextPc.toString(16).padStart(4, '0')}`;
          break;
        default:
          newState.illegal = true;
          nextPc = state.pc;
          newState.lastSummary = `Illegal SPECIAL subop 0x${subop.toString(16)}`;
      }
      break;

    default:
      newState.illegal = true;
      nextPc = state.pc;
      newState.lastSummary = `Illegal opcode 0x${opcode.toString(16)} at PC 0x${state.pc.toString(16).padStart(4, '0')}`;
  }

  if (writeReg) {
    newState.registers[writeAddr] = writeData & 0xFFFF;
    newState.lastWriteReg = writeAddr;
  }

  newState.pc = nextPc;
  newState.flags = newFlags;

  return newState;
}
