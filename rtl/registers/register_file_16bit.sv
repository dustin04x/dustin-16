module dustin16_register_file (
    input  logic        clk,
    input  logic        rst,
    input  logic        write_enable,
    input  logic [3:0]  read_addr_a,
    input  logic [3:0]  read_addr_b,
    input  logic [3:0]  write_addr,
    input  logic [15:0] write_data,

    output logic [15:0] read_data_a,
    output logic [15:0] read_data_b
);

    // ------------------------------------------------------------------
    // Storage: 16 general-purpose registers, 16 bits each.
    // Register 0 is writable like every other register — there is no
    // hardwired-zero convention at this level.
    // ------------------------------------------------------------------
    logic [15:0] regs [0:15];

    // ------------------------------------------------------------------
    // Synchronous write port with active-high synchronous reset.
    // Reset takes priority over write_enable: when rst is asserted at
    // a rising clock edge, every register is cleared to zero.
    // ------------------------------------------------------------------
    always_ff @(posedge clk) begin
        if (rst) begin
            for (int i = 0; i < 16; i = i + 1)
                regs[i] <= 16'h0000;
        end else if (write_enable) begin
            regs[write_addr] <= write_data;
        end
    end

    // ------------------------------------------------------------------
    // Asynchronous read ports.
    // Both ports respond immediately to address changes (combinational
    // lookups into the register array) and are fully independent:
    // they may address different registers or the same register.
    // ------------------------------------------------------------------
    assign read_data_a = regs[read_addr_a];
    assign read_data_b = regs[read_addr_b];

endmodule
