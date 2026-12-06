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
    // ------------------------------------------------------------------
    // Single-cycle fetch stage.
    //
    // The program counter is the only state in this unit. The instruction
    // word is read combinationally from instruction memory (address = PC),
    // so `instruction` always belongs to the address currently in `pc`.
    // This is required for coherent PC-relative control flow: the branch
    // base and the CALL link address are both derived from the PC of the
    // instruction being executed in the same cycle.
    //
    // An earlier version registered the instruction word. That introduced
    // a one-instruction decoupling between PC and instruction, which made
    // taken branches execute the fall-through word. It was replaced here
    // rather than papered over in the top level.
    // ------------------------------------------------------------------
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

    assign pc          = pc_internal;
    assign instruction = instruction_in;
    assign fetch_valid = fetch_enable && ~rst;
endmodule
