module dustin16_cpu (
    input  logic        clk,
    input  logic        rst,

    // ---- Instruction memory interface ----
    output logic [15:0] instr_addr,
    input  logic [15:0] instr_data_in,

    // ---- Data memory interface ----
    output logic        data_read_enable,
    output logic        data_write_enable,
    output logic [15:0] data_addr,
    output logic [15:0] data_write_data,
    input  logic [15:0] data_read_data,

    // ---- Status outputs ----
    output logic        cpu_halt,
    output logic        cpu_illegal_instruction
);

    // ------------------------------------------------------------------
    // Program counter (16 bits), reset to 0.
    // ------------------------------------------------------------------
    logic [15:0] pc;
    assign instr_addr = pc;

    // ------------------------------------------------------------------
    // Fetch enable: gated by halt and illegal instruction.
    // ------------------------------------------------------------------
    logic fetch_enable;

    // ------------------------------------------------------------------
    // Fetch unit: PC register, next-PC mux, instruction register.
    // ------------------------------------------------------------------
    logic [15:0] fetch_pc;
    logic [15:0] instruction;
    logic        fetch_valid;

    logic [15:0] branch_offset_sext;
    logic [15:0] reg_jump_target;
    logic [15:0] ret_target;
    logic [1:0]  control_pc_next_sel;

    dustin16_fetch_unit fetch (
        .clk(clk),
        .rst(rst),
        .fetch_enable(fetch_enable),
        .pc_next_sel(control_pc_next_sel),
        .branch_offset_sext(branch_offset_sext),
        .reg_jump_target(reg_jump_target),
        .ret_target(ret_target),
        .instruction_in(instr_data_in),
        .pc(fetch_pc),
        .instruction(instruction),
        .fetch_valid(fetch_valid)
    );

    assign pc = fetch_pc;

    // ------------------------------------------------------------------
    // Instruction decoder.
    // ------------------------------------------------------------------
    logic [3:0] opcode, rd, rs1, rs2, imm4, base, offset4, cond, subop;
    logic [7:0] imm8, offset8;
    logic [3:0] branch_cond, special_subop;

    logic is_r_format, is_i_format, is_iprime_format, is_m_format;
    logic is_b_format, is_s_format;
    logic is_alu_op, is_memory_op, is_branch_op, is_control_op;

    logic is_add, is_sub, is_and, is_or, is_xor, is_not;
    logic is_addi, is_movi, is_load, is_store;
    logic is_nop, is_halt, is_ret, is_jmp_r, is_call;
    logic is_illegal_opcode, is_reserved_branch_cond, is_reserved_subop;

    dustin16_instruction_decoder decoder (
        .instruction(instruction),
        .opcode(opcode), .rd(rd), .rs1(rs1), .rs2(rs2),
        .imm4(imm4), .imm8(imm8), .base(base), .offset4(offset4),
        .cond(cond), .offset8(offset8), .subop(subop),
        .is_r_format(is_r_format), .is_i_format(is_i_format),
        .is_iprime_format(is_iprime_format), .is_m_format(is_m_format),
        .is_b_format(is_b_format), .is_s_format(is_s_format),
        .is_alu_op(is_alu_op), .is_memory_op(is_memory_op),
        .is_branch_op(is_branch_op), .is_control_op(is_control_op),
        .is_add(is_add), .is_sub(is_sub), .is_and(is_and), .is_or(is_or),
        .is_xor(is_xor), .is_not(is_not), .is_addi(is_addi),
        .is_movi(is_movi), .is_load(is_load), .is_store(is_store),
        .is_nop(is_nop), .is_halt(is_halt), .is_ret(is_ret),
        .is_jmp_r(is_jmp_r), .is_call(is_call),
        .branch_cond(branch_cond), .special_subop(special_subop),
        .is_illegal_opcode(is_illegal_opcode),
        .is_reserved_branch_cond(is_reserved_branch_cond),
        .is_reserved_subop(is_reserved_subop)
    );

    // ------------------------------------------------------------------
    // Immediate generator.
    // ------------------------------------------------------------------
    logic [15:0] immediate_extended;
    logic [1:0]  imm_sel;

    assign imm_sel = is_addi   ? 2'b00:   // sign-extended imm4
                     is_movi   ? 2'b01:   // zero-extended imm8
                     is_load   ? 2'b10:   // sign-extended offset4
                     is_store  ? 2'b10:   // sign-extended offset4
                     is_branch_op ? 2'b11: // sign-extended offset8
                                   2'b00;

    dustin16_immediate_generator imm_gen (
        .imm4(imm4), .imm8(imm8), .offset4(offset4), .offset8(offset8),
        .sel(imm_sel),
        .extended(immediate_extended)
    );

    assign branch_offset_sext = immediate_extended;

    // ------------------------------------------------------------------
    // Register file.
    // ------------------------------------------------------------------
    logic [3:0]  reg_read_addr_a, reg_read_addr_b;
    logic [3:0]  reg_write_addr;
    logic [15:0] reg_write_data;
    logic        reg_write_enable;
    logic [15:0] reg_read_data_a, reg_read_data_b;

    // Read address muxing:
    //   Port A: R15 for RET (return target), rs1 otherwise.
    //   Port B: rs (rd field) for STORE (store data), rs2 otherwise.
    assign reg_read_addr_a = is_ret ? 4'hF : rs1;
    assign reg_read_addr_b = is_store ? rd : rs2;

    dustin16_register_file reg_file (
        .clk(clk),
        .rst(rst),
        .write_enable(reg_write_enable),
        .read_addr_a(reg_read_addr_a),
        .read_addr_b(reg_read_addr_b),
        .write_addr(reg_write_addr),
        .write_data(reg_write_data),
        .read_data_a(reg_read_data_a),
        .read_data_b(reg_read_data_b)
    );

    // ------------------------------------------------------------------
    // ALU.
    // ------------------------------------------------------------------
    logic [2:0]  alu_op;
    logic        alu_operand_b_sel;
    logic [15:0] alu_result;
    logic        alu_zero, alu_negative, alu_carry_out, alu_overflow;

    logic [15:0] alu_operand_b;
    assign alu_operand_b = alu_operand_b_sel ? immediate_extended : reg_read_data_b;

    dustin16_alu_16bit alu (
        .a(reg_read_data_a),
        .b(alu_operand_b),
        .alu_op(alu_op),
        .result(alu_result),
        .zero(alu_zero),
        .negative(alu_negative),
        .carry_out(alu_carry_out),
        .overflow(alu_overflow)
    );

    // ------------------------------------------------------------------
    // Status flag register.
    // ------------------------------------------------------------------
    logic        status_zero, status_negative, status_carry, status_overflow;
    logic        flag_update_enable;

    dustin16_status_register status_reg (
        .clk(clk),
        .rst(rst),
        .write_enable(flag_update_enable),
        .zero_in(alu_zero),
        .negative_in(alu_negative),
        .carry_in(alu_carry_out),
        .overflow_in(alu_overflow),
        .zero_out(status_zero),
        .negative_out(status_negative),
        .carry_out(status_carry),
        .overflow_out(status_overflow)
    );

    // ------------------------------------------------------------------
    // Branch unit.
    // ------------------------------------------------------------------
    logic branch_taken;

    dustin16_branch_unit branch (
        .cond(branch_cond),
        .zero(status_zero),
        .negative(status_negative),
        .carry_out(status_carry),
        .overflow(status_overflow),
        .taken(branch_taken),
        .is_valid()
    );

    // ------------------------------------------------------------------
    // Control unit instantiation.
    // ------------------------------------------------------------------
    logic [1:0] reg_write_data_sel;
    logic       link_write_enable;
    logic       mem_read_enable, mem_write_enable;
    logic       control_illegal;

    dustin16_control_unit control (
        .is_add(is_add), .is_sub(is_sub), .is_and(is_and), .is_or(is_or),
        .is_xor(is_xor), .is_not(is_not), .is_addi(is_addi), .is_movi(is_movi),
        .is_load(is_load), .is_store(is_store), .is_nop(is_nop),
        .is_halt(is_halt), .is_ret(is_ret), .is_jmp_r(is_jmp_r),
        .is_call(is_call), .rd(rd),
        .branch_taken(branch_taken),
        .is_illegal_opcode(is_illegal_opcode),
        .reg_write_enable(reg_write_enable),
        .reg_write_addr(reg_write_addr),
        .reg_write_data_sel(reg_write_data_sel),
        .alu_op(alu_op),
        .alu_operand_b_sel(alu_operand_b_sel),
        .flag_update_enable(flag_update_enable),
        .mem_read_enable(mem_read_enable),
        .mem_write_enable(mem_write_enable),
        .pc_next_sel(control_pc_next_sel),
        .link_write_enable(link_write_enable),
        .halt(cpu_halt),
        .illegal_instruction(control_illegal)
    );

    // ------------------------------------------------------------------
    // Illegal-instruction detection.
    //
    // Three independent conditions make an encoding illegal:
    //   * a reserved primary opcode (1010 / 1011),
    //   * a reserved branch condition (1001..1111 under opcode 1110),
    //   * a reserved SPECIAL sub-operation (0101..1111 under opcode 1111).
    // Any of them stops the CPU and leaves PC pointing at the offending
    // word so a debugger can identify it. No architectural side effects
    // (register write, flags, memory write) are produced.
    // ------------------------------------------------------------------
    assign cpu_illegal_instruction = control_illegal |
                                     is_reserved_branch_cond |
                                     is_reserved_subop;


    // ------------------------------------------------------------------
    // Next-PC targets.
    // ------------------------------------------------------------------
    // reg_jump_target: register value for JMP_R / CALL target.
    // ret_target:      R15 value for RET return target.
    // Both come from reg_read_data_a (muxed to read R15 for RET, rs otherwise).
    assign reg_jump_target = reg_read_data_a;
    assign ret_target      = reg_read_data_a;

    // ------------------------------------------------------------------
    // Data memory interface.
    // ------------------------------------------------------------------
    assign data_read_enable  = mem_read_enable;
    assign data_write_enable = mem_write_enable;
    assign data_addr         = alu_result;
    assign data_write_data   = reg_read_data_b;

    // ------------------------------------------------------------------
    // PC + 1 for CALL return address (WD_PC1).
    // ------------------------------------------------------------------
    logic [15:0] pc_plus1;
    assign pc_plus1 = pc + 16'h0001;
    // `pc` is the address of the instruction currently decoded (single-cycle
    // fetch), so CALL stores the address of the following word.

    // ------------------------------------------------------------------
    // Writeback data mux.
    // ------------------------------------------------------------------
    always_comb begin
        case (reg_write_data_sel)
            2'b00: reg_write_data = alu_result;           // WD_ALU
            2'b01: reg_write_data = immediate_extended;   // WD_IMM
            2'b10: reg_write_data = data_read_data;       // WD_MEM
            2'b11: reg_write_data = pc_plus1;             // WD_PC1
            default: reg_write_data = alu_result;
        endcase
    end

    // ------------------------------------------------------------------
    // Fetch enable: stop fetching on HALT or illegal instruction.
    // ------------------------------------------------------------------
    assign fetch_enable = ~cpu_halt && ~cpu_illegal_instruction;

endmodule
