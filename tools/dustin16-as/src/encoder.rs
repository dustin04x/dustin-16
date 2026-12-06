//! Two-pass encoder for DUSTIN-16 assembly.
//!
//! Pass 1 records label addresses. Pass 2 encodes each instruction, resolving
//! branch labels to PC-relative word displacements. All encodings are fixed by
//! `docs/ISA.md`; no unsupported pseudo-instructions become real opcodes.

use crate::error::{AsmResult, AssemblerError};
use crate::parser::{BranchTarget, ParsedInst, ParsedLine};
use std::collections::HashMap;

/// Primary opcode values (instruction bits [15:12]).
pub const OP_NOP: u16 = 0x0;
pub const OP_HALT: u16 = 0x1;
pub const OP_ADD: u16 = 0x2;
pub const OP_SUB: u16 = 0x3;
pub const OP_AND: u16 = 0x4;
pub const OP_OR: u16 = 0x5;
pub const OP_XOR: u16 = 0x6;
pub const OP_NOT: u16 = 0x7;
pub const OP_ADDI: u16 = 0x8;
pub const OP_MOVI: u16 = 0x9;
pub const OP_LOAD: u16 = 0xC;
pub const OP_STORE: u16 = 0xD;
pub const OP_BRANCH: u16 = 0xE;
pub const OP_SPECIAL: u16 = 0xF;

/// SPECIAL sub-opcode values (instruction bits [11:8]).
pub const SUB_NOP: u16 = 0x0;
pub const SUB_HALT: u16 = 0x1;
pub const SUB_RET: u16 = 0x2;
pub const SUB_JMP_R: u16 = 0x3;
pub const SUB_CALL: u16 = 0x4;

/// The assembled program: one 16-bit word per instruction, starting at the
/// program origin (address 0 by default).
pub type Program = Vec<u16>;

/// Label table produced by the first pass.
pub struct Encoder {
    labels: HashMap<String, u16>,
}

impl Default for Encoder {
    fn default() -> Self {
        Self::new()
    }
}

impl Encoder {
    pub fn new() -> Self {
        Self {
            labels: HashMap::new(),
        }
    }

    pub fn labels(&self) -> &HashMap<String, u16> {
        &self.labels
    }

    /// Record labels and instruction addresses. Labels are placed at the
    /// address of the next instruction, including a label written on the same
    /// line as that instruction.
    fn first_pass(&mut self, lines: &[ParsedLine]) -> AsmResult<Vec<(usize, u16, ParsedInst)>> {
        if lines.len() > 65536 {
            return Err(AssemblerError::new(
                lines.len(),
                "program exceeds the 65,536-word architectural address space",
            ));
        }

        let mut pc: u16 = 0;
        let mut instructions = Vec::new();
        for (index, line) in lines.iter().enumerate() {
            if let Some(name) = &line.label {
                if self.labels.insert(name.clone(), pc).is_some() {
                    return Err(AssemblerError::new(
                        index + 1,
                        format!("duplicate label `{name}`"),
                    ));
                }
            }
            if let Some(inst) = &line.inst {
                instructions.push((index + 1, pc, inst.clone()));
                pc = pc.checked_add(1).ok_or_else(|| {
                    AssemblerError::new(
                        index + 1,
                        "program exceeds the 65,536-word architectural address space",
                    )
                })?;
            }
        }
        Ok(instructions)
    }

    /// Encode one instruction that starts at address `pc`.
    fn encode_inst(&self, inst: &ParsedInst, pc: u16, line: usize) -> AsmResult<u16> {
        fn r_type(op: u16, rd: u8, rs1: u8, rs2: u8) -> u16 {
            (op << 12) | ((rd as u16) << 8) | ((rs1 as u16) << 4) | rs2 as u16
        }

        match inst {
            ParsedInst::Nop => Ok(OP_NOP << 12),
            ParsedInst::Halt => Ok(OP_HALT << 12),
            ParsedInst::Add { rd, rs1, rs2 } => Ok(r_type(OP_ADD, *rd, *rs1, *rs2)),
            ParsedInst::Sub { rd, rs1, rs2 } => Ok(r_type(OP_SUB, *rd, *rs1, *rs2)),
            ParsedInst::And { rd, rs1, rs2 } => Ok(r_type(OP_AND, *rd, *rs1, *rs2)),
            ParsedInst::Or { rd, rs1, rs2 } => Ok(r_type(OP_OR, *rd, *rs1, *rs2)),
            ParsedInst::Xor { rd, rs1, rs2 } => Ok(r_type(OP_XOR, *rd, *rs1, *rs2)),
            ParsedInst::Not { rd, rs1 } => {
                // NOT ignores the rs2 field; encode it as zero (ISA example).
                Ok((OP_NOT << 12) | ((*rd as u16) << 8) | ((*rs1 as u16) << 4))
            }
            ParsedInst::Addi { rd, rs1, imm4 } => Ok((OP_ADDI << 12)
                | ((*rd as u16) << 8)
                | ((*rs1 as u16) << 4)
                | ((*imm4 as u16) & 0xF)),
            ParsedInst::Movi { rd, imm8 } => {
                Ok((OP_MOVI << 12) | ((*rd as u16) << 8) | (*imm8 as u16))
            }
            ParsedInst::Load { rd, base, offset4 } => Ok((OP_LOAD << 12)
                | ((*rd as u16) << 8)
                | ((*base as u16) << 4)
                | ((*offset4 as u16) & 0xF)),
            ParsedInst::Store { rs, base, offset4 } => Ok((OP_STORE << 12)
                | ((*rs as u16) << 8)
                | ((*base as u16) << 4)
                | ((*offset4 as u16) & 0xF)),
            ParsedInst::Branch { cond, target } => {
                let offset = match target {
                    BranchTarget::Offset(offset) => *offset as i32,
                    BranchTarget::Label(name) => {
                        let target = self.labels.get(name).ok_or_else(|| {
                            AssemblerError::new(line, format!("undefined label `{name}`"))
                        })?;
                        i32::from(*target) - i32::from(pc)
                    }
                };
                if !(-128..=127).contains(&offset) {
                    return Err(AssemblerError::new(
                        line,
                        format!(
                            "branch displacement {offset} from PC {pc:#06X} is out of range \
                             (-128..=127 words)"
                        ),
                    ));
                }
                Ok((OP_BRANCH << 12)
                    | ((*cond as u16) << 8)
                    | ((offset as i16 as u16) & 0xFF))
            }
            ParsedInst::Ret => Ok((OP_SPECIAL << 12) | (SUB_RET << 8)),
            ParsedInst::JmpR { rs } => {
                Ok((OP_SPECIAL << 12) | (SUB_JMP_R << 8) | ((*rs as u16) << 4))
            }
            ParsedInst::Call { rs } => {
                Ok((OP_SPECIAL << 12) | (SUB_CALL << 8) | ((*rs as u16) << 4))
            }
        }
    }

    /// Encode a full program. Consumes and replaces any previous label table.
    pub fn encode_program(&mut self, lines: &[ParsedLine]) -> AsmResult<Program> {
        self.labels.clear();
        let instructions = self.first_pass(lines)?;
        let mut program = Program::with_capacity(instructions.len());
        for (line, pc, inst) in instructions {
            program.push(self.encode_inst(&inst, pc, line)?);
        }
        Ok(program)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::parser::parse_line;

    fn encode(source: &str) -> AsmResult<Program> {
        let lines: AsmResult<Vec<ParsedLine>> = source
            .lines()
            .enumerate()
            .map(|(i, line)| parse_line(line, i + 1))
            .collect();
        Encoder::new().encode_program(&lines?)
    }

    fn one(source: &str) -> u16 {
        let program = encode(source).unwrap();
        assert_eq!(program.len(), 1);
        program[0]
    }

    #[test]
    fn matches_isa_documented_encodings() {
        // Examples from docs/ISA.md section 8.
        let cases = [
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
            ("BEQ 10", 0xE00A),
            ("BCC -5", 0xE5FB),
            ("JMP 20", 0xE814),
            ("RET", 0xF200),
            ("JMP_R r5", 0xF350),
            ("CALL r5", 0xF450),
        ];
        for (source, expected) in cases {
            assert_eq!(one(source), expected, "encoding {source}");
        }
    }

    #[test]
    fn aliases_and_case_are_accepted() {
        assert_eq!(one("movi SP, 1"), 0x9E01);
        assert_eq!(one("Add r1, sp, ra"), 0x21EF);
        assert_eq!(one("CALL lr"), 0xF4F0);
    }

    #[test]
    fn mov_pseudo_instruction_is_or() {
        let program = encode("MOV r1, r2").unwrap();
        assert_eq!(program, vec![0x5122]);
        assert_eq!(program[0] >> 12, OP_OR);
    }

    #[test]
    fn forward_label_branch_offset() {
        let program = encode(
            "start: MOVI r1, 1\n\
             BEQ done\n\
             MOVI r1, 2\n\
             done: HALT\n",
        )
        .unwrap();
        assert_eq!(program.len(), 4);
        assert_eq!(program[0], 0x9101);
        assert_eq!(program[1], 0xE002); // target 3 from PC 1
        assert_eq!(program[2], 0x9102);
        assert_eq!(program[3], 0x1000);
    }

    #[test]
    fn backward_label_branch_offset_is_negative() {
        let program = encode("loop: NOP\nJMP loop\n").unwrap();
        assert_eq!(program, vec![0x0000, 0xE8FF]);
    }

    #[test]
    fn label_on_instruction_line_gets_that_address() {
        let program = encode("MOVI r1, 1\ntarget: HALT\nBEQ target\n").unwrap();
        // target is address 1, branch at 2 -> offset -1.
        assert_eq!(program[2], 0xE0FF);
    }

    #[test]
    fn branch_label_undefined_is_line_numbered() {
        let err = encode("NOP\nBEQ missing\n").unwrap_err();
        assert_eq!(err.line, 2);
        assert!(err.message.contains("undefined label"));
    }

    #[test]
    fn branch_label_out_of_range_is_reported() {
        let mut source = String::from("BEQ far\n");
        for _ in 0..200 {
            source.push_str("NOP\n");
        }
        source.push_str("far: HALT\n");
        let err = encode(&source).unwrap_err();
        assert_eq!(err.line, 1);
        assert!(err.message.contains("out of range"));
    }

    #[test]
    fn duplicate_label_is_rejected() {
        let err = encode("a: NOP\na: HALT\n").unwrap_err();
        assert_eq!(err.line, 2);
        assert!(err.message.contains("duplicate label"));
    }

    #[test]
    fn immediate_limits_are_enforced() {
        assert!(encode("ADDI r1, r2, 7").is_ok());
        assert!(encode("ADDI r1, r2, -8").is_ok());
        assert!(encode("ADDI r1, r2, 8").is_err());
        assert!(encode("ADDI r1, r2, -9").is_err());
        assert!(encode("MOVI r1, 0").is_ok());
        assert!(encode("MOVI r1, 255").is_ok());
        assert!(encode("MOVI r1, 256").is_err());
        assert!(encode("MOVI r1, -1").is_err());
        assert!(encode("LOAD r1, r2, 7").is_ok());
        assert!(encode("LOAD r1, r2, -8").is_ok());
        assert!(encode("LOAD r1, r2, 8").is_err());
    }
}
