module dustin16_program_counter (
    input  logic        clk,
    input  logic        rst,
    input  logic        write_enable,
    input  logic [15:0] next_pc,
    output logic [15:0] pc
);
    always_ff @(posedge clk) begin
        if (rst)
            pc <= 16'h0000;
        else if (write_enable)
            pc <= next_pc;
    end
endmodule
