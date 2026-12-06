#!/usr/bin/env python3
"""Generate the DUSTIN-16 visual documentation.

All diagrams are deterministic SVG generated from primitives in this file.
No screenshots, no AI-generated imagery. Every architectural statement and
number is derived from the RTL/docs and the executed examples.

Usage:
    python3 tools/diagrams/generate.py
    python3 tools/diagrams/generate.py --social   # also rasterize PNGs
"""

from __future__ import annotations

import argparse
import os
import subprocess
import sys
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIAGRAM_DIR = os.path.join(ROOT, "docs", "diagrams")
SOCIAL_DIR = os.path.join(ROOT, "docs", "social")

# ---- Design system -------------------------------------------------------
BG = "#FBFAF7"
PANEL = "#FFFFFF"
INK = "#151515"
CHARCOAL = "#343434"
MUTED = "#6D6C66"
FAINT = "#96948C"
RULE = "#D9D5CB"
SOFT = "#F2F0E9"
SOFTER = "#F7F5EF"
ACCENT = "#B4451E"
ACCENT_SOFT = "#F7E9E2"
ACCENT_LINE = "#C9765A"

SANS = "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
MONO = "'SFMono-Regular', 'JetBrains Mono', Consolas, 'Liberation Mono', monospace"


def esc(text: str) -> str:
    return escape(str(text))


def text_width(text: str, size: float, mono: bool = False, bold: bool = False) -> float:
    factor = 0.60 if mono else (0.575 if bold else 0.535)
    return len(text) * size * factor


class SVG:
    def __init__(self, width: int, height: int, title: str, desc: str,
                 index: str, heading: str, subtitle: str,
                 kicker: str = "DUSTIN-16 · VISUAL GUIDE", frame: bool = True):
        self.w = width
        self.h = height
        self.title = title
        self.parts: list[str] = []
        self.parts.append(
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
            f'viewBox="0 0 {width} {height}" role="img" aria-labelledby="title desc">'
        )
        self.parts.append(f"<title id=\"title\">{esc(title)}</title>")
        self.parts.append(f"<desc id=\"desc\">{esc(desc)}</desc>")
        self.parts.append(self._defs())
        self.rect(0, 0, width, height, fill=BG, stroke="none", rx=0)
        if not frame:
            return
        self.text(64, 50, kicker.upper(), size=11, fill=ACCENT, weight=600, spacing=2.2)
        self.text(width - 64, 50, index.upper(), size=11, fill=FAINT, weight=600,
                  anchor="end", spacing=1.6)
        self.text(64, 96, heading, size=33, fill=INK, weight=700)
        self.text(64, 127, subtitle, size=15, fill=MUTED)
        self.line(64, 151, width - 64, 151, RULE, 1.2)
        self.footer()

    def _defs(self) -> str:
        def marker(name, color):
            return (
                f'<marker id="{name}" viewBox="0 0 10 10" refX="8.6" refY="5" '
                f'markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
                f'<path d="M 0 1 L 9 5 L 0 9 z" fill="{color}"/></marker>'
            )
        return (
            "<defs>"
            + marker("arrow-ink", INK)
            + marker("arrow-accent", ACCENT)
            + marker("arrow-muted", FAINT)
            + '</defs>'
        )

    # -- primitives --------------------------------------------------------
    def add(self, markup: str) -> None:
        self.parts.append(markup)

    def rect(self, x, y, w, h, fill=PANEL, stroke=RULE, rx=10, sw=1.2, dash=None, opacity=None):
        attrs = [f'x="{x}"', f'y="{y}"', f'width="{w}"', f'height="{h}"',
                 f'rx="{rx}"', f'fill="{fill}"', f'stroke="{stroke}"',
                 f'stroke-width="{sw}"']
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        if opacity is not None:
            attrs.append(f'opacity="{opacity}"')
        self.add(f"<rect {' '.join(attrs)}/>")

    def line(self, x1, y1, x2, y2, color=INK, sw=1.4, dash=None):
        dash_attr = f' stroke-dasharray="{dash}"' if dash else ""
        self.add(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" '
                 f'stroke-width="{sw}"{dash_attr}/>')

    def text(self, x, y, value, size=14, fill=INK, weight=400, anchor="start",
             family=SANS, spacing=0, style=""):
        extra = f' letter-spacing="{spacing}"' if spacing else ""
        self.add(
            f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" '
            f'fill="{fill}" font-weight="{weight}" text-anchor="{anchor}"{extra}{style}>'
            f"{esc(value)}</text>"
        )

    def lines(self, x, y, values, size=12.5, leading=17, fill=MUTED,
              weight=400, family=SANS, anchor="start"):
        for i, value in enumerate(values):
            self.text(x, y + i * leading, value, size=size, fill=fill,
                      weight=weight, family=family, anchor=anchor)

    def box(self, x, y, w, h, title, desc=(), mono=False, kind="normal",
            title_size=15, desc_size=12, rx=10):
        fill, stroke, sw = PANEL, RULE, 1.2
        if kind == "accent":
            fill, stroke, sw = ACCENT_SOFT, ACCENT, 1.5
        elif kind == "soft":
            fill, stroke = SOFTER, RULE
        elif kind == "ghost":
            fill, stroke = "none", RULE
            self.rect(x, y, w, h, fill=fill, stroke=stroke, rx=rx, sw=sw, dash="5 5")
            self.text(x + 16, y + 26, title, size=title_size, fill=MUTED, weight=600,
                      family=MONO if mono else SANS)
            self.lines(x + 16, y + 47, desc, size=desc_size, fill=FAINT)
            return
        self.rect(x, y, w, h, fill=fill, stroke=stroke, rx=rx, sw=sw)
        self.text(x + 16, y + 26, title, size=title_size, fill=INK, weight=650,
                  family=MONO if mono else SANS)
        if desc:
            self.lines(x + 16, y + 47, desc, size=desc_size, fill=MUTED)

    def tag(self, x, y, value, size=10.5, fill=MUTED, anchor="middle",
            bg=BG, mono=False, weight=600):
        width = text_width(value, size, mono=mono, bold=weight >= 600) + 12
        if anchor == "middle":
            left = x - width / 2
        elif anchor == "end":
            left = x - width
        else:
            left = x
        self.rect(left, y - size + 1, width, size + 7, fill=bg, stroke="none", rx=3)
        self.text(x, y + 1, value, size=size, fill=fill, anchor=anchor,
                  family=MONO if mono else SANS, weight=weight)

    def arrow(self, points, kind="ink", label=None, label_pos=None, dash=None,
              sw=1.5, label_size=10.5, head=True):
        color = {"ink": INK, "accent": ACCENT, "muted": FAINT}[kind]
        marker = {"ink": "arrow-ink", "accent": "arrow-accent",
                  "muted": "arrow-muted"}[kind]
        d = "M " + " L ".join(f"{x} {y}" for x, y in points)
        marker_attr = f' marker-end="url(#{marker})"' if head else ""
        dash_attr = f' stroke-dasharray="{dash}"' if dash else ""
        self.add(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{sw}" '
                 f'stroke-linejoin="round" stroke-linecap="round"{marker_attr}{dash_attr}/>')
        if label:
            if label_pos is None:
                label_pos = points[len(points) // 2]
            self.tag(label_pos[0], label_pos[1], label, size=label_size,
                     fill=color, bg=BG)

    def numbered(self, cx, cy, number, fill=INK, r=15, color=PANEL):
        self.add(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}"/>')
        self.text(cx, cy + 5, str(number), size=14, fill=color, weight=700,
                  anchor="middle")

    def code(self, x, y, w, lines, size=13, leading=21, numbers=False,
             highlights=(), title=None):
        h = len(lines) * leading + 26 + (24 if title else 0)
        self.rect(x, y, w, h, fill=SOFTER, stroke=RULE, rx=8)
        offset = 0
        if title:
            self.text(x + 16, y + 21, title, size=10.5, fill=FAINT, weight=600,
                      spacing=1.4)
            offset = 24
        for i, line in enumerate(lines):
            base = y + offset + 21 + i * leading
            if i in highlights:
                self.rect(x + 6, base - 14, w - 12, leading, fill=ACCENT_SOFT,
                          stroke="none", rx=4)
            if numbers:
                self.text(x + 14, base, f"{i + 1:02d}", size=size - 1, fill=FAINT,
                          family=MONO, anchor="end")
                tx = x + 28
            else:
                tx = x + 16
            self.text(tx, base, line, size=size, fill=CHARCOAL, family=MONO)
        return h

    def legend(self, x, y, width=None):
        items = [
            ("ink", "solid", "Instruction flow"),
            ("accent", "solid", "Data flow"),
            ("muted", "dash", "Control signals"),
        ]
        width = width or 430
        self.rect(x, y, width, 44, fill=SOFTER, stroke=RULE, rx=8)
        cursor = x + 16
        for kind, style, label in items:
            self.arrow([(cursor, y + 22), (cursor + 30, y + 22)], kind=kind,
                       dash="4 4" if style == "dash" else None, sw=1.4)
            self.text(cursor + 38, y + 26, label, size=10.5, fill=MUTED)
            cursor += 38 + text_width(label, 10.5) + 20

    def footer(self):
        self.line(64, self.h - 54, self.w - 64, self.h - 54, RULE, 1)
        self.text(64, self.h - 28, "DUSTIN-16 · single-cycle RISC · ISA v0.1",
                  size=10.5, fill=FAINT)
        self.text(self.w - 64, self.h - 28, "github.com/dustin04x/dustin-16",
                  size=10.5, fill=FAINT, anchor="end")

    def save(self, path):
        self.parts.append("</svg>")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as handle:
            handle.write("\n".join(self.parts))
        print("wrote", os.path.relpath(path, ROOT))


# ==========================================================================
# 01 — Meet DUSTIN-16
# ==========================================================================
def diagram_01():
    s = SVG(1500, 940,
            "Meet DUSTIN-16: processor architecture overview",
            "Block diagram of the DUSTIN-16 single-cycle processor showing the program counter, "
            "instruction memory, decoder, control unit, register file, ALU, data memory, flags "
            "and branch unit.",
            "Diagram 01 / 10", "Meet DUSTIN-16",
            "A complete 16-bit processor in one block diagram. Normal instructions finish in one clock cycle; HALT stops fetch.")

    # Header row
    s.box(80, 210, 190, 110, "Program counter",
          ["Holds the word address", "of the current instruction."])
    s.box(330, 200, 300, 130, "Instruction memory",
          ["65,536 × 16-bit words.", "Supplies the program image",
           "with a zero-cycle read."])
    s.box(700, 190, 280, 150, "Instruction decoder",
          ["Splits 16 bits into opcode", "and operands, and flags",
           "reserved encodings."])
    s.box(1050, 190, 330, 150, "Control unit",
          ["Tells the datapath what", "to do: register writes, ALU",
           "operation, memory access, next PC."])

    s.arrow([(270, 265), (330, 265)], label="address", label_pos=(300, 252))
    s.arrow([(630, 265), (700, 265)], label="instruction 16", label_pos=(665, 252))
    s.arrow([(980, 265), (1050, 265)], label="decoded fields", label_pos=(1015, 252))

    # Datapath row
    s.box(300, 430, 330, 195, "Register file",
          ["16 general-purpose 16-bit", "registers. R14 is the software",
           "stack pointer, R15 the link", "register. Two reads, one write."])
    s.box(720, 425, 300, 180, "Arithmetic logic unit",
          ["ADD, SUB, AND, OR, XOR,", "NOT. One shared 16-bit adder.",
           "Produces result and Z N C V."])
    s.box(1130, 420, 300, 185, "Data memory",
          ["65,536 × 16-bit words.", "LOAD reads a word; STORE",
           "writes one. Addresses are", "word indices, not bytes.",
           "STORE data comes from the register file."])

    # Register operands and ALU result
    s.arrow([(630, 485), (720, 485)], kind="accent", label="operand A", label_pos=(675, 472))
    s.arrow([(630, 555), (720, 555)], kind="accent", label="operand B", label_pos=(675, 542))
    # Writeback routed above the ALU
    s.arrow([(790, 425), (790, 405), (560, 405), (560, 430)], kind="accent",
            label="write result back", label_pos=(675, 394))
    # ALU <-> data memory
    s.arrow([(1020, 480), (1130, 480)], kind="accent",
            label="effective address", label_pos=(1075, 466))

    # Flags and branch
    s.box(720, 690, 300, 120, "Status flags",
          ["Z zero · N negative", "C carry · V signed overflow"])
    s.box(1130, 690, 300, 120, "Branch unit",
          ["Evaluates the nine branch", "conditions. JMP is unconditional."])
    s.arrow([(870, 605), (870, 690)], label="Z N C V", label_pos=(870, 652))
    s.arrow([(1020, 750), (1130, 750)], label="flags", label_pos=(1075, 737))
    s.arrow([(1280, 690), (1280, 660), (1420, 660), (1420, 310), (1380, 310)],
            kind="muted", dash="5 5", label="branch taken", label_pos=(1362, 648),
            label_size=10)

    # Control bus: one dashed rail and three taps
    s.line(1220, 340, 1220, 372, FAINT, 1.3, dash="5 5")
    s.line(500, 372, 1220, 372, FAINT, 1.3, dash="5 5")
    s.arrow([(500, 372), (500, 430)], kind="muted", dash="5 5")
    s.arrow([(900, 372), (900, 425)], kind="muted", dash="5 5")
    s.arrow([(1280, 372), (1280, 420)], kind="muted", dash="5 5")
    s.tag(620, 361, "control signals", size=10.5, fill=FAINT, bg=BG)

    s.legend(80, 700, 590)

    # Spec strip
    s.rect(80, 800, 590, 74, fill=PANEL, stroke=RULE, rx=8)
    specs = [("16", "bits per word"), ("16", "registers"), ("65,536", "words per memory"),
             ("1", "clock per instruction")]
    x = 100
    for value, label in specs:
        s.text(x, 837, value, size=22, fill=INK, weight=700)
        s.text(x, 857, label, size=10.5, fill=MUTED)
        x += 145

    s.save(os.path.join(DIAGRAM_DIR, "01-architecture-overview.svg"))


# ==========================================================================
# 02 — Inside the ALU
# ==========================================================================
def diagram_02():
    s = SVG(1400, 950,
            "Inside the ALU: operands, operation, result and flags",
            "The DUSTIN-16 ALU takes two 16-bit operands and a 3-bit operation selector, "
            "produces a 16-bit result, and sets the zero, negative, carry and overflow flags.",
            "Diagram 02 / 10", "Inside the ALU",
            "Two 16-bit inputs, one selected operation, one result — and four flags that describe it.")

    # Inputs
    s.box(80, 210, 230, 100, "Operand A", ["First 16-bit input", "from register port A."])
    s.box(80, 350, 230, 100, "Operand B", ["Second input: a register", "or an extended immediate."])
    s.box(80, 490, 230, 100, "Operation select", ["3-bit alu_op chooses", "the operation."])

    # ALU body
    s.rect(400, 205, 330, 420, fill=PANEL, stroke=INK, rx=12, sw=1.6)
    s.text(565, 240, "ALU", size=26, fill=INK, weight=750, anchor="middle", spacing=3)
    s.text(565, 262, "combinational", size=11, fill=FAINT, anchor="middle")
    s.line(430, 278, 700, 278, RULE, 1)

    ops = [
        ("000", "ADD", "a + b"),
        ("001", "SUB", "a − b"),
        ("010", "AND", "a & b"),
        ("011", "OR", "a | b"),
        ("100", "XOR", "a ^ b"),
        ("101", "NOT", "~a"),
    ]
    y = 306
    for code, name, expr in ops:
        s.text(432, y, code, size=12, fill=FAINT, family=MONO)
        s.text(486, y, name, size=13, fill=INK, weight=650, family=MONO)
        s.text(560, y + 1, expr, size=12, fill=MUTED, family=MONO)
        y += 36
    s.text(432, 560, "110 · 111", size=11, fill=FAINT, family=MONO)
    s.text(500, 560, "reserved → result 0", size=11.5, fill=FAINT)
    s.text(432, 592, "one shared 16-bit adder", size=10.5, fill=FAINT)
    s.text(432, 608, "handles ADD and SUB", size=10.5, fill=FAINT)

    s.arrow([(310, 260), (400, 300)], kind="accent", label="A", label_pos=(355, 270))
    s.arrow([(310, 400), (400, 390)], kind="accent", label="B", label_pos=(355, 382))
    s.arrow([(310, 540), (400, 500)], kind="muted", dash="5 5", label="op", label_pos=(355, 512))

    # Result
    s.box(900, 250, 300, 110, "16-bit result", ["Written back to a register,", "or used as a memory address."])
    s.arrow([(730, 330), (900, 305)], kind="accent", label="result", label_pos=(815, 305))

    # Flags
    s.rect(900, 410, 410, 255, fill=PANEL, stroke=RULE, rx=10)
    s.text(920, 440, "Status flags", size=15, fill=INK, weight=650)
    s.text(920, 458, "updated for ALU and ADDI only", size=10.5, fill=FAINT)
    flag_rows = [
        ("Z", "Zero", "result == 0"),
        ("N", "Negative", "result bit 15"),
        ("C", "Carry", "carry out; for SUB, 1 = no borrow"),
        ("V", "Overflow", "signed two's-complement overflow"),
    ]
    y = 490
    for letter, name, meaning in flag_rows:
        s.rect(920, y - 17, 26, 24, fill=SOFTER, stroke=RULE, rx=4)
        s.text(933, y, letter, size=13, fill=INK, weight=700, anchor="middle", family=MONO)
        s.text(960, y, name, size=12.5, fill=INK, weight=600)
        s.text(1040, y, meaning, size=11.5, fill=MUTED)
        y += 42

    s.arrow([(730, 370), (820, 370), (820, 640), (900, 640)], kind="accent",
            label="flags", label_pos=(860, 628))

    # Examples
    s.text(80, 690, "Worked examples", size=13, fill=INK, weight=650, spacing=0.4)
    s.text(80, 709, "Values shown in decimal; the hardware uses 16-bit two's complement.",
           size=11, fill=FAINT)

    examples = [
        ("5 + 3 = 8", "ADD  R3, R1, R2", "0x0008", "Z=0  N=0  C=0  V=0"),
        ("9 − 4 = 5", "SUB  R3, R1, R2", "0x0005", "Z=0  N=0  C=1  V=0"),
        ("5 AND 3 = 1", "AND  R3, R1, R2", "0x0001", "Z=0  N=0  C=0  V=0"),
    ]
    x = 80
    for expr, ins, result, flags in examples:
        s.rect(x, 725, 390, 110, fill=PANEL, stroke=RULE, rx=8)
        s.text(x + 18, 757, expr, size=21, fill=INK, weight=700)
        s.text(x + 18, 781, ins, size=11.5, fill=ACCENT, family=MONO)
        s.text(x + 18, 805, f"result {result}", size=11.5, fill=MUTED, family=MONO)
        s.text(x + 18, 823, flags, size=10.5, fill=FAINT, family=MONO)
        x += 410

    s.text(80, 868, "C=1 after SUB means no borrow (a ≥ b). C=0 means a borrow occurred.",
           size=11, fill=FAINT)

    s.save(os.path.join(DIAGRAM_DIR, "02-alu.svg"))


# ==========================================================================
# 03 — The register file
# ==========================================================================
def diagram_03():
    s = SVG(1400, 880,
            "The DUSTIN-16 register file",
            "Sixteen 16-bit general-purpose registers, R0 through R15, with two asynchronous read "
            "ports and one synchronous write port. R0 is writable; R14 is used as SP and R15 as the link register.",
            "Diagram 03 / 10", "Sixteen registers, two reads, one write",
            "All general-purpose, all writable. R14 is the SP convention; R15 is the link register used by CALL and RET.")

    # Register bank
    s.rect(80, 195, 470, 555, fill=PANEL, stroke=RULE, rx=12)
    s.text(104, 226, "Register bank", size=15, fill=INK, weight=650)
    s.text(104, 245, "16 × 16 bits · reset to zero", size=10.5, fill=FAINT)

    roles = {
        0: ("R0", "general · writable", "accent"),
        14: ("R14", "SP · stack pointer", "soft"),
        15: ("R15", "LR · link register", "soft"),
    }
    for i in range(16):
        row, col = divmod(i, 4)
        x = 102 + col * 110
        y = 270 + row * 112
        label, note, kind = roles.get(i, (f"R{i}", "general-purpose", "normal"))
        fill = PANEL
        stroke = RULE
        sw = 1.2
        if kind == "accent":
            fill, stroke, sw = ACCENT_SOFT, ACCENT, 1.6
        elif kind == "soft":
            fill = SOFTER
        s.rect(x, y, 96, 92, fill=fill, stroke=stroke, rx=7, sw=sw)
        s.text(x + 48, y + 33, label, size=17, fill=INK, weight=700, anchor="middle")
        s.text(x + 48, y + 53, "16-bit", size=10, fill=FAINT, anchor="middle")
        s.text(x + 48, y + 72, note, size=8.6, fill=MUTED, anchor="middle")

    s.text(104, 730, "R0 is a normal writable register: there is no hardwired zero.",
           size=10.8, fill=MUTED)

    # Example datapath
    s.text(620, 205, "One instruction, two reads, one write", size=13,
           fill=INK, weight=650, spacing=0.3)
    s.text(620, 225, "ADD R3, R1, R2  ·  encoded as 0x2312", size=12, fill=ACCENT, family=MONO)

    # Read port A
    s.box(620, 255, 330, 82, "Read port A  ·  rs1 = R1", ["Returns the value in R1."], mono=False)
    s.box(620, 357, 330, 82, "Read port B  ·  rs2 = R2", ["Returns the value in R2."], mono=False)
    s.text(934, 287, "0005", size=12, fill=ACCENT, family=MONO, anchor="end", weight=650)
    s.text(934, 389, "0003", size=12, fill=ACCENT, family=MONO, anchor="end", weight=650)

    # ALU + write
    s.box(1010, 300, 300, 120, "ALU  ·  ADD", ["5 + 3 = 8", "result 0x0008"])
    s.text(1026, 400, "flags  Z=0  N=0  C=0  V=0", size=9.5, fill=MUTED, family=MONO)
    s.arrow([(950, 296), (1010, 330)], kind="accent", label="5", label_pos=(978, 302))
    s.arrow([(950, 398), (1010, 370)], kind="accent", label="3", label_pos=(978, 394))

    s.box(1010, 470, 300, 100, "Write port  ·  rd = R3", ["R3 ← 8 at the next rising edge."],
          kind="accent")
    s.arrow([(1160, 420), (1160, 470)], kind="accent", label="8", label_pos=(1178, 448))

    # Writeback to bank
    s.arrow([(1010, 520), (580, 520), (580, 610), (550, 610)], kind="accent",
            label="write R3 = 8", label_pos=(700, 508))

    # State table
    s.rect(620, 600, 330, 150, fill=SOFTER, stroke=RULE, rx=8)
    s.text(636, 626, "Before", size=10.5, fill=FAINT, weight=600, spacing=1.2)
    s.text(790, 626, "After", size=10.5, fill=ACCENT, weight=600, spacing=1.2)
    rows = [("R1", "5", "5"), ("R2", "3", "3"), ("R3", "0", "8")]
    y = 650
    for reg, before, after in rows:
        s.text(636, y, reg, size=12.5, fill=INK, weight=600, family=MONO)
        s.text(684, y, before, size=12.5, fill=MUTED, family=MONO)
        s.text(790, y, after, size=12.5, fill=ACCENT, weight=650, family=MONO)
        y += 27
    s.text(636, 735, "R0 and R14–R15 are unchanged.", size=10.5, fill=FAINT)

    s.rect(80, 780, 1230, 42, fill=SOFTER, stroke=RULE, rx=8)
    s.text(100, 806, "Two asynchronous read ports mean both operands are available in the same cycle. "
                     "The single write port commits at the rising clock edge.",
           size=11, fill=MUTED)

    s.save(os.path.join(DIAGRAM_DIR, "03-register-file.svg"))


# ==========================================================================
# 04 — How an instruction works
# ==========================================================================
def diagram_04():
    s = SVG(1500, 1000,
            "How a DUSTIN-16 instruction executes",
            "The six logical stages of ADD R3, R1, R2: fetch, decode, register read, execute, "
            "memory access and writeback, all completed in a single clock cycle.",
            "Diagram 04 / 10", "One instruction, one clock cycle",
            "Six logical stages. Not six clock cycles: DUSTIN-16 has no pipeline.")

    stages = [
        ("1", "Fetch", "PC selects a word in", "instruction memory."),
        ("2", "Decode", "Split opcode, registers", "and immediate fields."),
        ("3", "Read", "Read both register", "operands at once."),
        ("4", "Execute", "ALU computes the", "result and flags."),
        ("5", "Memory", "LOAD or STORE only;", "otherwise idle."),
        ("6", "Write back", "Commit result and", "advance the PC."),
    ]
    x = 64
    for number, name, line1, line2 in stages:
        s.rect(x, 178, 210, 104, fill=PANEL, stroke=RULE, rx=9)
        s.numbered(x + 24, 204, number, fill=INK if number != "6" else ACCENT, r=13)
        s.text(x + 46, 209, name, size=14, fill=INK, weight=650)
        s.text(x + 16, 240, line1, size=10.8, fill=MUTED)
        s.text(x + 16, 257, line2, size=10.8, fill=MUTED)
        x += 235
    s.line(64, 305, 1449, 305, ACCENT_LINE, 1.2)
    s.tag(756, 305, "all six stages happen between two rising clock edges",
          size=11, fill=ACCENT, bg=BG, weight=600)
    s.text(64, 336, "Single-cycle implementation: one instruction retires per clock. "
                     "The stages are logical, not pipeline registers.",
           size=11.5, fill=FAINT)

    # Program with current instruction highlighted
    s.text(64, 385, "Program", size=12, fill=INK, weight=650, spacing=0.4)
    s.code(64, 398, 480, [
        "0x0000  9105   MOVI R1, 5",
        "0x0001  9203   MOVI R2, 3",
        "0x0002  2312   ADD  R3, R1, R2",
        "0x0003  1000   HALT",
    ], size=12.5, leading=26, highlights=(2,))
    s.text(64, 545, "PC = 0x0002 while this word executes.", size=10.8, fill=FAINT)

    # Bit-field strip
    s.text(600, 385, "Instruction word  0x2312", size=12, fill=INK, weight=650)
    s.text(600, 404, "0010 0011 0001 0010", size=13, fill=ACCENT, family=MONO)
    bits = f"{0x2312:016b}"
    cell_w, gap = 43, 2
    x0 = 600
    groups = [(0, 4, "opcode", "0010 = ADD", ACCENT_SOFT, ACCENT),
              (4, 8, "rd", "R3 = 0011", SOFT, RULE),
              (8, 12, "rs1", "R1 = 0001", SOFT, RULE),
              (12, 16, "rs2", "R2 = 0010", SOFT, RULE)]
    for i, bit in enumerate(bits):
        group = next(g for g in groups if g[0] <= i < g[1])
        x = x0 + i * (cell_w + gap)
        s.rect(x, 424, cell_w, 38, fill=group[4], stroke=group[5], rx=4, sw=1)
        s.text(x + cell_w / 2, 449, bit, size=15, fill=INK, weight=650,
               anchor="middle", family=MONO)
    for start, end, name, value, _, color in groups:
        left = x0 + start * (cell_w + gap)
        width = (end - start) * (cell_w + gap) - gap
        s.line(left, 468, left + width, 468, color, 1.2)
        s.text(left, 486, name.upper(), size=9.5, fill=color, weight=700, spacing=1.2)
        s.text(left, 502, value, size=10.5, fill=INK, family=MONO)
    s.text(600, 532, "Bit 15 is the most significant bit. Registers are 4-bit fields.",
           size=10.5, fill=FAINT)

    # Stage-by-stage table
    rows = [
        ("Fetch", "imem[0x0002] returns 0x2312 in the same cycle."),
        ("Decode", "opcode 0010 = ADD; rd=R3, rs1=R1, rs2=R2."),
        ("Read", "Port A returns R1=5; port B returns R2=3."),
        ("Execute", "5 + 3 = 8; flags become Z=0 N=0 C=0 V=0."),
        ("Memory", "No access: ADD is neither LOAD nor STORE."),
        ("Write back", "R3 <- 8 at the edge; PC becomes 0x0003."),
    ]
    s.text(64, 590, "What actually happens", size=12, fill=INK, weight=650)
    y = 612
    for i, (stage, value) in enumerate(rows):
        if i % 2 == 0:
            s.rect(64, y - 18, 780, 40, fill=SOFTER, stroke="none", rx=4)
        s.text(82, y + 6, stage, size=11, fill=MUTED, weight=600, family=MONO)
        s.text(190, y + 6, value, size=11.5, fill=CHARCOAL)
        y += 46

    # Architectural state
    s.rect(890, 580, 545, 330, fill=PANEL, stroke=RULE, rx=10)
    s.text(912, 612, "Architectural state", size=13, fill=INK, weight=650)
    s.text(912, 636, "Before ADD", size=10.5, fill=FAINT, weight=600, spacing=1)
    s.text(1170, 636, "After ADD", size=10.5, fill=ACCENT, weight=600, spacing=1)
    state_rows = [("PC", "0002", "0003"), ("R1", "0005", "0005"),
                  ("R2", "0003", "0003"), ("R3", "0000", "0008"),
                  ("ZNVC", "0000", "0000")]
    yy = 662
    for name, before, after in state_rows:
        s.text(912, yy, name, size=11.5, fill=INK, weight=600, family=MONO)
        s.text(1000, yy, before, size=11.5, fill=MUTED, family=MONO)
        s.text(1170, yy, after, size=11.5, fill=ACCENT, weight=650, family=MONO)
        yy += 27

    s.text(912, 812, "PC progression", size=10.5, fill=FAINT, weight=600, spacing=1)
    px = 912
    for value in range(4):
        fill = ACCENT_SOFT if value == 2 else PANEL
        stroke = ACCENT if value == 2 else RULE
        s.rect(px, 824, 62, 38, fill=fill, stroke=stroke, rx=5)
        s.text(px + 31, 849, f"{value:X}", size=13, fill=INK if value != 2 else ACCENT,
               weight=700, anchor="middle", family=MONO)
        if value < 3:
            s.arrow([(px + 64, 843), (px + 85, 843)], kind="muted", sw=1.2)
        px += 86
    s.text(912, 888, "2 = executing ADD   ·   3 = next word (HALT)", size=10, fill=FAINT)

    s.save(os.path.join(DIAGRAM_DIR, "04-instruction-execution.svg"))


# ==========================================================================
# 05 — Instruction set overview
# ==========================================================================
def category_panel(s, x, y, w, h, title, note, rows):
    s.rect(x, y, w, h, fill=PANEL, stroke=RULE, rx=10)
    s.text(x + 18, y + 28, title, size=13.5, fill=INK, weight=650)
    s.text(x + 18, y + 46, note, size=10, fill=FAINT)
    s.line(x + 18, y + 58, x + w - 18, y + 58, RULE, 1)
    yy = y + 82
    for mnemonic, desc, example in rows:
        s.text(x + 18, yy, mnemonic, size=12.5, fill=INK, weight=700, family=MONO)
        s.text(x + 92, yy, desc, size=10.2, fill=MUTED)
        s.text(x + 92, yy + 18, example, size=10.2, fill=ACCENT, family=MONO)
        yy += 58


def diagram_05():
    s = SVG(1500, 1040,
            "DUSTIN-16 instruction set overview",
            "All 24 documented DUSTIN-16 instructions grouped by purpose, with a short explanation "
            "and an assembly example for each category.",
            "Diagram 05 / 10", "The instruction set, grouped by purpose",
            "24 real mnemonics, plus MOV as an ISA-defined alias for OR rd, rs, rs.")

    s.text(64, 182, "Every instruction is exactly 16 bits and one word. "
                     "There are no hidden pseudo-instructions except MOV.",
           size=11.5, fill=MUTED)

    y1 = 210
    category_panel(s, 64, y1, 330, 330, "Arithmetic", "integer add and subtract", [
        ("ADD", "add two registers", "ADD R3, R1, R2"),
        ("SUB", "subtract registers", "SUB R4, R1, R2"),
        ("ADDI", "add signed 4-bit immediate", "ADDI R1, R1, -1"),
    ])
    category_panel(s, 414, y1, 330, 330, "Logical", "bitwise operations", [
        ("AND", "bitwise AND", "AND R5, R1, R2"),
        ("OR", "bitwise OR", "OR  R6, R1, R2"),
        ("XOR", "bitwise XOR", "XOR R7, R1, R2"),
        ("NOT", "invert every bit", "NOT R8, R1"),
    ])
    category_panel(s, 764, y1, 330, 330, "Data movement", "move values into registers", [
        ("MOVI", "load 0..255, zero-extended", "MOVI R1, 190"),
        ("MOV", "copy register (pseudo)", "MOV R3, R1"),
    ])
    category_panel(s, 1114, y1, 330, 330, "Memory", "word-addressed loads and stores", [
        ("LOAD", "read word at base+offset", "LOAD R3, R2, 4"),
        ("STORE", "write word at base+offset", "STORE R1, R2, 4"),
    ])

    # Branching panel spans two columns on the second row
    y2 = 560
    s.rect(64, y2, 680, 340, fill=PANEL, stroke=RULE, rx=10)
    s.text(82, y2 + 28, "Branching", size=13.5, fill=INK, weight=650)
    s.text(82, y2 + 46, "nine conditions, PC-relative, offset in words", size=10, fill=FAINT)
    s.line(82, y2 + 58, 726, y2 + 58, RULE, 1)
    conds = [("BEQ", "label", "Z=1"), ("BNE", "label", "Z=0"),
             ("BMI", "label", "N=1"), ("BPL", "label", "N=0"),
             ("BCS", "label", "C=1"), ("BCC", "label", "C=0"),
             ("BVS", "label", "V=1"), ("BVC", "label", "V=0"),
             ("JMP", "-4", "always")]
    for i, (name, example, rule) in enumerate(conds):
        col, row = divmod(i, 3)
        x = 82 + col * 220
        yy = y2 + 90 + row * 42
        s.text(x, yy, name, size=12.5, fill=INK, weight=700, family=MONO)
        s.text(x + 52, yy, example, size=9.5, fill=CHARCOAL, family=MONO)
        s.text(x + 122, yy, rule, size=9.5, fill=FAINT, family=MONO)
    s.text(82, y2 + 238, "BEQ target        ; target = PC + sign_extend(offset8)",
           size=10.5, fill=ACCENT, family=MONO)
    s.text(82, y2 + 258, "JMP -4            ; unconditional, offset in words",
           size=10.5, fill=ACCENT, family=MONO)
    s.text(82, y2 + 286, "Branches read existing flags; they never modify them.",
           size=10.2, fill=FAINT)

    category_panel(s, 764, y2, 330, 340, "Subroutines", "register-target control transfer", [
        ("CALL", "save PC+1 in R15, jump", "CALL R2"),
        ("RET", "jump to address in R15", "RET"),
        ("JMP_R", "jump to any register", "JMP_R R5"),
    ])
    category_panel(s, 1114, y2, 330, 340, "Processor control", "start and stop", [
        ("NOP", "do nothing, advance PC", "NOP"),
        ("HALT", "stop fetching; PC held", "HALT"),
    ])
    s.text(1132, y2 + 286, "Reserved encodings stop the", size=10, fill=FAINT)
    s.text(1132, y2 + 302, "CPU with illegal status.", size=10, fill=FAINT)

    s.rect(64, 930, 1380, 48, fill=SOFTER, stroke=RULE, rx=8)
    s.text(84, 960, "Instruction formats:  R (registers)  ·  I (ADDI)  ·  I' (MOVI)  ·  "
                     "M (LOAD/STORE)  ·  B (branch)  ·  S (SPECIAL)",
           size=10.8, fill=MUTED)

    s.save(os.path.join(DIAGRAM_DIR, "05-instruction-set.svg"))


# ==========================================================================
# 06 — Memory
# ==========================================================================
def diagram_06():
    s = SVG(1450, 1000,
            "How DUSTIN-16 memory works",
            "Instruction memory supplies the current word to the CPU; data memory holds LOAD and "
            "STORE values. Each contains 65,536 16-bit words, addressed by word index.",
            "Diagram 06 / 10", "Two memories, one word-addressed space",
            "Addresses are word indices: 0x0020 means the 32nd 16-bit word, not byte 32.")

    # Instruction memory
    s.rect(64, 182, 600, 352, fill=PANEL, stroke=RULE, rx=10)
    s.text(84, 212, "Instruction memory", size=14, fill=INK, weight=650)
    s.text(84, 230, "read-only program image · zero-cycle read", size=10.2, fill=FAINT)
    s.rect(470, 196, 170, 34, fill=ACCENT_SOFT, stroke=ACCENT, rx=5)
    s.text(555, 218, "PC = 0x0002", size=10.5, fill=ACCENT, weight=650,
           anchor="middle", family=MONO)
    rows = [("0x0000", "9105", "MOVI R1, 5"),
            ("0x0001", "9203", "MOVI R2, 3"),
            ("0x0002", "2312", "ADD  R3, R1, R2"),
            ("0x0003", "1000", "HALT")]
    yy = 254
    for i, (addr, word, asm) in enumerate(rows):
        if i == 2:
            s.rect(76, yy - 18, 576, 34, fill=ACCENT_SOFT, stroke="none", rx=4)
        s.text(88, yy + 4, addr, size=11, fill=MUTED, family=MONO)
        s.text(188, yy + 4, word, size=11.5, fill=INK, weight=650, family=MONO)
        s.text(280, yy + 4, asm, size=11, fill=CHARCOAL, family=MONO)
        yy += 40
    s.text(84, 430, "The PC is a word index. The selected word is the instruction",
           size=10.5, fill=FAINT)
    s.text(84, 447, "for this cycle; there is no byte offset.", size=10.5, fill=FAINT)
    s.text(84, 480, "65,536 words × 16 bits = 128 KiB per memory.", size=11, fill=MUTED)
    s.arrow([(620, 230), (620, 312)], kind="accent", dash="4 4", sw=1.3)

    # Data memory
    s.rect(710, 182, 676, 352, fill=PANEL, stroke=RULE, rx=10)
    s.text(730, 212, "Data memory", size=14, fill=INK, weight=650)
    s.text(730, 230, "read/write · read 0 cycles · write 1 cycle", size=10.2, fill=FAINT)
    s.text(730, 270, "address", size=9.5, fill=FAINT, weight=600, spacing=1)
    s.text(850, 270, "before", size=9.5, fill=FAINT, weight=600, spacing=1)
    s.text(970, 270, "after STORE", size=9.5, fill=ACCENT, weight=600, spacing=1)
    mem_rows = [("0x001E", "0000", "0000"), ("0x001F", "0000", "0000"),
                ("0x0020", "0000", "00BE"), ("0x0021", "0000", "0000")]
    yy = 300
    for addr, before, after in mem_rows:
        if addr == "0x0020":
            s.rect(720, yy - 18, 646, 34, fill=ACCENT_SOFT, stroke="none", rx=4)
        s.text(732, yy + 4, addr, size=11, fill=MUTED, family=MONO)
        s.text(850, yy + 4, before, size=11, fill=MUTED, family=MONO)
        s.text(970, yy + 4, after, size=11.5,
               fill=ACCENT if addr == "0x0020" else MUTED,
               weight=650 if addr == "0x0020" else 400, family=MONO)
        yy += 40
    s.text(730, 486, "Word 0x0020 holds decimal 190 (0x00BE) after the STORE.",
           size=10.5, fill=FAINT)

    # STORE card
    s.rect(64, 570, 650, 280, fill=PANEL, stroke=RULE, rx=10)
    s.text(84, 602, "STORE  R1, R2, 0", size=15, fill=INK, weight=700, family=MONO)
    s.text(84, 624, "Write the word in R1 to memory.", size=11, fill=MUTED)
    s.text(84, 654, "R2 base", size=10.5, fill=INK, weight=600)
    s.text(210, 654, "= 32  (0x0020)", size=11, fill=CHARCOAL, family=MONO)
    s.text(84, 680, "offset4", size=10.5, fill=INK, weight=600)
    s.text(210, 680, "= 0  -> sign-extended 0", size=11, fill=CHARCOAL, family=MONO)
    s.text(84, 706, "data R1", size=10.5, fill=INK, weight=600)
    s.text(210, 706, "= 190  (0x00BE)", size=11, fill=CHARCOAL, family=MONO)
    s.text(84, 738, "EA = 32 + 0 = 32", size=12.5, fill=ACCENT, weight=650, family=MONO)
    s.text(84, 764, "memory[32] <- 190", size=12.5, fill=ACCENT, weight=650, family=MONO)
    s.text(84, 800, "STORE does not change any register or flag.", size=10.3, fill=FAINT)

    # LOAD card
    s.rect(736, 570, 650, 280, fill=PANEL, stroke=RULE, rx=10)
    s.text(756, 602, "LOAD  R3, R2, 0", size=15, fill=INK, weight=700, family=MONO)
    s.text(756, 624, "Read a word from memory into a register.", size=11, fill=MUTED)
    s.text(756, 654, "R2 base", size=10.5, fill=INK, weight=600)
    s.text(882, 654, "= 32  (0x0020)", size=11, fill=CHARCOAL, family=MONO)
    s.text(756, 680, "offset4", size=10.5, fill=INK, weight=600)
    s.text(882, 680, "= 0  -> sign-extended 0", size=11, fill=CHARCOAL, family=MONO)
    s.text(756, 706, "EA", size=10.5, fill=INK, weight=600)
    s.text(882, 706, "= 32", size=11, fill=CHARCOAL, family=MONO)
    s.text(756, 738, "R3 <- memory[32]", size=12.5, fill=ACCENT, weight=650, family=MONO)
    s.text(756, 764, "R3 = 190  (0x00BE)", size=12.5, fill=ACCENT, weight=650, family=MONO)
    s.text(756, 800, "LOAD does not change any flag.", size=10.3, fill=FAINT)

    # Effective address strip
    s.rect(64, 870, 1322, 82, fill=SOFTER, stroke=RULE, rx=8)
    s.text(84, 900, "Effective address:  EA = (base + sign_extend(offset4)) mod 65536",
           size=12.5, fill=INK, weight=650, family=MONO)
    s.text(84, 926, "offset4 is a signed word offset in -8..+7. There is no byte addressing, "
                     "no auto-increment and no indexed mode.",
           size=10.5, fill=MUTED)
    s.text(84, 942, "Assembly syntax is three operands: LOAD rd, base, offset4. "
                     "The notation memory[base + offset] is explanatory only.",
           size=10, fill=FAINT)

    s.save(os.path.join(DIAGRAM_DIR, "06-memory-architecture.svg"))


# ==========================================================================
# 07 — Branching, CALL and RET
# ==========================================================================
def trace_chips(s, x, y, sequence, skipped_after=None, notes=None):
    w, gap = 46, 14
    positions = {}
    for i, pc in enumerate(sequence):
        cx = x + i * (w + gap)
        positions[i] = cx
        s.rect(cx, y, w, 34, fill=PANEL, stroke=RULE, rx=5)
        s.text(cx + w / 2, y + 22, f"{pc:X}", size=12, fill=INK, weight=700,
               anchor="middle", family=MONO)
        if i < len(sequence) - 1:
            s.arrow([(cx + w, y + 17), (cx + w + gap, y + 17)], kind="muted", sw=1.2)
    if skipped_after is not None and skipped_after < len(sequence) - 1:
        i = skipped_after
        left = positions[i] + w
        right = positions[i + 1]
        s.tag((left + right) / 2, y - 9, skipped_after and "skips one word" or "",
              size=9, fill=FAINT, bg=BG)
    if notes:
        for index, value in notes:
            s.tag(positions[index] + w / 2, y + 52, value, size=9, fill=ACCENT, bg=BG)


def diagram_07():
    s = SVG(1500, 920,
            "Branching, CALL and RET in DUSTIN-16",
            "How the program counter advances sequentially, redirects for a conditional branch, "
            "jumps through a register, and returns from a subroutine using R15.",
            "Diagram 07 / 10", "Changing the flow of execution",
            "Sequential execution increments PC by one word. Control flow overwrites it.")

    panels = [
        (64, "Sequential", "PC + 1 each cycle",
         ["0  MOVI R1, 5", "1  MOVI R2, 3", "2  ADD  R3, R1, R2", "3  HALT"],
         [0, 1, 2, 3], None, "PC stops on HALT"),
        (524, "Conditional branch", "BEQ skips one word when Z=1",
         ["0  MOVI R1, 5", "1  MOVI R2, 5", "2  SUB  R0, R1, R2", "3  BEQ  +2",
          "4  MOVI R3, 99", "5  MOVI R3, 7", "6  HALT"],
         [0, 1, 2, 3, 5, 6], 3, "R3 = 7; word 4 never runs"),
        (984, "CALL and RET", "R15 saves the return address",
         ["0  MOVI R2, 4", "1  CALL R2", "2  HALT", "3  NOP", "4  MOVI R3, 42", "5  RET"],
         [0, 1, 4, 5, 2], None, "R15 = 2; resumes at 2"),
    ]
    for x, title, subtitle, lines, sequence, skipped, note in panels:
        s.rect(x, 190, 440, 390, fill=PANEL, stroke=RULE, rx=10)
        s.text(x + 20, 222, title, size=14, fill=INK, weight=650)
        s.text(x + 20, 241, subtitle, size=10.2, fill=FAINT)
        s.line(x + 20, 253, x + 420, 253, RULE, 1)
        s.code(x + 18, 266, 404, lines, size=10.2, leading=17)
        s.text(x + 20, 438, "PC execution order", size=9.5, fill=FAINT, weight=600, spacing=1)
        trace_chips(s, x + 22, 452, sequence, skipped_after=skipped)
        s.text(x + 20, 512, note, size=10, fill=ACCENT if "R3" in note or "R15" in note else FAINT)
        if title == "Conditional branch":
            s.text(x + 20, 540, "Flags from SUB: Z=1. BEQ is taken.", size=9.8, fill=FAINT)
        if title == "CALL and RET":
            s.text(x + 20, 540, "CALL writes PC+1 into R15, then jumps.", size=9.8, fill=FAINT)

    # Semantics strip
    s.rect(64, 610, 650, 220, fill=SOFTER, stroke=RULE, rx=9)
    s.text(84, 642, "Branch target", size=13, fill=INK, weight=650)
    s.text(84, 670, "target = PC_of_branch + sign_extend(offset8)", size=12, fill=ACCENT, family=MONO)
    s.text(84, 696, "offset8 is signed, measured in words, range -128..+127.", size=10.5, fill=MUTED)
    s.text(84, 722, "BEQ at PC 3 with offset +2 -> target 5", size=10.5, fill=CHARCOAL, family=MONO)
    s.text(84, 744, "Encoding: E002  (cond=0000, offset=00000010)", size=10.5, fill=CHARCOAL, family=MONO)
    s.text(84, 774, "JMP is condition 1000: always taken. JMP_R uses a register.", size=10.2, fill=FAINT)
    s.text(84, 798, "Branches read Z/N/C/V; they never write flags.", size=10.2, fill=FAINT)

    s.rect(736, 610, 700, 220, fill=SOFTER, stroke=RULE, rx=9)
    s.text(756, 642, "Subroutine link", size=13, fill=INK, weight=650)
    s.text(756, 670, "CALL Rs:   R15 <- PC + 1;  PC <- Rs", size=11.5, fill=ACCENT, family=MONO)
    s.text(756, 694, "RET:       PC <- R15", size=11.5, fill=ACCENT, family=MONO)
    s.text(756, 718, "JMP_R Rs:  PC <- Rs  (no link write)", size=11.5, fill=CHARCOAL, family=MONO)
    s.text(756, 748, "In the example: CALL at PC 1 writes R15 = 2,", size=10.5, fill=MUTED)
    s.text(756, 768, "jumps to 4, runs the subroutine, and RET returns to 2.", size=10.5, fill=MUTED)
    s.text(756, 798, "R15 is a software convention. Nested calls must save it themselves.", size=10, fill=FAINT)

    s.save(os.path.join(DIAGRAM_DIR, "07-control-flow.svg"))


# ==========================================================================
# 08 — Assembler
# ==========================================================================
def diagram_08():
    s = SVG(1500, 940,
            "From assembly source to running machine code",
            "The Rust assembler parses DUSTIN-16 assembly, resolves labels in a first pass, "
            "encodes 16-bit words in a second pass, and emits a hexadecimal memory image.",
            "Diagram 08 / 10", "From assembly to machine code",
            "Two passes: labels first, encodings second. Every instruction becomes one 16-bit word.")

    stages = [
        ("Assembly", "human-readable", "MOVI / ADD / BNE"),
        ("Parse", "tokens, operands,", "comments, errors"),
        ("Labels", "pass 1 records word", "addresses"),
        ("Encode", "pass 2 emits 16-bit", "machine words"),
        ("Hex image", "@origin + words", "$readmemh format"),
        ("Instruction", "memory is loaded", "with the image"),
        ("CPU", "fetches and executes", "the program"),
    ]
    x = 64
    for i, (title, l1, l2) in enumerate(stages):
        s.rect(x, 180, 180, 88, fill=ACCENT_SOFT if i in (0, 4) else PANEL,
               stroke=ACCENT if i in (0, 4) else RULE, rx=8)
        s.text(x + 14, 205, title, size=11.5, fill=INK, weight=650)
        s.text(x + 14, 228, l1, size=9.2, fill=MUTED)
        s.text(x + 14, 243, l2, size=9.2, fill=MUTED)
        if i < len(stages) - 1:
            s.arrow([(x + 180, 224), (x + 200, 224)], kind="muted", sw=1.2)
        x += 200

    # Source
    s.text(64, 320, "Assembly source  ·  programs/09_example_loop.asm", size=11.5,
           fill=INK, weight=650)
    s.code(64, 334, 600, [
        "        MOVI R1, 3",
        "        MOVI R3, 0",
        "loop:",
        "        ADDI R3, R3, 1",
        "        ADDI R1, R1, -1",
        "        BNE  loop",
        "        HALT",
    ], size=11.2, leading=22, numbers=True, highlights=(2,))
    s.text(64, 535, "`loop` is a label: it names a word address, not an instruction.",
           size=10.3, fill=FAINT)

    # Pass 1
    s.rect(700, 320, 764, 128, fill=PANEL, stroke=RULE, rx=9)
    s.text(720, 350, "Pass 1  ·  resolve labels", size=12.5, fill=INK, weight=650)
    s.text(720, 372, "Labels do not consume a word; they take the address of the next word.",
           size=9.8, fill=FAINT)
    s.text(720, 402, "label", size=9.5, fill=FAINT, weight=600, spacing=1)
    s.text(840, 402, "word address", size=9.5, fill=FAINT, weight=600, spacing=1)
    s.text(720, 426, "loop", size=11.5, fill=INK, weight=650, family=MONO)
    s.text(840, 426, "0x0002", size=11.5, fill=ACCENT, weight=650, family=MONO)

    # Pass 2
    s.rect(700, 466, 764, 170, fill=PANEL, stroke=RULE, rx=9)
    s.text(720, 496, "Pass 2  ·  encode BNE at PC 0x0004", size=12.5, fill=INK, weight=650)
    s.text(720, 522, "offset = target - PC = 2 - 4 = -2", size=10.5, fill=CHARCOAL, family=MONO)
    s.text(720, 544, "cond = 0001 (BNE), offset8 = 11111110 (-2)", size=10.5, fill=CHARCOAL, family=MONO)
    s.text(720, 572, "1110 0001 1111 1110", size=14, fill=ACCENT, weight=650, family=MONO)
    s.text(720, 604, "0xE1FE", size=22, fill=INK, weight=750, family=MONO)
    s.text(880, 602, "branch back to word 2", size=10.5, fill=MUTED)

    # CLI and image
    s.rect(64, 640, 1400, 60, fill=SOFTER, stroke=RULE, rx=8)
    s.text(84, 666, "$ dustin16-as programs/09_example_loop.asm -f mem -o build/programs/09_example_loop.hex",
           size=11.2, fill=INK, family=MONO)
    s.text(84, 688, "writes: @0000 · 9103 · 9300 · 8331 · 811F · E1FE · 1000",
           size=10, fill=ACCENT, family=MONO)

    s.rect(64, 720, 1400, 110, fill=PANEL, stroke=RULE, rx=9)
    s.text(84, 750, "Why two passes?", size=12, fill=INK, weight=650)
    s.text(84, 774, "A branch can name a label defined later in the file. Pass 1 learns every label address; "
                     "pass 2 can then compute a valid signed displacement.",
           size=10.8, fill=MUTED)
    s.text(84, 800, "Undefined labels, duplicate labels, out-of-range immediates and out-of-range branch "
                     "displacements are reported with the source line number.",
           size=10.8, fill=FAINT)

    s.save(os.path.join(DIAGRAM_DIR, "08-assembler-workflow.svg"))


# ==========================================================================
# 09 — Verification
# ==========================================================================
def diagram_09():
    s = SVG(1500, 1000,
            "How we know the CPU works",
            "The same program image runs on the RTL CPU and on an independent Python reference model; "
            "per-instruction architectural state and final memory writes are compared field by field.",
            "Diagram 09 / 10", "Two independent executions, one comparison",
            "The reference model reimplements ISA v0.1 in Python. It shares no logic with the RTL.")

    # Program source
    s.rect(64, 230, 200, 130, fill=ACCENT_SOFT, stroke=ACCENT, rx=9)
    s.text(84, 262, "Program image", size=13, fill=INK, weight=650)
    s.text(84, 286, "one assembled", size=10.2, fill=MUTED)
    s.text(84, 302, "16-bit hex file", size=10.2, fill=MUTED)
    s.text(84, 330, "same input to", size=10.2, fill=MUTED)
    s.text(84, 346, "both lanes", size=10.2, fill=MUTED)

    # RTL lane
    s.rect(330, 190, 230, 90, fill=PANEL, stroke=RULE, rx=9)
    s.text(350, 220, "RTL CPU", size=13, fill=INK, weight=650)
    s.text(350, 243, "SystemVerilog, single cycle", size=9.8, fill=MUTED)
    s.text(350, 260, "tb_program +TRACE", size=9.8, fill=FAINT, family=MONO)

    s.rect(620, 190, 240, 90, fill=PANEL, stroke=RULE, rx=9)
    s.text(640, 220, "Observed trace", size=13, fill=INK, weight=650)
    s.text(640, 243, "PC, flags, R0-R15", size=9.8, fill=MUTED)
    s.text(640, 260, "after every instruction", size=9.8, fill=FAINT)

    # Python lane
    s.rect(330, 360, 230, 90, fill=PANEL, stroke=RULE, rx=9)
    s.text(350, 390, "Python model", size=13, fill=INK, weight=650)
    s.text(350, 413, "independent ISA implementation", size=9.2, fill=MUTED)
    s.text(350, 430, "tools/refmodel", size=9.2, fill=FAINT, family=MONO)

    s.rect(620, 360, 240, 90, fill=PANEL, stroke=RULE, rx=9)
    s.text(640, 390, "Expected trace", size=13, fill=INK, weight=650)
    s.text(640, 413, "PC, flags, R0-R15", size=9.8, fill=MUTED)
    s.text(640, 430, "after every instruction", size=9.8, fill=FAINT)

    s.arrow([(264, 280), (300, 280), (300, 235), (330, 235)], kind="accent")
    s.arrow([(264, 310), (300, 310), (300, 405), (330, 405)], kind="accent")
    s.arrow([(560, 235), (620, 235)], kind="accent")
    s.arrow([(560, 405), (620, 405)], kind="accent")

    # Compare
    s.rect(900, 250, 300, 170, fill=PANEL, stroke=INK, rx=9, sw=1.5)
    s.text(920, 282, "Field-by-field compare", size=13, fill=INK, weight=650)
    s.text(920, 308, "first divergent instruction", size=9.8, fill=MUTED)
    s.text(920, 324, "PC · ZNVC · 16 registers", size=9.8, fill=MUTED)
    s.text(920, 340, "final memory writes", size=9.8, fill=MUTED)
    s.text(920, 356, "halted / illegal / cycles", size=9.8, fill=MUTED)
    s.text(920, 386, "reports the exact word", size=9.5, fill=FAINT)
    s.text(920, 401, "and differing field", size=9.5, fill=FAINT)

    s.arrow([(860, 235), (880, 235), (880, 300), (900, 300)], kind="ink")
    s.arrow([(860, 405), (880, 405), (880, 370), (900, 370)], kind="ink")

    s.rect(1250, 270, 190, 130, fill=ACCENT_SOFT, stroke=ACCENT, rx=9, sw=1.6)
    s.text(1345, 318, "PASS", size=26, fill=ACCENT, weight=750, anchor="middle", spacing=1)
    s.text(1345, 344, "or first mismatch", size=9.8, fill=MUTED, anchor="middle")
    s.text(1345, 362, "with instruction", size=9.8, fill=MUTED, anchor="middle")
    s.arrow([(1200, 335), (1250, 335)], kind="ink")

    s.text(64, 478, "If any step differs, the runner stops at that instruction; it does not hide errors in a "
                     "final-register-only check.", size=10.5, fill=FAINT)

    # What is compared
    s.rect(64, 510, 620, 390, fill=PANEL, stroke=RULE, rx=9)
    s.text(84, 542, "What is checked", size=13, fill=INK, weight=650)
    checks = [
        "PC after every retired instruction",
        "Z, N, C and V flags after every instruction",
        "all 16 registers after every instruction",
        "every data-memory write, in order",
        "final halted / illegal status and cycle count",
    ]
    yy = 574
    for item in checks:
        s.add(f'<circle cx="88" cy="{yy - 4}" r="2.6" fill="{ACCENT}"/>')
        s.text(100, yy, item, size=11.2, fill=CHARCOAL)
        yy += 27
    s.text(84, 736, "Failure output (format)", size=10, fill=FAINT, weight=600, spacing=1)
    s.code(84, 748, 580, [
        "first divergence at step 4:",
        "PC 0007: F450 CALL r5;",
        "r15 0008 != 0009",
    ], size=9.8, leading=16)

    # Gates
    s.rect(720, 510, 716, 390, fill=PANEL, stroke=RULE, rx=9)
    s.text(740, 542, "Verification gates", size=13, fill=INK, weight=650)
    s.text(740, 563, "latest full regression: every gate passed", size=9.8, fill=ACCENT)

    gate_rows = [
        ("Unit testbenches", "adder 512 · 16-bit 1012 · ALU 6031 · regfile 4056"),
        ("Control path", "decoder 528 · immediate 526 · branch 528 · control 20"),
        ("PC and fetch", "PC 209 · incrementer 507 · next-PC 515 · fetch 515"),
        ("Memory subsystem", "13 checks: image, latency, writes, reset, read-enable"),
        ("Directed programs", "18 images matched against the Python model"),
        ("Random programs", "50 seeded programs matched against the model"),
        ("Assembler", "16 unit + 7 CLI integration tests"),
        ("Model and ISA", "23 model unit tests · 96 ISA consistency checks"),
        ("Static gates", "lint: Icarus, Yosys, py_compile, clippy; synth: Yosys check"),
    ]
    yy = 592
    for name, detail in gate_rows:
        s.text(740, yy, name, size=10.5, fill=INK, weight=600)
        s.text(900, yy, detail, size=9.6, fill=MUTED)
        yy += 30

    s.save(os.path.join(DIAGRAM_DIR, "09-verification-architecture.svg"))


# ==========================================================================
# 10 — Single-cycle vs planned pipeline
# ==========================================================================
def diagram_10():
    s = SVG(1500, 1000,
            "Single-cycle now, five-stage pipeline later",
            "Comparison of the implemented single-cycle DUSTIN-16 CPU with a planned five-stage "
            "pipeline. The pipeline is not implemented and has no measured performance.",
            "Diagram 10 / 10", "Current architecture vs planned pipeline",
            "Only the left side exists in RTL today. The right side is a development plan.")

    # Current
    s.rect(64, 190, 640, 310, fill=PANEL, stroke=RULE, rx=10)
    s.text(84, 220, "Current: single-cycle CPU", size=14, fill=INK, weight=650)
    s.text(84, 239, "implemented and verified", size=10, fill=ACCENT, weight=600)
    s.text(84, 272, "Clock", size=9.5, fill=FAINT, weight=600, spacing=1)
    s.line(84, 290, 670, 290, RULE, 1.2)
    for cx in (110, 290, 470, 650):
        s.line(cx, 284, cx, 296, INK, 1.3)
    # Three instructions, each one clock wide
    for i in range(3):
        x = 110 + i * 180
        s.rect(x, 312, 170, 62, fill=SOFTER, stroke=RULE, rx=6)
        s.text(x + 12, 334, f"instruction {i + 1}", size=10.5, fill=INK, weight=600)
        s.text(x + 12, 352, "fetch · decode · read", size=8.8, fill=MUTED)
        s.text(x + 12, 366, "execute · memory · write", size=8.8, fill=MUTED)
    s.text(84, 400, "One instruction occupies the whole datapath for one clock.", size=10.5, fill=MUTED)
    s.text(84, 420, "No pipeline registers. No hazards to resolve.", size=10.5, fill=MUTED)
    s.tag(500, 455, "1 instruction in flight", size=10.5, fill=INK, bg=SOFTER)
    s.text(84, 480, "This is what the RTL and every test in this repository execute.", size=10, fill=FAINT)

    # Planned
    s.rect(736, 190, 700, 310, fill=PANEL, stroke=RULE, rx=10, dash="6 5")
    s.text(756, 220, "Planned: five-stage pipeline", size=14, fill=INK, weight=650)
    s.rect(1050, 202, 110, 24, fill=BG, stroke=FAINT, rx=4, dash="3 3")
    s.text(1105, 218, "PLANNED", size=9, fill=MUTED, weight=700, anchor="middle", spacing=1.2)
    s.text(756, 239, "not implemented; no measured performance", size=9.8, fill=FAINT)

    stage_names = [("IF", "fetch"), ("ID", "decode"), ("EX", "execute"),
                   ("MEM", "memory"), ("WB", "write back")]
    for i, (abbr, name) in enumerate(stage_names):
        x = 756 + i * 132
        s.rect(x, 258, 118, 40, fill=SOFTER, stroke=RULE, rx=5)
        s.text(x + 10, 276, abbr, size=11, fill=INK, weight=700, family=MONO)
        s.text(x + 10, 291, name, size=8.5, fill=MUTED)

    # Pipeline grid
    gx, gy = 780, 330
    cw, ch = 62, 24
    for c in range(8):
        s.text(gx + c * cw + cw / 2, gy - 6, f"{c + 1}", size=8.5, fill=FAINT, anchor="middle")
    for instr in range(5):
        for cycle in range(8):
            stage = cycle - instr
            if 0 <= stage < 5:
                x = gx + cycle * cw
                y = gy + instr * ch
                s.rect(x, y, cw - 2, ch - 2, fill=ACCENT_SOFT if stage == 2 else SOFTER,
                       stroke=RULE, rx=3, sw=0.8)
                s.text(x + (cw - 2) / 2, y + 16, stage_names[stage][0], size=8.5,
                       fill=ACCENT if stage == 2 else CHARCOAL, weight=650,
                       anchor="middle", family=MONO)
    s.text(756, 470, "After the fill phase, five instructions overlap.", size=9.8, fill=MUTED)
    s.text(756, 486, "Each stage works on a different instruction.", size=9.8, fill=MUTED)

    # Stage table
    s.rect(64, 530, 640, 330, fill=PANEL, stroke=RULE, rx=10)
    s.text(84, 562, "What each pipeline stage would do", size=13, fill=INK, weight=650)
    stage_rows = [
        ("IF", "fetch the word at PC; PC+1"),
        ("ID", "decode fields, read registers"),
        ("EX", "ALU operation, branch decision"),
        ("MEM", "LOAD / STORE data memory"),
        ("WB", "write register or link value"),
    ]
    yy = 598
    for abbr, desc in stage_rows:
        s.rect(84, yy - 17, 36, 22, fill=SOFTER, stroke=RULE, rx=4)
        s.text(102, yy, abbr, size=9.5, fill=INK, weight=700, anchor="middle", family=MONO)
        s.text(136, yy, desc, size=11, fill=CHARCOAL)
        yy += 45
    s.text(84, 840, "Each stage would hold its own pipeline register between clocks.",
           size=9.8, fill=FAINT)

    # Hazards
    s.rect(736, 530, 700, 330, fill=PANEL, stroke=RULE, rx=10)
    s.text(756, 562, "Why pipelining adds complexity", size=13, fill=INK, weight=650)
    hazards = [
        ("Data hazard", "the next instruction needs a result still in EX/MEM; forwarding or a stall is required."),
        ("Control hazard", "a branch resolves after younger instructions have entered; fetch must be redirected."),
        ("Structural hazard", "instruction and data memory, or one ALU, may be wanted twice in a cycle."),
        ("Precise state", "HALT, illegal encodings and flags must still retire in order."),
    ]
    yy = 598
    for name, desc in hazards:
        s.text(756, yy, name, size=10.5, fill=INK, weight=600)
        # simple wrap at ~74 chars
        words = desc.split()
        lines, current = [], ""
        for word in words:
            if len(current) + len(word) + 1 > 78:
                lines.append(current)
                current = word
            else:
                current = (current + " " + word).strip()
        if current:
            lines.append(current)
        s.lines(890, yy, lines, size=9.3, leading=13, fill=MUTED)
        yy += 25 + 13 * (len(lines) - 1) + 14

    s.text(756, 824, "No pipelined RTL exists in this repository, and no speedup is claimed.",
           size=10, fill=ACCENT)
    s.text(756, 842, "This diagram is a roadmap, not a description of implemented hardware.",
           size=9.8, fill=FAINT)

    s.save(os.path.join(DIAGRAM_DIR, "10-pipeline-roadmap.svg"))


# ==========================================================================
# Social posters
# ==========================================================================
def poster_a():
    s = SVG(1200, 627, "DUSTIN-16 architecture overview",
            "A 16-bit single-cycle processor with 16 registers, an ALU, control logic, "
            "and instruction and data memories that each hold 65,536 16-bit words.",
            "", "", "", frame=False)
    s.text(64, 78, "DUSTIN-16", size=11, fill=ACCENT, weight=650, spacing=2.6)
    s.text(64, 150, "A 16-bit CPU", size=46, fill=INK, weight=750)
    s.text(64, 200, "built from scratch", size=46, fill=INK, weight=750)
    s.text(64, 240, "A complete single-cycle processor in SystemVerilog,", size=14, fill=MUTED)
    s.text(64, 260, "with its own Rust assembler and Python reference model.", size=14, fill=MUTED)

    specs = [("16", "bits per word"), ("16", "general registers"),
             ("65,536", "words per memory"), ("24", "instructions")]
    for i, (value, label) in enumerate(specs):
        x = 64 + (i % 2) * 220
        y = 320 + (i // 2) * 58
        s.text(x, y, value, size=23, fill=INK, weight=700)
        s.text(x, y + 18, label, size=10, fill=FAINT)

    s.line(64, 455, 520, 455, RULE, 1)
    s.text(64, 480, "One instruction per clock. No pipeline.", size=10.5, fill=MUTED)
    s.text(64, 575, "github.com/dustin04x/dustin-16", size=10, fill=FAINT, family=MONO)

    # Mini architecture on the right
    s.text(580, 84, "THE DATAPATH", size=9.5, fill=FAINT, weight=650, spacing=1.6)
    pc = s.rect(580, 104, 112, 52, fill=ACCENT_SOFT, stroke=ACCENT, rx=6)
    s.text(592, 126, "Program counter", size=10, fill=INK, weight=600)
    s.text(592, 143, "word address", size=8.8, fill=MUTED)
    s.rect(728, 104, 184, 52, fill=PANEL, stroke=RULE, rx=6)
    s.text(740, 126, "Instruction memory", size=10, fill=INK, weight=600)
    s.text(740, 143, "65,536 × 16 bits", size=8.8, fill=MUTED)
    s.arrow([(692, 130), (728, 130)], kind="ink", sw=1.2)

    s.rect(580, 190, 332, 64, fill=PANEL, stroke=RULE, rx=6)
    s.text(592, 214, "Decoder + control unit", size=10.5, fill=INK, weight=600)
    s.text(592, 232, "selects registers, ALU op, memory access, next PC", size=8.6, fill=MUTED)
    s.arrow([(820, 156), (820, 176), (746, 176), (746, 190)], kind="muted", dash="4 4", sw=1.1)

    s.rect(580, 300, 168, 82, fill=PANEL, stroke=RULE, rx=6)
    s.text(592, 324, "Register file", size=10.5, fill=INK, weight=600)
    s.text(592, 342, "16 × 16 bits", size=8.8, fill=MUTED)
    s.text(592, 362, "R14 = SP   R15 = LR", size=8.6, fill=FAINT)
    s.rect(784, 300, 150, 82, fill=PANEL, stroke=RULE, rx=6)
    s.text(796, 324, "ALU", size=10.5, fill=INK, weight=600)
    s.text(796, 342, "ADD · SUB · AND", size=8.6, fill=MUTED)
    s.text(796, 362, "OR · XOR · NOT", size=8.6, fill=MUTED)
    s.rect(970, 300, 166, 82, fill=PANEL, stroke=RULE, rx=6)
    s.text(982, 324, "Data memory", size=10.5, fill=INK, weight=600)
    s.text(982, 342, "LOAD / STORE", size=8.6, fill=MUTED)
    s.text(982, 362, "word-addressed", size=8.6, fill=FAINT)

    s.arrow([(748, 322), (784, 322)], kind="accent", sw=1.4)
    s.arrow([(934, 322), (970, 322)], kind="accent", sw=1.4)
    s.arrow([(692, 254), (692, 286), (622, 286), (622, 300)], kind="muted", dash="4 4", sw=1.1)
    s.arrow([(820, 254), (820, 288), (850, 288), (850, 300)], kind="muted", dash="4 4", sw=1.1)
    s.text(580, 420, "Instruction flow", size=9, fill=INK)
    s.line(580, 426, 596, 426, INK, 1.4)
    s.text(692, 420, "Data flow", size=9, fill=ACCENT)
    s.line(692, 426, 708, 426, ACCENT, 1.4)
    s.text(780, 420, "Control", size=9, fill=MUTED)
    s.line(780, 426, 796, 426, MUTED, 1, "4 3")
    s.text(580, 460, "Flags Z N C V are produced by the ALU", size=9.5, fill=FAINT)
    s.text(580, 476, "and tested by conditional branches.", size=9.5, fill=FAINT)
    s.save(os.path.join(SOCIAL_DIR, "architecture-overview.svg"))


def poster_b():
    s = SVG(1080, 1350, "How a 16-bit CPU executes an instruction",
            "ADD R3, R1, R2 moves through fetch, decode, register read, execute, "
            "memory and writeback in one clock cycle.", "", "", "", frame=False)
    s.text(64, 64, "DUSTIN-16  ·  EXECUTION", size=10, fill=ACCENT, weight=650, spacing=2.2)
    s.text(64, 126, "How one instruction", size=42, fill=INK, weight=750)
    s.text(64, 174, "executes in one clock", size=42, fill=INK, weight=750)
    s.text(64, 210, "Six logical stages, no pipeline. This is the real single-cycle datapath.",
           size=13, fill=MUTED)
    s.line(64, 232, 1016, 232, RULE, 1)

    s.text(64, 258, "THE PROGRAM", size=9.5, fill=FAINT, weight=650, spacing=1.6)
    s.code(64, 270, 950, [
        "MOVI R1, 5",
        "MOVI R2, 3",
        "ADD  R3, R1, R2",
        "HALT",
    ], size=16, leading=30, highlights=(2,))

    s.text(64, 430, "ENCODED AS 0x2312", size=9.5, fill=FAINT, weight=650, spacing=1.6)
    bits = f"{0x2312:016b}"
    x0, cw, gap = 64, 56, 3
    for i, bit in enumerate(bits):
        accent = i < 4
        s.rect(x0 + i * (cw + gap), 446, cw, 38,
               fill=ACCENT_SOFT if accent else PANEL,
               stroke=ACCENT if accent else RULE, rx=3, sw=1)
        s.text(x0 + i * (cw + gap) + cw / 2, 471, bit, size=15,
               fill=INK, weight=650, anchor="middle", family=MONO)
    for start, width, label in ((0, 4, "opcode · ADD"), (4, 4, "rd · R3"),
                                (8, 4, "rs1 · R1"), (12, 4, "rs2 · R2")):
        x = x0 + start * (cw + gap)
        s.text(x, 514, label, size=11.5, fill=ACCENT if start == 0 else MUTED)

    stages = [
        ("1", "Fetch", "PC = 0x0002 selects word 0x2312 from instruction memory."),
        ("2", "Decode", "Opcode 0010 = ADD; rd = R3, rs1 = R1, rs2 = R2."),
        ("3", "Read", "The register file returns R1 = 5 and R2 = 3."),
        ("4", "Execute", "The ALU adds 5 + 3 and produces 8; ZNVC = 0000."),
        ("5", "Memory", "ADD does not touch data memory, so this stage is idle."),
        ("6", "Write back", "R3 receives 8 at the clock edge; PC becomes 0x0003."),
    ]
    y = 550
    for i, (number, name, detail) in enumerate(stages):
        if i > 0:
            s.line(64, y - 14, 1016, y - 14, RULE, 0.8)
        s.numbered(82, y + 6, number, fill=ACCENT if i == 5 else INK, r=12)
        s.text(108, y + 1, name, size=17, fill=INK, weight=650)
        s.text(108, y + 22, detail, size=11.5, fill=MUTED)
        y += 76

    s.rect(64, 1036, 952, 150, fill=PANEL, stroke=RULE, rx=8)
    s.text(84, 1068, "ARCHITECTURAL STATE AFTER THE INSTRUCTION", size=9.5, fill=FAINT,
           weight=650, spacing=1.2)
    values = [("R1", "0005"), ("R2", "0003"), ("R3", "0008"), ("PC", "0003"),
              ("ZNVC", "0000")]
    for i, (name, value) in enumerate(values):
        x = 84 + i * 180
        s.text(x, 1104, name, size=10, fill=FAINT, family=MONO)
        s.text(x, 1132, value, size=21, fill=ACCENT if name == "R3" else INK,
               weight=700, family=MONO)
    s.text(84, 1164, "The result is visible in R3; flags show a positive, non-zero, non-carried sum.",
           size=9.5, fill=MUTED)
    s.text(64, 1240, "Observed result of programs/07_example_arithmetic.asm", size=10.5, fill=MUTED)
    s.text(64, 1290, "DUSTIN-16  ·  single-cycle RISC  ·  ISA v0.1", size=9.5, fill=FAINT,
           family=MONO)
    s.save(os.path.join(SOCIAL_DIR, "instruction-execution.svg"))


def poster_c():
    s = SVG(1080, 1350, "From assembly to hardware",
            "An assembly ADD becomes the 16-bit word 0x2312, is fetched from instruction "
            "memory, and executes as 5 + 3 = 8 in R3.", "", "", "", frame=False)
    s.text(64, 64, "DUSTIN-16  ·  TOOLCHAIN", size=10, fill=ACCENT, weight=650, spacing=2.2)
    s.text(64, 126, "From assembly", size=42, fill=INK, weight=750)
    s.text(64, 174, "to hardware", size=42, fill=INK, weight=750)
    s.text(64, 210, "One line of source becomes one 16-bit word the CPU can execute.",
           size=13, fill=MUTED)
    s.line(64, 232, 1016, 232, RULE, 1)

    s.text(64, 262, "PROGRAMS/07_EXAMPLE_ARITHMETIC.ASM", size=9.5, fill=FAINT, weight=650, spacing=1.5)
    s.code(64, 276, 952, [
        "MOVI R1, 5",
        "MOVI R2, 3",
        "ADD  R3, R1, R2",
        "HALT",
    ], size=15, leading=28, highlights=(2,))

    s.rect(64, 424, 952, 46, fill=SOFTER, stroke=RULE, rx=6)
    s.text(84, 453, "$ dustin16-as programs/07_example_arithmetic.asm -f mem -o build/arith.hex", size=11, fill=INK, family=MONO)
    s.text(800, 453, "Rust assembler", size=9.5, fill=FAINT)

    s.text(64, 504, "ENCODED INSTRUCTION", size=9.5, fill=FAINT, weight=650, spacing=1.4)
    s.text(64, 548, "0x2312", size=34, fill=ACCENT, weight=750, family=MONO)
    s.text(250, 546, "0010 0011 0001 0010", size=20, fill=INK, family=MONO)
    s.text(250, 570, "opcode 0010    rd 0011    rs1 0001    rs2 0010", size=11.5, fill=MUTED,
           family=MONO)

    steps = [
        ("Fetch", "PC = 0x0002 -> instruction memory returns 0x2312"),
        ("Decode", "opcode 0010 = ADD; rd = R3, rs1 = R1, rs2 = R2"),
        ("Read", "R1 = 5, R2 = 3 arrive at the ALU inputs"),
        ("Execute", "5 + 3 = 8; flags Z=0 N=0 C=0 V=0"),
        ("Write", "R3 = 8 at the clock edge; PC advances to 0x0003"),
    ]
    y = 624
    for i, (name, detail) in enumerate(steps):
        s.rect(64, y - 26, 952, 66, fill=PANEL if i % 2 == 0 else BG,
               stroke=RULE, rx=6, sw=0.9)
        s.numbered(90, y + 2, str(i + 1), fill=ACCENT if i == 4 else INK, r=12)
        s.text(116, y - 2, name, size=15.5, fill=INK, weight=650)
        s.text(116, y + 18, detail, size=10.8, fill=MUTED)
        y += 78

    s.rect(64, 1040, 952, 130, fill=ACCENT_SOFT, stroke=ACCENT, rx=8)
    s.text(84, 1074, "FINAL RESULT", size=9.5, fill=ACCENT, weight=650, spacing=1.4)
    s.text(84, 1116, "R3 = 8", size=34, fill=INK, weight=750, family=MONO)
    s.text(300, 1108, "MOVI and ADD are ordinary instructions:", size=11, fill=MUTED)
    s.text(300, 1128, "no compiler, no microcode, no hidden runtime.", size=11, fill=MUTED)

    s.text(64, 1240, "One instruction · one clock cycle · checked against an independent model",
           size=10.5, fill=MUTED)
    s.text(64, 1300, "DUSTIN-16  ·  Rust assembler  ·  SystemVerilog CPU", size=9.5, fill=FAINT,
           family=MONO)
    s.save(os.path.join(SOCIAL_DIR, "assembly-to-hardware.svg"))


def poster_d():
    s = SVG(1200, 627, "Building a CPU from scratch",
            "The engineering layers of DUSTIN-16: instruction set, RTL modules, CPU integration, "
            "assembler and verification.", "", "", "", frame=False)
    s.text(64, 76, "DUSTIN-16  ·  ENGINEERING", size=10, fill=ACCENT, weight=650, spacing=2.2)
    s.text(64, 130, "Building a CPU", size=40, fill=INK, weight=750)
    s.text(64, 174, "from scratch", size=40, fill=INK, weight=750)
    s.text(64, 208, "Five layers, each independently inspectable and testable.", size=12.5, fill=MUTED)

    layers = [
        ("01", "Instruction set", "24 instructions · 16-bit words · R/I/I'/M/B/S formats", "ISA.md"),
        ("02", "RTL modules", "ALU · register file · decoder · PC · branch · memories", "rtl/"),
        ("03", "CPU integration", "single-cycle datapath with flags and halt control", "dustin16_cpu.sv"),
        ("04", "Assembler", "Rust parser · two-pass labels · 16-bit encoder · hex image", "dustin16-as"),
        ("05", "Verification", "18 directed + 50 random programs vs a Python model", "tests/"),
    ]
    y = 238
    for i, (number, title, detail, tag) in enumerate(layers):
        s.rect(64, y, 1072, 60, fill=PANEL, stroke=ACCENT if i == 0 else RULE, rx=7)
        s.numbered(90, y + 30, number, fill=ACCENT if i == 0 else INK, r=12)
        s.text(116, y + 26, title, size=14, fill=INK, weight=650)
        s.text(300, y + 26, detail, size=10.5, fill=MUTED)
        s.text(1020, y + 26, tag, size=9, fill=FAINT, anchor="end", family=MONO)
        y += 68

    s.text(64, 592, "ISA v0.1  ·  single-cycle  ·  no pipeline yet", size=9.5, fill=FAINT)
    s.text(1136, 592, "github.com/dustin04x/dustin-16", size=9.5, fill=FAINT,
           anchor="end", family=MONO)
    s.save(os.path.join(SOCIAL_DIR, "building-a-cpu.svg"))


def render_social():
    for name, width, height in (("architecture-overview", 1200, 627),
                                ("instruction-execution", 1080, 1350),
                                ("assembly-to-hardware", 1080, 1350),
                                ("building-a-cpu", 1200, 627)):
        svg = os.path.join(SOCIAL_DIR, f"{name}.svg")
        png = os.path.join(SOCIAL_DIR, f"{name}.png")
        subprocess.run(["rsvg-convert", "-w", str(width), "-h", str(height),
                        svg, "-o", png], check=True)
        print(f"wrote {png}")


def main():
    os.makedirs(DIAGRAM_DIR, exist_ok=True)
    os.makedirs(SOCIAL_DIR, exist_ok=True)
    diagram_01()
    diagram_02()
    diagram_03()
    diagram_04()
    diagram_05()
    diagram_06()
    diagram_07()
    diagram_08()
    diagram_09()
    diagram_10()
    if "--social" in sys.argv:
        poster_a()
        poster_b()
        poster_c()
        poster_d()
        render_social()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--social", action="store_true")
    args = parser.parse_args()
    main()
