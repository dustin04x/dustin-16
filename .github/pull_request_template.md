## What this changes

<!-- One or two sentences: what behavior or document changes, and why. -->

## Checklist

- [ ] The change is focused on one thing (an RTL behavior change is not mixed
      with unrelated documentation edits).

### Gates (same commands CI runs)

- [ ] `make test-all` — full regression
- [ ] `make lint` — elaboration, Yosys front end, Python, Clippy
- [ ] `make synth` — synthesis check of the CPU core

<!-- Paste the final line of each gate, e.g. "DUSTIN-16 full regression: ALL GATES PASSED". -->

## If this touches the ISA or CPU behavior

An instruction or behavior change is only complete when these all agree:

- [ ] `rtl/` — the hardware
- [ ] `docs/ISA.md` — the authoritative specification
- [ ] `tools/refmodel/` — the independent Python model
- [ ] `tools/dustin16-as/` — encoding and parsing
- [ ] `sim/` and/or `programs/` — coverage for the new behavior
- [ ] `make validate-isa` — no duplicate opcodes or overlapping fields

## If this touches documentation images

- [ ] Generated diagrams were regenerated from `tools/diagrams/generate.py`
      (`make diagrams`, and `make social` for the PNG posters) instead of being
      hand-edited.
- [ ] Every changed image still has meaningful `alt` text / `<desc>`.

## Known limitations

<!-- Anything this change does not do, or any gate that could not be run. -->
