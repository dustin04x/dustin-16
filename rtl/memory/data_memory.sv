// DUSTIN-16 data memory.
//
// 65,536 words x 16 bits, word-addressed. Addresses are word indices, so
// there is no byte-addressing or alignment behavior in v0.1.
//
// Read latency: zero cycles (asynchronous/combinational read) when
// read_enable is high; read_data is 0x0000 when read_enable is low. This
// matches the LOAD path: the effective address is computed by the ALU in
// the same cycle and the word is written back at the next rising edge.
//
// Write latency: one cycle (synchronous write on the rising edge).
// A STORE followed by a LOAD of the same address observes the new value.
//
// Initialization: every word is cleared to 0x0000 at time zero, then an
// optional hex file is loaded ($readmemh, supports `@ADDR` markers).
// Reset does NOT clear memory contents; software owns data initialization.
module dustin16_data_memory #(
    parameter MEM_FILE = "",
    parameter DEPTH    = 65536
) (
    input  logic        clk,
    input  logic        rst,
    input  logic        read_enable,
    input  logic        write_enable,
    input  logic [15:0] addr,
    input  logic [15:0] write_data,
    output logic [15:0] read_data
);
    logic [15:0] mem [0:DEPTH-1];

    // Simulation-only image loading (see instruction_memory.sv).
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

    always_ff @(posedge clk) begin
        if (write_enable)
            mem[addr] <= write_data;
    end

    assign read_data = read_enable ? mem[addr] : 16'h0000;

    // verilator lint_off UNUSEDSIGNAL
    logic unused_ok;
    assign unused_ok = rst;
    // verilator lint_on UNUSEDSIGNAL
endmodule
