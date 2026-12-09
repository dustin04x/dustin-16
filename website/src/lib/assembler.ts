/**
 * Two-pass DUSTIN-16 Assembler in TypeScript.
 * Mirrors tools/dustin16-as/ and docs/assembler.md for interactive browser demos.
 */

export interface AssembledInstruction {
  addr: number;
  word: number;
  hex: string;
  bin: string;
  asm: string;
  line: number;
  pass2Note: string;
}

export interface AssemblerError {
  line: number;
  message: string;
}

export interface AssemblyResult {
  instructions: AssembledInstruction[];
  labels: Record<string, number>;
  errors: AssemblerError[];
}

const REG_ALIASES: Record<string, number> = {
  SP: 14,
  LR: 15,
  RA: 15,
};

function parseRegister(token: string): number | null {
  const clean = token.trim().toUpperCase();
  if (clean in REG_ALIASES) return REG_ALIASES[clean];
  const match = /^R(\d+)$/.exec(clean);
  if (!match) return null;
  const num = parseInt(match[1], 10);
  if (num < 0 || num > 15) return null;
  return num;
}

function parseImmediate(token: string): number | null {
  const t = token.trim();
  if (!t) return null;
  const neg = t.startsWith('-');
  const absStr = neg || t.startsWith('+') ? t.slice(1) : t;
  let val: number;
  if (/^0x[0-9a-fA-F]+$/i.test(absStr)) {
    val = parseInt(absStr.slice(2), 16);
  } else if (/^0b[01]+$/i.test(absStr)) {
    val = parseInt(absStr.slice(2), 2);
  } else if (/^\d+$/.test(absStr)) {
    val = parseInt(absStr, 10);
  } else {
    return null;
  }
  return neg ? -val : val;
}

function stripComment(line: string): string {
  const idxSemi = line.indexOf(';');
  const idxSlash = line.indexOf('//');
  let cut = line.length;
  if (idxSemi !== -1) cut = Math.min(cut, idxSemi);
  if (idxSlash !== -1) cut = Math.min(cut, idxSlash);
  return line.slice(0, cut).trim();
}

const R_TYPE_OPCODES: Record<string, number> = {
  ADD: 0x2,
  SUB: 0x3,
  AND: 0x4,
  OR: 0x5,
  XOR: 0x6,
};

const BRANCH_CONDS: Record<string, number> = {
  BEQ: 0x0,
  BNE: 0x1,
  BMI: 0x2,
  BPL: 0x3,
  BCS: 0x4,
  BCC: 0x5,
  BVS: 0x6,
  BVC: 0x7,
  JMP: 0x8,
};

interface ParsedLine {
  lineNum: number;
  addr: number;
  mnemonic: string;
  operands: string[];
  rawText: string;
}

export function assembleProgram(source: string, origin = 0): AssemblyResult {
  const lines = source.split(/\r?\n/);
  const labels: Record<string, number> = {};
  const parsed: ParsedLine[] = [];
  const errors: AssemblerError[] = [];

  // Pass 1: record labels and instruction word addresses
  let pc = origin & 0xFFFF;
  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    let text = stripComment(lines[i]);
    if (!text) continue;

    // Handle optional leading label(s)
    while (text.includes(':')) {
      const colonIdx = text.indexOf(':');
      const labelCandidate = text.slice(0, colonIdx).trim();
      if (!/^[A-Za-z_.][A-Za-z0-9_.]*$/.test(labelCandidate)) {
        errors.push({ line: lineNum, message: `invalid label \`${labelCandidate}\`` });
        text = '';
        break;
      }
      if (labelCandidate in labels) {
        errors.push({ line: lineNum, message: `duplicate label \`${labelCandidate}\`` });
      } else {
        labels[labelCandidate] = pc;
      }
      text = text.slice(colonIdx + 1).trim();
      if (!text) break;
    }

    if (!text) continue;

    const parts = text.split(/[\s,]+/).filter(Boolean);
    const mnemonic = parts[0].toUpperCase();
    const operands = parts.slice(1);

    parsed.push({ lineNum, addr: pc, mnemonic, operands, rawText: text });
    pc = (pc + 1) & 0xFFFF;
  }

  // Pass 2: encode each instruction
  const instructions: AssembledInstruction[] = [];
  for (const item of parsed) {
    const { lineNum, addr, mnemonic, operands, rawText } = item;
    let word: number | null = null;
    let pass2Note = '';

    const expectOps = (n: number): boolean => {
      if (operands.length !== n) {
        errors.push({ line: lineNum, message: `${mnemonic} expects ${n} operand(s), got ${operands.length}` });
        return false;
      }
      return true;
    };

    if (mnemonic === 'NOP') {
      if (expectOps(0)) {
        word = 0x0000;
        pass2Note = 'opcode=0x0';
      }
    } else if (mnemonic === 'HALT') {
      if (expectOps(0)) {
        word = 0x1000;
        pass2Note = 'opcode=0x1';
      }
    } else if (mnemonic === 'RET') {
      if (expectOps(0)) {
        word = 0xF200;
        pass2Note = 'SPECIAL subop=0x2 (RET)';
      }
    } else if (mnemonic in R_TYPE_OPCODES) {
      if (expectOps(3)) {
        const rd = parseRegister(operands[0]);
        const rs1 = parseRegister(operands[1]);
        const rs2 = parseRegister(operands[2]);
        if (rd === null || rs1 === null || rs2 === null) {
          errors.push({ line: lineNum, message: `invalid register in ${mnemonic}` });
        } else {
          const opc = R_TYPE_OPCODES[mnemonic];
          word = (opc << 12) | (rd << 8) | (rs1 << 4) | rs2;
          pass2Note = `opc=0x${opc.toString(16)} rd=${rd} rs1=${rs1} rs2=${rs2}`;
        }
      }
    } else if (mnemonic === 'NOT') {
      if (expectOps(2)) {
        const rd = parseRegister(operands[0]);
        const rs1 = parseRegister(operands[1]);
        if (rd === null || rs1 === null) {
          errors.push({ line: lineNum, message: `invalid register in NOT` });
        } else {
          word = (0x7 << 12) | (rd << 8) | (rs1 << 4);
          pass2Note = `opc=0x7 rd=${rd} rs1=${rs1}`;
        }
      }
    } else if (mnemonic === 'MOV') {
      if (expectOps(2)) {
        const rd = parseRegister(operands[0]);
        const rs = parseRegister(operands[1]);
        if (rd === null || rs === null) {
          errors.push({ line: lineNum, message: `invalid register in MOV` });
        } else {
          word = (0x5 << 12) | (rd << 8) | (rs << 4) | rs;
          pass2Note = `alias → OR R${rd}, R${rs}, R${rs}`;
        }
      }
    } else if (mnemonic === 'ADDI') {
      if (expectOps(3)) {
        const rd = parseRegister(operands[0]);
        const rs1 = parseRegister(operands[1]);
        const imm = parseImmediate(operands[2]);
        if (rd === null || rs1 === null) {
          errors.push({ line: lineNum, message: `invalid register in ADDI` });
        } else if (imm === null || imm < -8 || imm > 7) {
          errors.push({ line: lineNum, message: `4-bit signed immediate out of range: ${operands[2]} (allowed -8..=7)` });
        } else {
          word = (0x8 << 12) | (rd << 8) | (rs1 << 4) | (imm & 0xF);
          pass2Note = `opc=0x8 rd=${rd} rs1=${rs1} imm4=${imm}`;
        }
      }
    } else if (mnemonic === 'MOVI') {
      if (expectOps(2)) {
        const rd = parseRegister(operands[0]);
        const imm = parseImmediate(operands[1]);
        if (rd === null) {
          errors.push({ line: lineNum, message: `invalid register \`${operands[0]}\`` });
        } else if (imm === null || imm < 0 || imm > 255) {
          errors.push({ line: lineNum, message: `8-bit unsigned immediate out of range: ${operands[1]} (allowed 0..=255)` });
        } else {
          word = (0x9 << 12) | (rd << 8) | (imm & 0xFF);
          pass2Note = `opc=0x9 rd=${rd} imm8=${imm}`;
        }
      }
    } else if (mnemonic === 'LOAD' || mnemonic === 'STORE') {
      if (expectOps(3)) {
        const r = parseRegister(operands[0]);
        const base = parseRegister(operands[1]);
        const off = parseImmediate(operands[2]);
        const opc = mnemonic === 'LOAD' ? 0xC : 0xD;
        if (r === null || base === null) {
          errors.push({ line: lineNum, message: `invalid register in ${mnemonic}` });
        } else if (off === null || off < -8 || off > 7) {
          errors.push({ line: lineNum, message: `4-bit signed offset out of range: ${operands[2]} (allowed -8..=7)` });
        } else {
          word = (opc << 12) | (r << 8) | (base << 4) | (off & 0xF);
          pass2Note = `opc=0x${opc.toString(16)} r=${r} base=${base} off=${off}`;
        }
      }
    } else if (mnemonic in BRANCH_CONDS) {
      if (expectOps(1)) {
        const cond = BRANCH_CONDS[mnemonic];
        const target = operands[0];
        let disp = parseImmediate(target);
        if (disp === null) {
          if (target in labels) {
            disp = labels[target] - addr;
            pass2Note = `${target} (0x${labels[target].toString(16).padStart(4, '0')}) − PC (0x${addr.toString(16).padStart(4, '0')}) = ${disp}`;
          } else {
            errors.push({ line: lineNum, message: `undefined label \`${target}\`` });
          }
        } else {
          pass2Note = `cond=0x${cond.toString(16)} disp=${disp}`;
        }
        if (disp !== null) {
          if (disp < -128 || disp > 127) {
            errors.push({
              line: lineNum,
              message: `branch displacement ${disp} from PC 0x${addr.toString(16).padStart(4, '0')} out of range (-128..=127 words)`,
            });
          } else {
            word = (0xE << 12) | (cond << 8) | (disp & 0xFF);
          }
        }
      }
    } else if (mnemonic === 'JMP_R' || mnemonic === 'CALL') {
      if (expectOps(1)) {
        const rs = parseRegister(operands[0]);
        if (rs === null) {
          errors.push({ line: lineNum, message: `invalid register \`${operands[0]}\` (CALL/JMP_R require a register)` });
        } else {
          const subop = mnemonic === 'JMP_R' ? 0x3 : 0x4;
          word = (0xF << 12) | (subop << 8) | (rs << 4);
          pass2Note = `SPECIAL subop=0x${subop} rs=${rs}`;
        }
      }
    } else {
      errors.push({ line: lineNum, message: `unknown instruction \`${mnemonic}\`` });
    }

    const finalWord = word ?? 0x0000;
    instructions.push({
      addr,
      word: finalWord,
      hex: `0x${finalWord.toString(16).toUpperCase().padStart(4, '0')}`,
      bin: finalWord.toString(2).padStart(16, '0').replace(/(.{4})/g, '$1 ').trim(),
      asm: rawText,
      line: lineNum,
      pass2Note,
    });
  }

  return { instructions, labels, errors };
}
