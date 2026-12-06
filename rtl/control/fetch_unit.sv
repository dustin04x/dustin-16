module dustin16_fetch_unit (
    input  logic        clk,
    input  logic        rst,
    input  logic        fetch_enable,
    input  logic [1:0]  pc_next_sel,
    input  logic [15:0] branch_offset_sext,
    input  logic [15:0] reg_jump_target,
    input  logic [15:0] ret_target,
    input  logic [15:0] instruction_in,
    output logic [15:0] pc,
    output logic [15:0] instruction,
    output logic        fetch_valid
);
    logic [15:0] pc_internal;
    logic [15:0] next_pc_val;

    dustin16_program_counter pc_reg (
        .clk(clk),
        .rst(rst),
        .write_enable(fetch_enable),
        .next_pc(next_pc_val),
        .pc(pc_internal)
    );

    dustin16_next_pc next_pc_mux (
        .current_pc(pc_internal),
        .pc_next_sel(pc_next_sel),
        .branch_offset_sext(branch_offset_sext),
        .reg_jump_target(reg_jump_target),
        .ret_target(ret_target),
        .next_pc(next_pc_val)
    );

    assign pc = pc_internal;

    always_ff @(posedge clk) begin
        if (rst) begin
            instruction <= 16'h0000;
            fetch_valid <= 1'b0;
        end else if (fetch_enable) begin
            instruction <= instruction_in;
            fetch_valid <= 1'b1;
        end else begin
            fetch_valid <= 1'b0;
        end
    end
endmodule
