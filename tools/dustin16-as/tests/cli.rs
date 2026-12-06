//! End-to-end tests for the `dustin16-as` CLI.

use std::fs;
use std::path::PathBuf;
use std::process::Command;

fn unique(name: &str) -> PathBuf {
    std::env::temp_dir().join(format!("dustin16_as_{}_{name}", std::process::id()))
}

fn write_source(name: &str, source: &str) -> PathBuf {
    let path = unique(name);
    fs::write(&path, source).expect("write source");
    path
}

fn run(args: &[&str]) -> std::process::Output {
    Command::new(env!("CARGO_BIN_EXE_dustin16-as"))
        .args(args)
        .output()
        .expect("run assembler")
}

#[test]
fn hex_output_matches_isa_image() {
    let source = write_source(
        "hex.asm",
        "; a small program\nstart: MOVI r1, 10\n       MOVI r2, 20\n       ADD r3, r1, r2\n       HALT\n",
    );
    let out = run(&[source.to_str().unwrap(), "--format", "hex"]);
    assert!(out.status.success(), "{:?}", out);
    assert_eq!(String::from_utf8_lossy(&out.stdout), "910A\n9214\n2312\n1000\n");
    fs::remove_file(source).ok();
}

#[test]
fn mem_output_has_origin_marker() {
    let source = write_source("mem.asm", "NOP\nHALT\n");
    let out = run(&[
        source.to_str().unwrap(),
        "--format",
        "mem",
        "--origin",
        "0x10",
    ]);
    assert!(out.status.success());
    assert_eq!(String::from_utf8_lossy(&out.stdout), "@0010\n0000\n1000\n");
    fs::remove_file(source).ok();
}

#[test]
fn bin_output_is_16_bits_per_line() {
    let source = write_source("bin.asm", "HALT\n");
    let out = run(&[source.to_str().unwrap(), "--format", "bin"]);
    assert!(out.status.success());
    assert_eq!(String::from_utf8_lossy(&out.stdout), "0001000000000000\n");
    fs::remove_file(source).ok();
}

#[test]
fn writes_output_file() {
    let source = write_source("file.asm", "RET\n");
    let dest = unique("out.hex");
    let out = run(&[
        source.to_str().unwrap(),
        "-o",
        dest.to_str().unwrap(),
        "-f",
        "hex",
    ]);
    assert!(out.status.success(), "{:?}", out);
    assert_eq!(fs::read_to_string(&dest).unwrap(), "F200\n");
    fs::remove_file(source).ok();
    fs::remove_file(dest).ok();
}

#[test]
fn syntax_error_reports_line_and_fails() {
    let source = write_source("bad.asm", "NOP\nMOVI r1, 999\n");
    let out = run(&[source.to_str().unwrap()]);
    assert!(!out.status.success());
    let stderr = String::from_utf8_lossy(&out.stderr);
    assert!(stderr.contains("line 2"), "{stderr}");
    assert!(stderr.contains("out of range"), "{stderr}");
    fs::remove_file(source).ok();
}

#[test]
fn undefined_label_reports_line() {
    let source = write_source("undef.asm", "NOP\nBEQ nowhere\n");
    let out = run(&[source.to_str().unwrap()]);
    assert!(!out.status.success());
    assert!(String::from_utf8_lossy(&out.stderr).contains("line 2"));
    fs::remove_file(source).ok();
}

#[test]
fn origin_overflow_is_rejected() {
    let source = write_source("overflow.asm", "NOP\nHALT\n");
    let out = run(&[
        source.to_str().unwrap(),
        "--format",
        "mem",
        "--origin",
        "0xFFFF",
    ]);
    assert!(!out.status.success());
    assert!(String::from_utf8_lossy(&out.stderr).contains("65536"));
    fs::remove_file(source).ok();
}
