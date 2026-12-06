module dustin16_instruction_decoder (
    input  logic [15:0] instruction,

    // Primary opcode
    output logic [3:0]  opcode,

    // Format R fields
    output logic [3:0]  rd,
    output logic [3:0]  rs1,
    output logic [3:0]  rs2,

    // Format I fields
    output logic [3:0]  imm4,

    // Format I' fields
    output logic [7:0]  imm8,

    // Format M fields
    output logic [3:0]  base,
    output logic [3:0]  offset4,

    // Format B fields
    output logic [3:0]  cond,
    output logic [7:0]  offset8,

    // Format S fields
    output logic [3:0]  subop,

    // Format classification
    output logic        is_r_format,
    output logic        is_i_format,
    output logic        is_iprime_format,
    output logic        is_m_format,
    output logic        is_b_format,
    output logic        is_s_format,

    // Instruction class classification
    output logic        is_alu_op,
    output logic        is_memory_op,
    output logic        is_branch_op,
    output logic        is_control_op,

    // Individual instruction decodes
    output logic        is_add,
    output logic        is_sub,
    output logic        is_and,
    output logic        is_or,
    output logic        is_xor,
    output logic        is_not,
    output logic        is_addi,
    output logic        is_movi,
    output logic        is_load,
    output logic        is_store,
    output logic        is_nop,
    output logic        is_halt,
    output logic        is_ret,
    output logic        is_jmp_r,
    output logic        is_call,

    // Branch condition and SPECIAL sub-opcode
    output logic [3:0]  branch_cond,
    output logic [3:0]  special_subop,

    // Error detection
    output logic        is_illegal_opcode,
    output logic        is_reserved_branch_cond,
    output logic        is_reserved_subop
);

    // ------------------------------------------------------------------
    // Extract primary opcode and all fixed-width fields.
    // ------------------------------------------------------------------
    assign opcode      = instruction[15:12];
    assign rd          = instruction[11:8];
    assign rs1         = instruction[7:4];
    assign rs2         = instruction[3:0];
    assign imm4        = instruction[3:0];
    assign imm8        = instruction[7:0];
    assign base        = instruction[7:4];
    assign offset4     = instruction[3:0];
    assign cond        = instruction[11:8];
    assign offset8     = instruction[7:0];
    assign subop       = instruction[11:8];

    // Branch condition and SPECIAL sub-opcode pass-through.
    assign branch_cond = cond;
    assign special_subop = subop;

    // ------------------------------------------------------------------
    // Format classification based on primary opcode.
    // ------------------------------------------------------------------
    always_comb begin
        is_r_format     = 1'b0;
        is_i_format     = 1'b0;
        is_iprime_format= 1'b0;
        is_m_format     = 1'b0;
        is_b_format     = 1'b0;
        is_s_format     = 1'b0;

        is_alu_op       = 1'b0;
        is_memory_op    = 1'b0;
        is_branch_op    = 1'b0;
        is_control_op   = 1'b0;

        case (opcode)
            4'h0: begin                           // NOP (control)
                is_control_op = 1'b1;
            end
            4'h1: begin                           // HALT (control)
                is_control_op = 1'b1;
            end
            4'h2: begin                           // ADD (R)
                is_r_format  = 1'b1;
                is_alu_op    = 1'b1;
            end
            4'h3: begin                           // SUB (R)
                is_r_format  = 1'b1;
                is_alu_op    = 1'b1;
            end
            4'h4: begin                           // AND (R)
                is_r_format  = 1'b1;
                is_alu_op    = 1'b1;
            end
            4'h5: begin                           // OR (R)
                is_r_format  = 1'b1;
                is_alu_op    = 1'b1;
            end
            4'h6: begin                           // XOR (R)
                is_r_format  = 1'b1;
                is_alu_op    = 1'b1;
            end
            4'h7: begin                           // NOT (R)
                is_r_format  = 1'b1;
                is_alu_op    = 1'b1;
            end
            4'h8: begin                           // ADDI (I)
                is_i_format  = 1'b1;
                is_alu_op    = 1'b1;
            end
            4'h9: begin                           // MOVI (I')
                is_iprime_format = 1'b1;
                is_control_op  = 1'b1;
            end
            4'hA: begin                           // Reserved
                // No format, no class
            end
            4'hB: begin                           // Reserved
                // No format, no class
            end
            4'hC: begin                           // LOAD (M)
                is_m_format   = 1'b1;
                is_memory_op  = 1'b1;
            end
            4'hD: begin                           // STORE (M)
                is_m_format   = 1'b1;
                is_memory_op  = 1'b1;
            end
            4'hE: begin                           // BRANCH (B)
                is_b_format   = 1'b1;
                is_branch_op  = 1'b1;
            end
            4'hF: begin                           // SPECIAL (S)
                is_s_format   = 1'b1;
                is_control_op = 1'b1;
            end
            default: begin
                // All 16 opcodes covered above; default is unreachable.
            end
        endcase
    end

    // ------------------------------------------------------------------
    // Individual instruction decodes.
    // ------------------------------------------------------------------
    assign is_add   = is_r_format && (opcode == 4'h2);
    assign is_sub   = is_r_format && (opcode == 4'h3);
    assign is_and   = is_r_format && (opcode == 4'h4);
    assign is_or    = is_r_format && (opcode == 4'h5);
    assign is_xor   = is_r_format && (opcode == 4'h6);
    assign is_not   = is_r_format && (opcode == 4'h7);
    assign is_addi  = is_i_format;
    assign is_movi  = is_iprime_format;
    assign is_load  = is_m_format && (opcode == 4'hC);
    assign is_store = is_m_format && (opcode == 4'hD);
    assign is_nop   = (opcode == 4'h0) || (is_s_format && (subop == 4'h0));
    assign is_halt  = (opcode == 4'h1) || (is_s_format && (subop == 4'h1));
    assign is_ret   = is_s_format && (subop == 4'h2);
    assign is_jmp_r = is_s_format && (subop == 4'h3);
    assign is_call  = is_s_format && (subop == 4'h4);

    // ------------------------------------------------------------------
    // Error detection.
    // ------------------------------------------------------------------
    assign is_illegal_opcode = (opcode == 4'hA) || (opcode == 4'hB);

    // Reserved branch conditions: 1001-1111 (JMP is 1000, valid).
    assign is_reserved_branch_cond = is_b_format && (cond >= 4'h9) && (cond <= 4'hF);

    // Reserved SPECIAL sub-operations: 0101-1111.
    assign is_reserved_subop = is_s_format && (subop >= 4'h5) && (subop <= 4'hF);

endmodule
