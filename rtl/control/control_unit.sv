module dustin16_control_unit (
    // ---- Instruction classification (from decoder) ----
    input  logic        is_add,
    input  logic        is_sub,
    input  logic        is_and,
    input  logic        is_or,
    input  logic        is_xor,
    input  logic        is_not,
    input  logic        is_addi,
    input  logic        is_movi,
    input  logic        is_load,
    input  logic        is_store,
    input  logic        is_nop,
    input  logic        is_halt,
    input  logic        is_ret,
    input  logic        is_jmp_r,
    input  logic        is_call,

    input  logic [3:0]  rd,

    // ---- Branch decision (from branch unit) ----
    input  logic        branch_taken,

    // ---- Error flags (from decoder) ----
    input  logic        is_illegal_opcode,

    // ---- Control outputs ----
    output logic        reg_write_enable,
    output logic [3:0]  reg_write_addr,
    output logic [1:0]  reg_write_data_sel,  // 00: ALU result, 01: immediate,
                                             // 10: memory data, 11: PC+1 (CALL)
    output logic [2:0]  alu_op,
    output logic        alu_operand_b_sel,   // 0: register rs2, 1: immediate
    output logic        flag_update_enable,
    output logic        mem_read_enable,
    output logic        mem_write_enable,
    output logic [1:0]  pc_next_sel,         // 00: sequential, 01: branch,
                                             // 10: jump to register, 11: return from link
    output logic        link_write_enable,   // write PC+1 to R15 (CALL)
    output logic        halt,
    output logic        illegal_instruction
);

    // ------------------------------------------------------------------
    // ALU operation mapping (matches dustin16_alu_16bit alu_op [2:0]).
    // ------------------------------------------------------------------
    localparam logic [2:0] ALU_ADD  = 3'b000;
    localparam logic [2:0] ALU_SUB  = 3'b001;
    localparam logic [2:0] ALU_AND  = 3'b010;
    localparam logic [2:0] ALU_OR   = 3'b011;
    localparam logic [2:0] ALU_XOR  = 3'b100;
    localparam logic [2:0] ALU_NOT  = 3'b101;

    // ------------------------------------------------------------------
    // PC next-select encoding.
    // ------------------------------------------------------------------
    localparam logic [1:0] PC_SEQ   = 2'b00;  // PC + 1
    localparam logic [1:0] PC_BRANCH= 2'b01;  // PC + offset8 (if taken)
    localparam logic [1:0] PC_JUMP  = 2'b10;  // PC = register value
    localparam logic [1:0] PC_RET   = 2'b11;  // PC = R15

    // ------------------------------------------------------------------
    // Register write data select encoding.
    // ------------------------------------------------------------------
    localparam logic [1:0] WD_ALU   = 2'b00;  // ALU result
    localparam logic [1:0] WD_IMM   = 2'b01;  // Extended immediate
    localparam logic [1:0] WD_MEM   = 2'b10;  // Memory read data
    localparam logic [1:0] WD_PC1   = 2'b11;  // PC + 1 (CALL return address)

    // ------------------------------------------------------------------
    // Combinational control decode.
    // ------------------------------------------------------------------
    always_comb begin
        // ---- Deterministic defaults ----
        reg_write_enable   = 1'b0;
        reg_write_addr     = 4'h0;
        reg_write_data_sel = WD_ALU;
        alu_op             = ALU_ADD;
        alu_operand_b_sel  = 1'b0;
        flag_update_enable = 1'b0;
        mem_read_enable    = 1'b0;
        mem_write_enable   = 1'b0;
        pc_next_sel        = PC_SEQ;
        link_write_enable  = 1'b0;
        halt               = 1'b0;
        illegal_instruction= 1'b0;

        // ---- Instruction-specific decode ----
        if (is_nop) begin
            // NOP: nothing happens, PC advances
        end
        else if (is_halt) begin
            halt = 1'b1;
        end
        else if (is_add) begin
            reg_write_enable   = 1'b1;
            reg_write_addr     = rd;
            reg_write_data_sel = WD_ALU;
            alu_op             = ALU_ADD;
            alu_operand_b_sel  = 1'b0;
            flag_update_enable = 1'b1;
        end
        else if (is_sub) begin
            reg_write_enable   = 1'b1;
            reg_write_addr     = rd;
            reg_write_data_sel = WD_ALU;
            alu_op             = ALU_SUB;
            alu_operand_b_sel  = 1'b0;
            flag_update_enable = 1'b1;
        end
        else if (is_and) begin
            reg_write_enable   = 1'b1;
            reg_write_addr     = rd;
            reg_write_data_sel = WD_ALU;
            alu_op             = ALU_AND;
            alu_operand_b_sel  = 1'b0;
            flag_update_enable = 1'b1;
        end
        else if (is_or) begin
            reg_write_enable   = 1'b1;
            reg_write_addr     = rd;
            reg_write_data_sel = WD_ALU;
            alu_op             = ALU_OR;
            alu_operand_b_sel  = 1'b0;
            flag_update_enable = 1'b1;
        end
        else if (is_xor) begin
            reg_write_enable   = 1'b1;
            reg_write_addr     = rd;
            reg_write_data_sel = WD_ALU;
            alu_op             = ALU_XOR;
            alu_operand_b_sel  = 1'b0;
            flag_update_enable = 1'b1;
        end
        else if (is_not) begin
            reg_write_enable   = 1'b1;
            reg_write_addr     = rd;
            reg_write_data_sel = WD_ALU;
            alu_op             = ALU_NOT;
            alu_operand_b_sel  = 1'b0;
            flag_update_enable = 1'b1;
        end
        else if (is_addi) begin
            reg_write_enable   = 1'b1;
            reg_write_addr     = rd;
            reg_write_data_sel = WD_ALU;
            alu_op             = ALU_ADD;
            alu_operand_b_sel  = 1'b1;
            flag_update_enable = 1'b1;
        end
        else if (is_movi) begin
            reg_write_enable   = 1'b1;
            reg_write_addr     = rd;
            reg_write_data_sel = WD_IMM;
            alu_op             = ALU_ADD;
            alu_operand_b_sel  = 1'b0;
            flag_update_enable = 1'b0;
        end
        else if (is_load) begin
            reg_write_enable   = 1'b1;
            reg_write_addr     = rd;
            reg_write_data_sel = WD_MEM;
            alu_op             = ALU_ADD;
            alu_operand_b_sel  = 1'b1;
            flag_update_enable = 1'b0;
            mem_read_enable    = 1'b1;
        end
        else if (is_store) begin
            reg_write_enable   = 1'b0;
            alu_op             = ALU_ADD;
            alu_operand_b_sel  = 1'b1;
            flag_update_enable = 1'b0;
            mem_write_enable   = 1'b1;
        end
        else if (is_ret) begin
            pc_next_sel = PC_RET;
        end
        else if (is_jmp_r) begin
            pc_next_sel = PC_JUMP;
        end
        else if (is_call) begin
            reg_write_enable   = 1'b1;
            reg_write_addr     = 4'hF;   // R15 = link register
            reg_write_data_sel = WD_PC1;
            link_write_enable  = 1'b1;
            pc_next_sel        = PC_JUMP;
        end

        // ---- Branch: PC next-select depends on branch_taken ----
        // (decoder asserts is_branch_op via is_ret/is_jmp_r/is_call above;
        //  plain BRANCH opcode 0xE falls through here)
        // We detect BRANCH by elimination: not any of the above.
        if (!is_nop && !is_halt && !is_add && !is_sub && !is_and && !is_or &&
            !is_xor && !is_not && !is_addi && !is_movi && !is_load &&
            !is_store && !is_ret && !is_jmp_r && !is_call) begin
            // This is the plain BRANCH opcode (0xE)
            pc_next_sel = branch_taken ? PC_BRANCH : PC_SEQ;
        end

        // ---- Illegal instruction ----
        illegal_instruction = is_illegal_opcode;
    end

endmodule
