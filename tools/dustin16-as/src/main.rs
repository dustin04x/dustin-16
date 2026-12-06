//! DUSTIN-16 assembler command-line interface.

use clap::{Parser, ValueEnum};
use dustin16_as::{assemble, Program};
use std::fs;
use std::path::PathBuf;
use std::process::ExitCode;

#[derive(Copy, Clone, Debug, ValueEnum)]
enum Format {
    /// Bare 4-digit hex words (an `@origin` header is added for nonzero origin).
    Hex,
    /// `@origin` header followed by 4-digit hex words: a $readmemh image.
    Mem,
    /// One 16-bit binary word per line.
    Bin,
}

#[derive(Parser, Debug)]
#[command(author, version, about = "DUSTIN-16 assembler", long_about = None)]
struct Args {
    /// Input assembly source file
    #[arg(value_name = "INPUT")]
    input: PathBuf,

    /// Output file (default: standard output)
    #[arg(short = 'o', long = "output", value_name = "FILE")]
    output: Option<PathBuf>,

    /// Output format
    #[arg(short = 'f', long = "format", value_enum, default_value = "hex")]
    format: Format,

    /// Address at which the first word is placed (word address; decimal or 0x hex)
    #[arg(long = "origin", value_name = "ADDR", default_value = "0", value_parser = parse_address)]
    origin: u16,

    /// Write only this many words (for splitting a program image)
    #[arg(long = "limit", value_name = "N")]
    limit: Option<usize>,
}

fn parse_address(text: &str) -> Result<u16, String> {
    let text = text.trim();
    let parsed = if let Some(hex) = text.strip_prefix("0x").or_else(|| text.strip_prefix("0X")) {
        u16::from_str_radix(hex, 16)
    } else {
        text.parse::<u16>()
    };
    parsed.map_err(|_| format!("invalid 16-bit address `{text}`"))
}

fn render(program: &Program, format: Format, origin: u16) -> String {
    let mut out = String::new();
    match format {
        Format::Hex => {
            if origin != 0 {
                out.push_str(&format!("@{origin:04X}\n"));
            }
            for word in program {
                out.push_str(&format!("{word:04X}\n"));
            }
        }
        Format::Mem => {
            out.push_str(&format!("@{origin:04X}\n"));
            for word in program {
                out.push_str(&format!("{word:04X}\n"));
            }
        }
        Format::Bin => {
            for word in program {
                out.push_str(&format!("{word:016b}\n"));
            }
        }
    }
    out
}

fn run() -> Result<(), String> {
    let args = Args::parse();

    let source = fs::read_to_string(&args.input)
        .map_err(|error| format!("cannot read `{}`: {error}", args.input.display()))?;
    let mut program = assemble(&source).map_err(|error| error.to_string())?;

    if let Some(limit) = args.limit {
        program.truncate(limit);
    }
    let end = usize::from(args.origin)
        .checked_add(program.len())
        .filter(|end| *end <= 65536)
        .ok_or_else(|| {
            format!(
                "program of {} words at origin {:#06X} exceeds the 65536-word address space",
                program.len(),
                args.origin
            )
        })?;
    let _ = end;

    let text = render(&program, args.format, args.origin);
    match &args.output {
        Some(path) => fs::write(path, text)
            .map_err(|error| format!("cannot write `{}`: {error}", path.display()))?,
        None => print!("{text}"),
    }
    Ok(())
}

fn main() -> ExitCode {
    match run() {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => {
            eprintln!("error: {message}");
            ExitCode::FAILURE
        }
    }
}
