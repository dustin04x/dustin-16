#!/usr/bin/env python3
"""Render a dark-themed SVG timing diagram from a REAL Verilog VCD file.

This script is intentionally dependency-free: it uses ONLY the Python standard
library (no numpy, no matplotlib, no cairo).  It parses the value-change-dump
(VCD) produced by the 4-bit adder simulation, extracts four hand-picked test
vectors *from the actual data*, and draws a self-contained SVG with one stacked
panel per vector.

Design goals
------------
* Never fabricate data.  Every drawn value comes from ``value_at(id, t)`` which
  reads the parsed VCD.  If a requested vector is absent, we print a clear error
  and exit non-zero instead of inventing something.
* Readable + commented: this is meant for learning, so the parsing and drawing
  steps are spelled out below.

Usage
-----
    python3 scripts/vcd_waveform.py
    python3 scripts/vcd_waveform.py --vcd build/adder_4bit.vcd \
                                    --out docs/images/adder-4bit-waveform.svg
"""

import argparse
import bisect
import sys

# --------------------------------------------------------------------------- #
# Configuration: the four test vectors we want to display.
# Each entry is (a, b, carry_in) as integers.  The script *finds* the real
# simulation time for each by scanning the VCD; nothing here is a hardcoded
# output value.
# --------------------------------------------------------------------------- #
REQUESTED_VECTORS = [
    (0, 0, 0),
    (7, 1, 0),
    (15, 1, 0),
    (10, 5, 1),
]

# The simulation time slot per test case, in picoseconds.  The testbench uses
# ``#10`` and the timescale is 1 ps, so each case occupies 10 ns = 10000 ps.
SLOT_PS = 10000
# How far *before* the window start we draw, so the settling edge is visible.
PREROLL_PS = 2000

# --------------------------------------------------------------------------- #
# Signal identification.
# We locate signals by their fully-qualified scope + declared name so we do not
# depend on the (arbitrary) VCD id codes.  These match the header of
# build/adder_4bit.vcd but are verified by the parser at runtime.
# --------------------------------------------------------------------------- #
TOP_SCOPE = "tb_adder_4bit"
DUT_SCOPE = "tb_adder_4bit.dut"

# (qualified scope, signal name, human label, bit width, colour class)
SIGNALS = [
    (TOP_SCOPE, "a", "a[3:0]", 4, "operand"),
    (TOP_SCOPE, "b", "b[3:0]", 4, "operand"),
    (TOP_SCOPE, "carry_in", "carry_in", 1, "carry"),
    (TOP_SCOPE, "sum", "sum[3:0]", 4, "sum"),
    (TOP_SCOPE, "carry_out", "carry_out", 1, "cout"),
    (DUT_SCOPE, "carry", "carry[2:0]", 3, "carry"),
]

# Colour palette (dark charcoal theme, GitHub-friendly).
COLORS = {
    "bg": "#0d1117",
    "panel": "#161b22",
    "panel_border": "#30363d",
    "text": "#c9d1d9",
    "dim": "#8b949e",
    "grid": "#21262d",
    "preroll": "#1f2630",
    "operand": "#58a6ff",   # blue  - a, b
    "sum": "#3fb950",       # green - sum
    "carry": "#d29922",     # amber - carry_in, carry[2:0]
    "cout": "#f85149",      # red   - carry_out
}
MONO = "ui-monospace, 'DejaVu Sans Mono', 'Courier New', monospace"


# --------------------------------------------------------------------------- #
# 1. VCD PARSING
# --------------------------------------------------------------------------- #
class VCD:
    """Parsed VCD: id -> metadata, and id -> sorted list of (time, value)."""

    def __init__(self):
        self.meta = {}        # id -> {"name", "width", "scope"}
        self.changes = {}     # id -> [(time, value_str), ...] sorted by time
        self.times = set()    # every timestamp we have seen

    # -- header parsing ---------------------------------------------------- #
    def _parse_header(self, lines):
        """Walk $var / $scope / $upscope lines to map id -> name/width/scope."""
        scope_stack = []
        for raw in lines:
            line = raw.strip()
            if not line:
                continue
            if line.startswith("$scope"):
                # "$scope module tb_adder_4bit $end"
                parts = line.split()
                scope_stack.append(parts[2])
            elif line.startswith("$upscope"):
                if scope_stack:
                    scope_stack.pop()
            elif line.startswith("$var"):
                # "$var wire 4 ! sum [3:0] $end"
                parts = line.split()
                # parts: ['$var', type, width, id, name, range?, '$end']
                width = int(parts[2])
                ident = parts[3]
                name = parts[4]
                scope = ".".join(scope_stack)
                # The same id code is reused for a shared wire at several
                # levels of the hierarchy (e.g. carry_in appears at the top
                # AND inside every full-adder).  Keep the *highest* (shortest
                # scope) declaration so the top-level signal wins.
                prev = self.meta.get(ident)
                if prev is None or scope.count(".") < prev["scope"].count("."):
                    self.meta[ident] = {
                        "name": name, "width": width, "scope": scope
                    }
            elif line.startswith("$enddefinitions"):
                break

    # -- value-change parsing --------------------------------------------- #
    def _parse_body(self, lines):
        """Parse timestamp (#..) and value-change lines into self.changes."""
        t = 0
        for raw in lines:
            line = raw.strip()
            if not line:
                continue
            if line.startswith("$"):
                # $dumpvars, $end, $dumpall, $comment ... -> ignore
                continue
            if line[0] == "#":
                t = int(line[1:])
                self.times.add(t)
                continue
            # Vector value: "b0111 #"  (binary, then id)
            if line[0] in ("b", "B"):
                parts = line.split()
                value = parts[0][1:]
                ident = parts[1]
            else:
                # Scalar value: "1&" / "0\"" / "x!"  (value char, then id)
                value = line[0]
                ident = line[1:].strip()
            self.changes.setdefault(ident, []).append((t, value))

    def parse(self, text):
        # Split into header (up to $enddefinitions) and body.
        lines = text.splitlines()
        end_idx = 0
        for i, ln in enumerate(lines):
            if ln.strip().startswith("$enddefinitions"):
                end_idx = i
                break
        self._parse_header(lines[: end_idx + 1])
        self._parse_body(lines[end_idx + 1:])
        # Ensure each change list is sorted by time (VCD is normally ordered).
        for ident in self.changes:
            self.changes[ident].sort(key=lambda x: x[0])
        return self

    # -- queries ----------------------------------------------------------- #
    def value_at(self, ident, t):
        """Return the value of ``ident`` at time ``t`` (last change with
        time <= t).  For t earlier than the first change we return the first
        recorded value (handles the pre-roll before t=0)."""
        ch = self.changes.get(ident)
        if not ch:
            return None
        times = [c[0] for c in ch]
        idx = bisect.bisect_right(times, t) - 1
        if idx < 0:
            return ch[0][1]  # before first change -> earliest known value
        return ch[idx][1]

    def find_time(self, targets):
        """Find the earliest simulation time where all (id, value) targets
        hold simultaneously.  ``targets`` is a list of (ident, value_str).
        Comparison is done on the integer value so that a minimal-width VCD
        value like '0' matches the padded target '0000'."""
        for t in sorted(self.times):
            ok = True
            for ident, val in targets:
                want = bits_to_int(val)
                got = bits_to_int(self.value_at(ident, t))
                if want < 0 or got != want:
                    ok = False
                    break
            if ok:
                return t
        return None


# --------------------------------------------------------------------------- #
# Helpers
# --------------------------------------------------------------------------- #
def bits_to_int(bits):
    """Convert a VCD bit string like '0111' to an int (x/z -> -1)."""
    if bits is None or any(c not in "01" for c in bits):
        return -1
    return int(bits, 2)


def int_to_bits(value, width):
    """Convert an int to a zero-padded binary string of the given width."""
    return format(value & ((1 << width) - 1), "0%db" % width)


def pad_bits(bits, width):
    """Left-pad a VCD bit string to ``width`` (e.g. '0' -> '0000').
    x/z values are left untouched."""
    if bits is None:
        return None
    if any(c not in "01" for c in bits):
        return bits
    return bits.rjust(width, "0")


def find_signal(vcd, scope, name):
    """Resolve (scope, name) to a VCD id code, or exit with an error."""
    for ident, m in vcd.meta.items():
        if m["scope"] == scope and m["name"] == name:
            return ident
    sys.stderr.write(
        "ERROR: could not find signal %r in scope %r in the VCD.\n"
        % (name, scope)
    )
    sys.exit(1)


# --------------------------------------------------------------------------- #
# 2. SAMPLING
# --------------------------------------------------------------------------- #
def sample_vector(vcd, ids, a, b, cin):
    """Locate the real time for (a,b,cin) and sample every signal.

    Returns a dict describing the vector, or None if the vector is not present.
    """
    target_bits = [
        (ids["a"], int_to_bits(a, 4)),
        (ids["b"], int_to_bits(b, 4)),
        (ids["carry_in"], int_to_bits(cin, 1)),
    ]
    t = vcd.find_time(target_bits)
    if t is None:
        return None

    t0 = t - PREROLL_PS          # start drawing a little before the edge
    t1 = t + SLOT_PS             # end of this case's window

    # Sample the settled values at the window start (time t), and the pre-roll
    # values (what was on the wires before the edge).  Raw VCD values may be
    # minimal-width (e.g. '0'), so pad them to the declared signal width for
    # clean, fixed-width display.
    def norm(key):
        ident = ids[key]
        width = vcd.meta[ident]["width"]
        return (
            pad_bits(vcd.value_at(ident, t), width),
            pad_bits(vcd.value_at(ident, t0), width),
        )

    settled, preroll = {}, {}
    for key in ids:
        settled[key], preroll[key] = norm(key)

    return {
        "a": a, "b": b, "cin": cin,
        "t": t, "t0": t0, "t1": t1,
        "settled": settled,
        "preroll": preroll,
    }


# --------------------------------------------------------------------------- #
# 3. SVG RENDERING
# --------------------------------------------------------------------------- #
class SVG:
    """Tiny accumulating SVG document builder."""

    def __init__(self, width, height):
        self.width = width
        self.height = height
        self.parts = []

    def add(self, s):
        self.parts.append(s)

    def render(self):
        head = (
            '<svg xmlns="http://www.w3.org/2000/svg" '
            'width="%d" height="%d" viewBox="0 0 %d %d" '
            'font-family="%s">\n'
            % (self.width, self.height, self.width, self.height, MONO)
        )
        # Inline styles keep the SVG self-contained (renders on GitHub).
        style = (
            "<style>\n"
            "  text { fill: %s; }\n"
            "  .dim { fill: %s; }\n"
            "  .mono { font-family: %s; }\n"
            "</style>\n"
            % (COLORS["text"], COLORS["dim"], MONO)
        )
        return head + style + "\n".join(self.parts) + "\n</svg>\n"


def esc(s):
    """Escape the few characters that matter inside XML text."""
    return (
        str(s).replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def draw_bus_segment(svg, x0, x1, y, h, bits, color):
    """Draw one multi-bit bus segment as a rectangle holding the binary value."""
    if x1 <= x0:
        x1 = x0 + 1
    svg.add(
        '<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" '
        'fill="%s" fill-opacity="0.14" stroke="%s" stroke-width="1.4"/>'
        % (x0, y, x1 - x0, h, color, color)
    )
    # Centre the binary value in the segment; skip text if too narrow.
    if (x1 - x0) >= 34:
        tx = (x0 + x1) / 2.0
        ty = y + h / 2.0 + 4.5
        svg.add(
            '<text x="%.1f" y="%.1f" text-anchor="middle" '
            'font-size="13" fill="%s">%s</text>'
            % (tx, ty, color, esc(bits))
        )


def draw_bit_segment(svg, x0, x1, y, h, bit, color):
    """Draw one 1-bit signal segment as a high/low digital level."""
    if x1 <= x0:
        x1 = x0 + 1
    if bit not in ("0", "1"):
        bit = "0"
    level_y = y + (2 if bit == "1" else h - 2)
    svg.add(
        '<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" '
        'stroke="%s" stroke-width="2.2"/>'
        % (x0, level_y, x1, level_y, color)
    )
    # Small value tag near the start of the segment.
    if (x1 - x0) >= 18:
        svg.add(
            '<text x="%.1f" y="%.1f" font-size="12" fill="%s">%s</text>'
            % (x0 + 3, y + h / 2.0 + 4, color, esc(bit))
        )


def render_panel(svg, vec, ids, y_top, width):
    """Render one vector's panel (header + 6 lanes + time axis)."""
    t0, t1, t = vec["t0"], vec["t1"], vec["t"]
    # Geometry.
    label_x = 20
    plot_x0 = 175.0
    plot_x1 = width - 45.0
    plot_w = plot_x1 - plot_x0
    span = float(t1 - t0)  # total drawn time (preroll + slot)

    def tx(time_ps):
        return plot_x0 + (time_ps - t0) / span * plot_w

    # Panel background.
    panel_h = 312
    svg.add(
        '<rect x="10" y="%.1f" width="%d" height="%d" rx="8" '
        'fill="%s" stroke="%s" stroke-width="1"/>'
        % (y_top, width - 20, panel_h, COLORS["panel"], COLORS["panel_border"])
    )

    # Header line with the real sampled values.
    s = vec["settled"]
    a_int = bits_to_int(s["a"])
    b_int = bits_to_int(s["b"])
    sum_int = bits_to_int(s["sum"])
    cout_int = bits_to_int(s["carry_out"])
    header = (
        "a=0x%X  b=0x%X  cin=%d  ->  sum=0x%X  cout=%d   (t = %.3f us)"
        % (a_int, b_int, vec["cin"], sum_int, cout_int, t / 1_000_000.0)
    )
    svg.add(
        '<text x="%.1f" y="%.1f" font-size="15" fill="%s">%s</text>'
        % (label_x, y_top + 26, COLORS["text"], esc(header))
    )

    # Shaded pre-roll region (before the settling edge at time t).
    svg.add(
        '<rect x="%.1f" y="%.1f" width="%.1f" height="%d" fill="%s"/>'
        % (plot_x0, y_top + 38, tx(t) - plot_x0, panel_h - 70, COLORS["preroll"])
    )

    # Dashed vertical line at the settling edge.
    svg.add(
        '<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" '
        'stroke="%s" stroke-width="1" stroke-dasharray="3,3"/>'
        % (tx(t), y_top + 38, tx(t), y_top + panel_h - 32, COLORS["dim"])
    )

    # Six lanes.
    lane_h = 32
    lane_gap = 6
    lanes_top = y_top + 50
    for i, (scope, name, label, width_bits, cls) in enumerate(SIGNALS):
        ident = ids[name]
        y = lanes_top + i * (lane_h + lane_gap)
        color = COLORS[cls]
        # Left label.
        svg.add(
            '<text x="%.1f" y="%.1f" font-size="13" fill="%s">%s</text>'
            % (label_x + 8, y + lane_h / 2.0 + 4, color, esc(label))
        )
        # Build segments: pre-roll value until t, then settled value until t1.
        pre_bits = vec["preroll"][name]
        set_bits = s[name]
        # Segment 1: [t0, t)
        if width_bits > 1:
            draw_bus_segment(svg, tx(t0), tx(t), y, lane_h, pre_bits, color)
        else:
            draw_bit_segment(svg, tx(t0), tx(t), y, lane_h, pre_bits, color)
        # Segment 2: [t, t1]
        if width_bits > 1:
            draw_bus_segment(svg, tx(t), tx(t1), y, lane_h, set_bits, color)
        else:
            draw_bit_segment(svg, tx(t), tx(t1), y, lane_h, set_bits, color)

    # Time axis at the bottom of the panel (labels at window start and end).
    axis_y = lanes_top + 6 * (lane_h + lane_gap) + 4
    svg.add(
        '<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" '
        'stroke="%s" stroke-width="1"/>'
        % (plot_x0, axis_y, plot_x1, axis_y, COLORS["dim"])
    )
    for frac, tmark in ((0.0, t), (1.0, t1)):
        x = tx(tmark)
        svg.add(
            '<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" '
            'stroke="%s" stroke-width="1"/>'
            % (x, axis_y, x, axis_y + 5, COLORS["dim"])
        )
        svg.add(
            '<text x="%.1f" y="%.1f" text-anchor="middle" '
            'font-size="11" class="dim">%.2f ns</text>'
            % (x, axis_y + 18, tmark / 1000.0)
        )

    return y_top + panel_h


def render_svg(vectors, ids, width=1040):
    """Render the full multi-panel SVG document."""
    # Compute total height from the number of panels + title/legend/caption.
    top = 70
    panel_h = 312
    gap = 18
    legend_h = 40
    caption_h = 30
    height = top + len(vectors) * (panel_h + gap) + legend_h + caption_h + 20

    svg = SVG(width, height)
    # Background.
    svg.add(
        '<rect x="0" y="0" width="%d" height="%d" fill="%s"/>'
        % (width, height, COLORS["bg"])
    )
    # Title.
    svg.add(
        '<text x="20" y="34" font-size="20" fill="%s">'
        "4-bit Ripple-Carry Adder — Timing Diagram</text>" % COLORS["text"]
    )
    svg.add(
        '<text x="20" y="55" font-size="12" class="dim">'
        "Rendered from real simulation data in build/adder_4bit.vcd"
        "</text>"
    )

    y = top
    for vec in vectors:
        y = render_panel(svg, vec, ids, y, width) + gap

    # Legend.
    legend_items = [
        ("a, b (operands)", COLORS["operand"]),
        ("sum", COLORS["sum"]),
        ("carry chain", COLORS["carry"]),
        ("carry_out", COLORS["cout"]),
    ]
    lx = 20
    ly = y + 8
    for text, color in legend_items:
        svg.add(
            '<rect x="%d" y="%d" width="14" height="14" rx="3" '
            'fill="%s" fill-opacity="0.3" stroke="%s"/>' % (lx, ly, color, color)
        )
        svg.add(
            '<text x="%d" y="%d" font-size="12" fill="%s">%s</text>'
            % (lx + 20, ly + 12, COLORS["text"], esc(text))
        )
        lx += 210

    # Caption.
    svg.add(
        '<text x="20" y="%.1f" font-size="12" class="dim">'
        "Static SVG rendered from real VCD data — the VCD remains the source "
        "for interactive GTKWave inspection.</text>" % (ly + 34)
    )
    return svg.render()


# --------------------------------------------------------------------------- #
# 4. MAIN
# --------------------------------------------------------------------------- #
def main(argv=None):
    parser = argparse.ArgumentParser(
        description="Render an SVG timing diagram from a real VCD file."
    )
    parser.add_argument(
        "--vcd", default="build/adder_4bit.vcd", help="input VCD path"
    )
    parser.add_argument(
        "--out",
        default="docs/images/adder-4bit-waveform.svg",
        help="output SVG path",
    )
    args = parser.parse_args(argv)

    # Read + parse the VCD.
    try:
        with open(args.vcd, "r") as fh:
            text = fh.read()
    except OSError as exc:
        sys.stderr.write("ERROR: cannot read VCD %r: %s\n" % (args.vcd, exc))
        return 1

    vcd = VCD().parse(text)

    # Resolve the id codes we need from the parsed header (no hardcoding).
    ids = {
        "a": find_signal(vcd, TOP_SCOPE, "a"),
        "b": find_signal(vcd, TOP_SCOPE, "b"),
        "carry_in": find_signal(vcd, TOP_SCOPE, "carry_in"),
        "sum": find_signal(vcd, TOP_SCOPE, "sum"),
        "carry_out": find_signal(vcd, TOP_SCOPE, "carry_out"),
        "carry": find_signal(vcd, DUT_SCOPE, "carry"),
    }

    # Sample each requested vector from the real data.
    vectors = []
    for (a, b, cin) in REQUESTED_VECTORS:
        vec = sample_vector(vcd, ids, a, b, cin)
        if vec is None:
            sys.stderr.write(
                "ERROR: requested vector a=%d b=%d carry_in=%d was NOT found "
                "in %s. Refusing to fabricate data.\n"
                % (a, b, cin, args.vcd)
            )
            return 2
        vectors.append(vec)

    # Report the sampled values so the real data is visible.
    print("Sampled vectors (derived from %s):" % args.vcd)
    for vec in vectors:
        s = vec["settled"]
        print(
            "  a=%2d b=%2d cin=%d | t=%d ps (%.3f us) | "
            "sum=%s cout=%s carry=%s"
            % (
                vec["a"], vec["b"], vec["cin"], vec["t"],
                vec["t"] / 1_000_000.0,
                s["sum"], s["carry_out"], s["carry"],
            )
        )

    # Render + write the SVG.
    svg_text = render_svg(vectors, ids)

    out_dir = args.out.rsplit("/", 1)[0] if "/" in args.out else "."
    import os
    os.makedirs(out_dir, exist_ok=True)
    with open(args.out, "w") as fh:
        fh.write(svg_text)

    print("Wrote %s (%d bytes)" % (args.out, len(svg_text)))
    return 0


if __name__ == "__main__":
    sys.exit(main())