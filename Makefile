# Makefile for the dustin-16 4-bit ripple-carry adder
#
# This file automates the common jobs for the adder project:
#   * compiling + simulating the design,
#   * running the 512-case verification test,
#   * opening the waveform viewer,
#   * regenerating the diagrams, and
#   * cleaning up generated files.
#
# You run a target by typing `make <target>` in a terminal, for example:
#   make test-adder4
#
# NOTE: The recipes below are written for /bin/sh (the shell make uses).
# The FISH-shell commands for *you* to type are documented in
# docs/adder-design.md.

# ---- Tool locations (change these if a tool lives somewhere else) ----
IVERILOG = iverilog
VVP      = vvp
YOSYS    = yosys
DOT      = dot
GTKWAVE  = gtkwave
PYTHON   = python3

# ---- Project paths ----
BUILD = build
RTL   = rtl/alu/full_adder.sv rtl/alu/adder_4bit.sv
TB    = sim/tb_adder_4bit.sv

# ---- Output file names ----
SIM_OUT       = $(BUILD)/adder_4bit.out
VCD           = $(BUILD)/adder_4bit.vcd
BLOCK_DOT     = docs/adder_4bit_block.dot
BLOCK_SVG     = $(BUILD)/adder_4bit_block.svg
BLOCK_PDF     = $(BUILD)/adder_4bit_block.pdf
SYNTH_SVG     = $(BUILD)/adder_4bit_synth.svg
ARCH_DOT      = docs/images/adder-4bit-architecture.dot
ARCH_SVG      = docs/images/adder-4bit-architecture.svg
RIPPLE_DOT    = docs/images/ripple-carry-flow.dot
RIPPLE_SVG    = docs/images/ripple-carry-flow.svg
WAVE_SVG      = docs/images/adder-4bit-waveform.svg
SCHEMATIC_SVG = docs/images/adder-4bit-schematic.svg

# ---- ISA diagram file names ----
ISA_OPCODE_DOT     = docs/images/isa-opcode-map.dot
ISA_OPCODE_SVG     = docs/images/isa-opcode-map.svg
ISA_REG_DOT        = docs/images/isa-register-map.dot
ISA_REG_SVG        = docs/images/isa-register-map.svg
ISA_MEM_DOT        = docs/images/isa-memory-addressing.dot
ISA_MEM_SVG        = docs/images/isa-memory-addressing.svg
ISA_FLAG_DOT       = docs/images/isa-flags-conditions.dot
ISA_FLAG_SVG       = docs/images/isa-flags-conditions.svg
ISA_FLOW_DOT       = docs/images/isa-execution-flow.dot
ISA_FLOW_SVG       = docs/images/isa-execution-flow.svg
ISA_FORMAT_DOT     = docs/images/isa-instruction-formats.dot
ISA_FORMAT_SVG     = docs/images/isa-instruction-formats.svg
ISA_DATAPATH_DOT   = docs/images/isa-datapath.dot
ISA_DATAPATH_SVG   = docs/images/isa-datapath.svg

# By default, `make` with no target runs the verification test.
all: test-adder4

# Compile the RTL + testbench, then run the simulation.
# The testbench writes the VCD waveform and prints a pass/fail summary;
# it exits nonzero (via $fatal) if any of the 512 cases fail.
sim-adder4:
	mkdir -p $(BUILD)
	$(IVERILOG) -g2012 -o $(SIM_OUT) $(RTL) $(TB)
	$(VVP) $(SIM_OUT)

# The verification gate: run the simulation, then print a short notice.
# If the simulation fails, make stops here and the notice is NOT printed.
test-adder4: sim-adder4
	@echo "Verification complete: 4-bit adder test finished."

# Regenerate the VCD (by running the sim) and open GTKWave in the background.
# The trailing `&` lets `make` return immediately instead of blocking.
wave-adder4: sim-adder4
	$(GTKWAVE) $(VCD) &

# Regenerate the diagrams:
#   * the Yosys gate-level schematic (adder_4bit_synth.svg), and
#   * the hand-authored architectural block diagram (SVG + PDF) from docs/.
diagram-adder4:
	mkdir -p $(BUILD)
	$(YOSYS) -p "read_verilog -sv $(RTL); hierarchy -top dustin16_adder_4bit; proc; opt; show -prefix $(BUILD)/adder_4bit_synth -format svg -colors 2 -width dustin16_adder_4bit"
	$(DOT) -Tsvg $(BLOCK_DOT) -o $(BLOCK_SVG)
	$(DOT) -Tpdf $(BLOCK_DOT) -o $(BLOCK_PDF)

# Delete everything in build/ (generated outputs, waveforms, diagrams).
clean:
	rm -rf $(BUILD)

# ---- 16-bit adder targets ------------------------------------------------

SIM_OUT16    = $(BUILD)/adder_16bit.out
VCD16        = $(BUILD)/adder_16bit.vcd
TB16         = sim/tb_adder_16bit.sv

# Compile the 16-bit adder (plus its 4-bit and full-adder dependencies) and run.
sim-adder16:
	mkdir -p $(BUILD)
	$(IVERILOG) -g2012 -o $(SIM_OUT16) rtl/alu/full_adder.sv rtl/alu/adder_4bit.sv rtl/alu/adder_16bit.sv $(TB16)
	$(VVP) $(SIM_OUT16)

# Verification gate for the 16-bit adder.
test-adder16: sim-adder16
	@echo "Verification complete: 16-bit adder test finished."

# Run the 16-bit simulation and open GTKWave in the background.
wave-adder16: sim-adder16
	$(GTKWAVE) $(VCD16) &

# ---- 16-bit ALU targets --------------------------------------------------

SIM_OUT_ALU    = $(BUILD)/alu_16bit.out
VCD_ALU        = $(BUILD)/alu_16bit.vcd
TB_ALU         = sim/tb_alu_16bit.sv
RTL_ALU        = rtl/alu/full_adder.sv rtl/alu/adder_4bit.sv rtl/alu/adder_16bit.sv rtl/alu/alu_16bit.sv

# Compile the ALU (plus its full adder hierarchy) and run.
sim-alu16:
	mkdir -p $(BUILD)
	$(IVERILOG) -g2012 -o $(SIM_OUT_ALU) $(RTL_ALU) $(TB_ALU)
	$(VVP) $(SIM_OUT_ALU)

# Verification gate for the 16-bit ALU.
test-alu16: sim-alu16
	@echo "Verification complete: 16-bit ALU test finished."

# Run the 16-bit ALU simulation and open GTKWave in the background.
wave-alu16: sim-alu16
	$(GTKWAVE) $(VCD_ALU) &

# ---- 16-bit register file targets ------------------------------------------

SIM_OUT_REGFILE    = $(BUILD)/register_file_16bit.out
VCD_REGFILE        = $(BUILD)/register_file_16bit.vcd
TB_REGFILE         = sim/tb_register_file_16bit.sv
RTL_REGFILE        = rtl/registers/register_file_16bit.sv

ARCH_REGFILE_DOT   = docs/images/register-file-architecture.dot
ARCH_REGFILE_SVG   = docs/images/register-file-architecture.svg

# Compile the register file and run.
sim-regfile:
	mkdir -p $(BUILD)
	$(IVERILOG) -g2012 -o $(SIM_OUT_REGFILE) $(RTL_REGFILE) $(TB_REGFILE)
	$(VVP) $(SIM_OUT_REGFILE)

# Verification gate for the register file.
test-regfile: sim-regfile
	@echo "Verification complete: 16-bit register file test finished."

# Run the register file simulation and open GTKWave in the background.
wave-regfile: sim-regfile
	$(GTKWAVE) $(VCD_REGFILE) &

# Regenerate the register file architecture diagram.
diagram-regfile:
	mkdir -p docs/images
	$(DOT) -Tsvg $(ARCH_REGFILE_DOT) -o $(ARCH_REGFILE_SVG)

# ---- Control unit targets --------------------------------------------------

RTL_CONTROL  = rtl/control/instruction_decoder.sv rtl/control/immediate_generator.sv \
               rtl/control/branch_unit.sv rtl/control/control_unit.sv

# Instruction decoder.
SIM_OUT_DECODER    = $(BUILD)/instruction_decoder.out
TB_DECODER         = sim/tb_instruction_decoder.sv

sim-decoder:
	mkdir -p $(BUILD)
	$(IVERILOG) -g2012 -o $(SIM_OUT_DECODER) $(RTL_CONTROL) $(TB_DECODER)
	$(VVP) $(SIM_OUT_DECODER)

test-decoder: sim-decoder
	@echo "Verification complete: instruction decoder test finished."

# Immediate generator.
SIM_OUT_IMMEDIATE    = $(BUILD)/immediate_generator.out
TB_IMMEDIATE         = sim/tb_immediate_generator.sv

sim-immediate:
	mkdir -p $(BUILD)
	$(IVERILOG) -g2012 -o $(SIM_OUT_IMMEDIATE) $(RTL_CONTROL) $(TB_IMMEDIATE)
	$(VVP) $(SIM_OUT_IMMEDIATE)

test-immediate: sim-immediate
	@echo "Verification complete: immediate generator test finished."

# Branch unit.
SIM_OUT_BRANCH    = $(BUILD)/branch_unit.out
TB_BRANCH         = sim/tb_branch_unit.sv

sim-branch:
	mkdir -p $(BUILD)
	$(IVERILOG) -g2012 -o $(SIM_OUT_BRANCH) $(RTL_CONTROL) $(TB_BRANCH)
	$(VVP) $(SIM_OUT_BRANCH)

test-branch: sim-branch
	@echo "Verification complete: branch unit test finished."

# Control unit.
SIM_OUT_CONTROL    = $(BUILD)/control_unit.out
TB_CONTROL         = sim/tb_control_unit.sv

sim-control:
	mkdir -p $(BUILD)
	$(IVERILOG) -g2012 -o $(SIM_OUT_CONTROL) $(RTL_CONTROL) $(TB_CONTROL)
	$(VVP) $(SIM_OUT_CONTROL)

test-control: sim-control
	@echo "Verification complete: control unit test finished."

# Run all control unit tests together.
test-control-all: test-decoder test-immediate test-branch test-control

# Validate the ISA specification (no duplicate opcodes, no overlapping fields,
# example encodings round-trip, ALU mappings valid).
validate-isa:
	$(PYTHON) scripts/validate_isa.py

# Regenerate all ISA diagrams from Graphviz sources.
diagram-isa:
	mkdir -p docs/images
	$(DOT) -Tsvg $(ISA_OPCODE_DOT) -o $(ISA_OPCODE_SVG)
	$(DOT) -Tsvg $(ISA_REG_DOT) -o $(ISA_REG_SVG)
	$(DOT) -Tsvg $(ISA_MEM_DOT) -o $(ISA_MEM_SVG)
	$(DOT) -Tsvg $(ISA_FLAG_DOT) -o $(ISA_FLAG_SVG)
	$(DOT) -Tsvg $(ISA_FLOW_DOT) -o $(ISA_FLOW_SVG)
	$(DOT) -Tsvg $(ISA_FORMAT_DOT) -o $(ISA_FORMAT_SVG)
	$(DOT) -Tsvg $(ISA_DATAPATH_DOT) -o $(ISA_DATAPATH_SVG)

# Regenerate all README images.
# Depends on diagram-adder4 (so the synth svg exists) and sim-adder4 (so the VCD is fresh).
# Creates: architectural block diagram, ripple-carry flow, synthesized schematic, waveform.
images: diagram-adder4 sim-adder4 diagram-regfile diagram-isa
	mkdir -p docs/images
	cp $(SYNTH_SVG) $(SCHEMATIC_SVG)
	$(DOT) -Tsvg $(ARCH_DOT) -o $(ARCH_SVG)
	$(DOT) -Tsvg $(RIPPLE_DOT) -o $(RIPPLE_SVG)
	$(DOT) -Tsvg $(ARCH_REGFILE_DOT) -o $(ARCH_REGFILE_SVG)
	$(DOT) -Tsvg $(ISA_OPCODE_DOT) -o $(ISA_OPCODE_SVG)
	$(DOT) -Tsvg $(ISA_REG_DOT) -o $(ISA_REG_SVG)
	$(DOT) -Tsvg $(ISA_MEM_DOT) -o $(ISA_MEM_SVG)
	$(DOT) -Tsvg $(ISA_FLAG_DOT) -o $(ISA_FLAG_SVG)
	$(DOT) -Tsvg $(ISA_FLOW_DOT) -o $(ISA_FLOW_SVG)
	$(DOT) -Tsvg $(ISA_FORMAT_DOT) -o $(ISA_FORMAT_SVG)
	$(DOT) -Tsvg $(ISA_DATAPATH_DOT) -o $(ISA_DATAPATH_SVG)
	$(PYTHON) scripts/vcd_waveform.py

# Mark every target above as "phony" so make always runs them, even if a
# file or directory happens to share the same name.
.PHONY: all sim-adder4 test-adder4 wave-adder4 diagram-adder4 clean wave-svg images sim-adder16 test-adder16 wave-adder16 sim-alu16 test-alu16 wave-alu16 sim-regfile test-regfile wave-regfile diagram-regfile sim-decoder test-decoder sim-immediate test-immediate sim-branch test-branch sim-control test-control test-control-all validate-isa diagram-isa