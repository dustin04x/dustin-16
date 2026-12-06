// DUSTIN-16 instruction memory.
//
// 65,536 words x 16 bits, word-addressed. The architectural address space is
// the full 16-bit PC range.
//
// Read latency: zero cycles (asynchronous/combinational read). The fetch
// stage presents PC and receives the instruction word in the same cycle,
// which is what the single-cycle CPU requires.
//
// Initialization: every word is cleared to 0x0000 at time zero, then an
// optional hex file is loaded. `$readmemh` supports both bare words and
// `@ADDR` section markers. Reset does NOT clear the contents: a program
// image is part of the memory's initial state, not of architectural reset.
module dustin16_instruction_memory #(
    parameter MEM_FILE = "",
    parameter DEPTH    = 65536
) (
    input  logic        clk,
    input  logic        rst,
    input  logic [15:0] addr,
    output logic [15:0] data_out
);
    logic [15:0] mem [0:DEPTH-1];

    // Simulation-only image loading. Synthesis tools define SYNTHESIS; the
    // synthesizable body below is then a plain array with a combinational
    // read port, ready for ROM/BRAM inference by the vendor flow.
`ifndef SYNTHESIS
    task automatic load_file(input string path);
        begin
            for (int i = 0; i < DEPTH; i = i + 1)
                mem[i] = 16'h0000;
            if (path != "")
                $readmemh(path, mem);
        end
    endtask

    initial begin
        for (int i = 0; i < DEPTH; i = i + 1)
            mem[i] = 16'h0000;
        if (MEM_FILE != "")
            $readmemh(MEM_FILE, mem);
    end
`endif

    // Word-addressed, combinational read.
    assign data_out = mem[addr];

    // `clk` and `rst` are part of the standard memory interface but do not
    // affect a read-only instruction memory. They are kept so instruction and
    // data memory can be swapped behind the same port shape during bring-up.
    // verilator lint_off UNUSEDSIGNAL
    logic unused_ok;
    assign unused_ok = clk ^ rst;
    // verilator lint_on UNUSEDSIGNAL
endmodule
