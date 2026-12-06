//! Parser for DUSTIN-16 assembly source.
//!
//! Grammar (one instruction per line, one word each):
//!
//! ```text
//! line       := [label ':']* [instruction] [comment]
//! comment    := ';' text | '//' text
//! instruction:= MNEMONIC [operand (',' operand)*]
//! label      := [A-Za-z_.][A-Za-z0-9_.]*
//! operand    := register | immediate | label
//! register   := r0..r15 | sp | lr | ra
//! immediate  := decimal (optional sign) | 0x hex (optional sign)
//! ```
//!
//! Mnemonics and register names are case-insensitive.

use crate::error::{AsmResult, AssemblerError};

/// A parsed instruction before encoding.
#[derive(Debug, Clone, PartialEq)]
pub enum ParsedInst {
    Nop,
    Halt,
    Add { rd: u8, rs1: u8, rs2: u8 },
    Sub { rd: u8, rs1: u8, rs2: u8 },
    And { rd: u8, rs1: u8, rs2: u8 },
    Or { rd: u8, rs1: u8, rs2: u8 },
    Xor { rd: u8, rs1: u8, rs2: u8 },
    Not { rd: u8, rs1: u8 },
    Addi { rd: u8, rs1: u8, imm4: i8 },
    Movi { rd: u8, imm8: u8 },
    Load { rd: u8, base: u8, offset4: i8 },
    Store { rs: u8, base: u8, offset4: i8 },
    Branch { cond: u8, target: BranchTarget },
    Ret,
    JmpR { rs: u8 },
    Call { rs: u8 },
}

/// A branch target: either a numeric displacement or a label to resolve.
#[derive(Debug, Clone, PartialEq)]
pub enum BranchTarget {
    Offset(i8),
    Label(String),
}

/// One source line: zero or more labels plus an optional instruction.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct ParsedLine {
    pub label: Option<String>,
    pub inst: Option<ParsedInst>,
}

impl ParsedLine {
    pub fn is_empty(&self) -> bool {
        self.label.is_none() && self.inst.is_none()
    }
}

/// Strip a `;` or `//` comment.
fn strip_comment(line: &str) -> &str {
    let semi = line.find(';');
    let slash = line.find("//");
    let end = match (semi, slash) {
        (Some(a), Some(b)) => a.min(b),
        (Some(a), None) => a,
        (None, Some(b)) => b,
        (None, None) => line.len(),
    };
    &line[..end]
}

/// Tokenize on whitespace and commas.
fn tokenize(line: &str) -> Vec<String> {
    strip_comment(line)
        .replace(',', " ")
        .split_whitespace()
        .map(str::to_string)
        .collect()
}

/// Map register names and aliases to register numbers.
fn parse_reg(tok: &str, line: usize) -> AsmResult<u8> {
    match tok.to_ascii_lowercase().as_str() {
        "sp" => return Ok(14),
        "lr" | "ra" => return Ok(15),
        other => {
            if let Some(number) = other.strip_prefix('r') {
                if let Ok(value) = number.parse::<u8>() {
                    if value <= 15 {
                        return Ok(value);
                    }
                }
            }
        }
    }
    Err(AssemblerError::new(
        line,
        format!("invalid register `{tok}` (expected r0-r15, sp, lr, or ra)"),
    ))
}

/// Parse a decimal or hexadecimal integer with an optional sign.
fn parse_int(tok: &str, line: usize) -> AsmResult<i64> {
    let text = tok.trim();
    let (negative, body) = match text.strip_prefix('-') {
        Some(rest) => (true, rest),
        None => (false, text.strip_prefix('+').unwrap_or(text)),
    };
    if body.is_empty() {
        return Err(AssemblerError::new(line, format!("missing numeric value in `{tok}`")));
    }
    let magnitude = if let Some(hex) = body.strip_prefix("0x").or_else(|| body.strip_prefix("0X")) {
        i64::from_str_radix(hex, 16).map_err(|_| {
            AssemblerError::new(line, format!("invalid hexadecimal value `{tok}`"))
        })?
    } else if let Some(binary) = body.strip_prefix("0b").or_else(|| body.strip_prefix("0B")) {
        i64::from_str_radix(binary, 2).map_err(|_| {
            AssemblerError::new(line, format!("invalid binary value `{tok}`"))
        })?
    } else {
        body.parse::<i64>()
            .map_err(|_| AssemblerError::new(line, format!("invalid decimal value `{tok}`")))?
    };
    Ok(if negative { -magnitude } else { magnitude })
}

fn parse_ranged(tok: &str, line: usize, min: i64, max: i64, what: &str) -> AsmResult<i64> {
    let value = parse_int(tok, line)?;
    if value < min || value > max {
        return Err(AssemblerError::new(
            line,
            format!("{what} out of range: {value} (allowed {min}..={max})"),
        ));
    }
    Ok(value)
}

/// True if a token is meant as a number (so a malformed/oversized number is
/// reported as a numeric error instead of being mistaken for a label).
fn looks_numeric(tok: &str) -> bool {
    tok.starts_with(|c: char| c.is_ascii_digit() || c == '-' || c == '+')
}

fn parse_offset4(tok: &str, line: usize) -> AsmResult<i8> {
    Ok(parse_ranged(tok, line, -8, 7, "4-bit signed offset")? as i8)
}

fn parse_imm4(tok: &str, line: usize) -> AsmResult<i8> {
    Ok(parse_ranged(tok, line, -8, 7, "4-bit signed immediate")? as i8)
}

fn parse_imm8(tok: &str, line: usize) -> AsmResult<u8> {
    Ok(parse_ranged(tok, line, 0, 255, "8-bit unsigned immediate")? as u8)
}

fn parse_offset8(tok: &str, line: usize) -> AsmResult<i8> {
    Ok(parse_ranged(tok, line, -128, 127, "8-bit signed branch offset")? as i8)
}

fn expect_operands(line: usize, tokens: &[String], count: usize, form: &str) -> AsmResult<()> {
    if tokens.len() != count {
        return Err(AssemblerError::new(
            line,
            format!(
                "expected {count} operand(s) ({form}), got {}",
                tokens.len()
            ),
        ));
    }
    Ok(())
}

/// Parse one assembly line.
pub fn parse_line(line: &str, line_no: usize) -> AsmResult<ParsedLine> {
    let mut tokens = tokenize(line);
    if tokens.is_empty() {
        return Ok(ParsedLine::default());
    }

    let mut label = None;
    while tokens.first().is_some_and(|tok| tok.ends_with(':')) {
        let raw = tokens.remove(0);
        let name = raw.trim_end_matches(':');
        if name.is_empty() {
            return Err(AssemblerError::new(line_no, "empty label"));
        }
        let mut chars = name.chars();
        let first = chars.next().unwrap();
        if !(first.is_ascii_alphabetic() || first == '_' || first == '.') {
            return Err(AssemblerError::new(
                line_no,
                format!("invalid label `{name}`: must start with a letter, `_`, or `.`"),
            ));
        }
        if !chars.all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '.') {
            return Err(AssemblerError::new(
                line_no,
                format!("invalid label `{name}`: use letters, digits, `_`, or `.`"),
            ));
        }
        if label.replace(name.to_string()).is_some() {
            return Err(AssemblerError::new(
                line_no,
                "multiple labels on one line are not supported",
            ));
        }
    }

    if tokens.is_empty() {
        return Ok(ParsedLine { label, inst: None });
    }

    let inst = parse_instruction(&tokens, line_no)?;
    Ok(ParsedLine {
        label,
        inst: Some(inst),
    })
}

fn parse_r_op<F>(line: usize, tokens: &[String], wrap: F) -> AsmResult<ParsedInst>
where
    F: Fn(u8, u8, u8) -> ParsedInst,
{
    expect_operands(line, tokens, 3, "rd, rs1, rs2")?;
    Ok(wrap(
        parse_reg(&tokens[0], line)?,
        parse_reg(&tokens[1], line)?,
        parse_reg(&tokens[2], line)?,
    ))
}

fn parse_branch(line: usize, tokens: &[String], cond: u8) -> AsmResult<ParsedInst> {
    expect_operands(line, tokens, 1, "offset or label")?;
    let tok = &tokens[0];
    let target = if looks_numeric(tok) {
        BranchTarget::Offset(parse_offset8(tok, line)?)
    } else {
        BranchTarget::Label(tok.clone())
    };
    Ok(ParsedInst::Branch { cond, target })
}

fn parse_instruction(tokens: &[String], line: usize) -> AsmResult<ParsedInst> {
    let mnemonic = tokens[0].to_ascii_uppercase();
    let ops = &tokens[1..];

    match mnemonic.as_str() {
        "NOP" => {
            expect_operands(line, ops, 0, "no operands")?;
            Ok(ParsedInst::Nop)
        }
        "HALT" => {
            expect_operands(line, ops, 0, "no operands")?;
            Ok(ParsedInst::Halt)
        }
        "ADD" => parse_r_op(line, ops, |rd, rs1, rs2| ParsedInst::Add { rd, rs1, rs2 }),
        "SUB" => parse_r_op(line, ops, |rd, rs1, rs2| ParsedInst::Sub { rd, rs1, rs2 }),
        "AND" => parse_r_op(line, ops, |rd, rs1, rs2| ParsedInst::And { rd, rs1, rs2 }),
        "OR" => parse_r_op(line, ops, |rd, rs1, rs2| ParsedInst::Or { rd, rs1, rs2 }),
        "XOR" => parse_r_op(line, ops, |rd, rs1, rs2| ParsedInst::Xor { rd, rs1, rs2 }),
        "NOT" => {
            expect_operands(line, ops, 2, "rd, rs1")?;
            Ok(ParsedInst::Not {
                rd: parse_reg(&ops[0], line)?,
                rs1: parse_reg(&ops[1], line)?,
            })
        }
        "ADDI" => {
            expect_operands(line, ops, 3, "rd, rs1, imm4")?;
            Ok(ParsedInst::Addi {
                rd: parse_reg(&ops[0], line)?,
                rs1: parse_reg(&ops[1], line)?,
                imm4: parse_imm4(&ops[2], line)?,
            })
        }
        "MOVI" => {
            expect_operands(line, ops, 2, "rd, imm8")?;
            Ok(ParsedInst::Movi {
                rd: parse_reg(&ops[0], line)?,
                imm8: parse_imm8(&ops[1], line)?,
            })
        }
        "LOAD" => {
            expect_operands(line, ops, 3, "rd, base, offset4")?;
            Ok(ParsedInst::Load {
                rd: parse_reg(&ops[0], line)?,
                base: parse_reg(&ops[1], line)?,
                offset4: parse_offset4(&ops[2], line)?,
            })
        }
        "STORE" => {
            expect_operands(line, ops, 3, "rs, base, offset4")?;
            Ok(ParsedInst::Store {
                rs: parse_reg(&ops[0], line)?,
                base: parse_reg(&ops[1], line)?,
                offset4: parse_offset4(&ops[2], line)?,
            })
        }
        "BEQ" => parse_branch(line, ops, 0x0),
        "BNE" => parse_branch(line, ops, 0x1),
        "BMI" => parse_branch(line, ops, 0x2),
        "BPL" => parse_branch(line, ops, 0x3),
        "BCS" => parse_branch(line, ops, 0x4),
        "BCC" => parse_branch(line, ops, 0x5),
        "BVS" => parse_branch(line, ops, 0x6),
        "BVC" => parse_branch(line, ops, 0x7),
        "JMP" => parse_branch(line, ops, 0x8),
        "RET" => {
            expect_operands(line, ops, 0, "no operands")?;
            Ok(ParsedInst::Ret)
        }
        "JMP_R" => {
            expect_operands(line, ops, 1, "rs")?;
            Ok(ParsedInst::JmpR {
                rs: parse_reg(&ops[0], line)?,
            })
        }
        "CALL" => {
            expect_operands(line, ops, 1, "rs")?;
            Ok(ParsedInst::Call {
                rs: parse_reg(&ops[0], line)?,
            })
        }
        "MOV" => {
            // Pseudo-instruction defined by ISA v0.1: MOV rd, rs -> OR rd, rs, rs.
            expect_operands(line, ops, 2, "rd, rs")?;
            let rd = parse_reg(&ops[0], line)?;
            let rs = parse_reg(&ops[1], line)?;
            Ok(ParsedInst::Or { rd, rs1: rs, rs2: rs })
        }
        _ => Err(AssemblerError::new(
            line,
            format!("unknown mnemonic `{}`", tokens[0]),
        )),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_registers_and_aliases() {
        assert_eq!(parse_reg("r0", 1).unwrap(), 0);
        assert_eq!(parse_reg("R15", 1).unwrap(), 15);
        assert_eq!(parse_reg("sp", 1).unwrap(), 14);
        assert_eq!(parse_reg("lr", 1).unwrap(), 15);
        assert_eq!(parse_reg("ra", 1).unwrap(), 15);
        assert!(parse_reg("r16", 1).is_err());
        assert!(parse_reg("pc", 1).is_err());
    }

    #[test]
    fn strips_comments_and_commas() {
        let line = parse_line("  ADD r1, r2, r3 ; add them", 3).unwrap();
        assert_eq!(
            line.inst,
            Some(ParsedInst::Add { rd: 1, rs1: 2, rs2: 3 })
        );
        let line = parse_line("MOVI r1, 0x10 // comment", 4).unwrap();
        assert_eq!(line.inst, Some(ParsedInst::Movi { rd: 1, imm8: 16 }));
    }

    #[test]
    fn label_on_same_line_as_instruction() {
        let line = parse_line("loop: ADDI r1, r1, -1", 7).unwrap();
        assert_eq!(line.label.as_deref(), Some("loop"));
        assert_eq!(
            line.inst,
            Some(ParsedInst::Addi { rd: 1, rs1: 1, imm4: -1 })
        );
    }

    #[test]
    fn rejects_bad_syntax_with_line_number() {
        let err = parse_line("ADD r1, r2", 12).unwrap_err();
        assert_eq!(err.line, 12);
        assert!(err.message.contains("3 operand"));
        let err = parse_line("MOVI r1, 256", 13).unwrap_err();
        assert!(err.message.contains("out of range"));
    }

    #[test]
    fn numeric_branch_target_stays_numeric_when_invalid() {
        let err = parse_line("BEQ 200", 5).unwrap_err();
        assert!(err.message.contains("out of range"), "{}", err.message);
    }

    #[test]
    fn negative_hex_immediate() {
        let line = parse_line("ADDI r1, r2, -0x3", 1).unwrap();
        assert_eq!(
            line.inst,
            Some(ParsedInst::Addi { rd: 1, rs1: 2, imm4: -3 })
        );
    }
}
