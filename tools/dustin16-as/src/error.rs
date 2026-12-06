//! Error types for the DUSTIN-16 assembler.

use std::fmt;

/// A single assembler error with source location information.
#[derive(Debug, Clone)]
pub struct AssemblerError {
    pub line: usize,
    pub message: String,
}

impl AssemblerError {
    pub fn new(line: usize, message: impl Into<String>) -> Self {
        Self {
            line,
            message: message.into(),
        }
    }
}

impl fmt::Display for AssemblerError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "error at line {}: {}", self.line, self.message)
    }
}

impl std::error::Error for AssemblerError {}

/// Result type used throughout the assembler.
pub type AsmResult<T> = Result<T, AssemblerError>;
