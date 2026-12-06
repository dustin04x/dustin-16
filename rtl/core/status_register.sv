module dustin16_status_register (
    input  logic        clk,
    input  logic        rst,
    input  logic        write_enable,
    input  logic        zero_in,
    input  logic        negative_in,
    input  logic        carry_in,
    input  logic        overflow_in,
    output logic        zero_out,
    output logic        negative_out,
    output logic        carry_out,
    output logic        overflow_out
);
    logic zero_reg, negative_reg, carry_reg, overflow_reg;

    always_ff @(posedge clk) begin
        if (rst) begin
            zero_reg     <= 1'b0;
            negative_reg <= 1'b0;
            carry_reg    <= 1'b0;
            overflow_reg <= 1'b0;
        end else if (write_enable) begin
            zero_reg     <= zero_in;
            negative_reg <= negative_in;
            carry_reg    <= carry_in;
            overflow_reg <= overflow_in;
        end
    end

    assign zero_out     = zero_reg;
    assign negative_out = negative_reg;
    assign carry_out    = carry_reg;
    assign overflow_out = overflow_reg;
endmodule
