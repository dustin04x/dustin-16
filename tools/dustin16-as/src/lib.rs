//! DUSTIN-16 assembler library.
//!
//! Parses and encodes DUSTIN-16 assembly into 16-bit machine code following
//! the authoritative specification in `docs/ISA.md`.

pub mod encoder;
pub mod error;
pub mod parser;

pub use encoder::{Encoder, Program};
pub use error::{AsmResult, AssemblerError};
pub use parser::{parse_line, BranchTarget, ParsedInst, ParsedLine};

/// Assemble source text into a program image starting at address 0.
pub fn assemble(source: &str) -> AsmResult<Program> {
    let lines: AsmResult<Vec<ParsedLine>> = source
        .lines()
        .enumerate()
        .map(|(index, line)| parse_line(line, index + 1))
        .collect();
    Encoder::new().encode_program(&lines?)
}

/// Alias kept for callers that prefer an explicit name.
pub fn encode_source(source: &str) -> AsmResult<Program> {
    assemble(source)
}
