module dustin16_next_pc (
    input  logic [15:0] current_pc,
    input  logic [1:0]  pc_next_sel,
    input  logic [15:0] branch_offset_sext,
    input  logic [15:0] reg_jump_target,
    input  logic [15:0] ret_target,
    output logic [15:0] next_pc
);
    logic [15:0] pc_plus1;

    dustin16_pc_incrementer incr (
        .pc(current_pc),
        .pc_plus1(pc_plus1)
    );

    always_comb begin
        case (pc_next_sel)
            2'b00: next_pc = pc_plus1;
            2'b01: next_pc = current_pc + branch_offset_sext;
            2'b10: next_pc = reg_jump_target;
            2'b11: next_pc = ret_target;
            default: next_pc = pc_plus1;
        endcase
    end
endmodule
