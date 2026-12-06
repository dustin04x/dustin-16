`timescale 1ns/1ps

module tb_control_unit;

    // ---- Instruction classification inputs ----
    logic        is_add, is_sub, is_and, is_or, is_xor, is_not;
    logic        is_addi, is_movi, is_load, is_store;
    logic        is_nop, is_halt, is_ret, is_jmp_r, is_call;

    logic [3:0]  rd;

    // ---- Branch decision input ----
    logic        branch_taken;

    // ---- Error flags input ----
    logic        is_illegal_opcode;

    // ---- Control outputs ----
    logic        reg_write_enable;
    logic [3:0]  reg_write_addr;
    logic [1:0]  reg_write_data_sel;
    logic [2:0]  alu_op;
    logic        alu_operand_b_sel;
    logic        flag_update_enable;
    logic        mem_read_enable;
    logic        mem_write_enable;
    logic [1:0]  pc_next_sel;
    logic        link_write_enable;
    logic        halt;
    logic        illegal_instruction;

    dustin16_control_unit dut (
        .is_add(is_add), .is_sub(is_sub), .is_and(is_and), .is_or(is_or),
        .is_xor(is_xor), .is_not(is_not),
        .is_addi(is_addi), .is_movi(is_movi),
        .is_load(is_load), .is_store(is_store),
        .is_nop(is_nop), .is_halt(is_halt),
        .is_ret(is_ret), .is_jmp_r(is_jmp_r), .is_call(is_call),
        .rd(rd),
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
        .pc_next_sel(pc_next_sel),
        .link_write_enable(link_write_enable),
        .halt(halt),
        .illegal_instruction(illegal_instruction)
    );

    integer pass_count;
    integer fail_count;
    integer seed;

    task automatic check_control(
        input logic        exp_add, exp_sub, exp_and, exp_or, exp_xor, exp_not,
        input logic        exp_addi, exp_movi, exp_load, exp_store,
        input logic        exp_nop, exp_halt, exp_ret, exp_jmp_r, exp_call,
        input logic [3:0]  exp_rd,
        input logic        exp_branch_taken,
        input logic        exp_illegal,
        // Expected outputs
        input logic        exp_reg_we,
        input logic [3:0]  exp_reg_wa,
        input logic [1:0]  exp_reg_wd_sel,
        input logic [2:0]  exp_alu_op,
        input logic        exp_alu_b_sel,
        input logic        exp_flag_we,
        input logic        exp_mem_rd,
        input logic        exp_mem_wr,
        input logic [1:0]  exp_pc_sel,
        input logic        exp_link_we,
        input logic        exp_halt_out,
        input logic        exp_illegal_instr,
        input string       msg
    );
        begin
            is_add             = exp_add;
            is_sub             = exp_sub;
            is_and             = exp_and;
            is_or              = exp_or;
            is_xor             = exp_xor;
            is_not             = exp_not;
            is_addi            = exp_addi;
            is_movi            = exp_movi;
            is_load            = exp_load;
            is_store           = exp_store;
            is_nop             = exp_nop;
            is_halt            = exp_halt;
            is_ret             = exp_ret;
            is_jmp_r           = exp_jmp_r;
            is_call            = exp_call;
            rd                 = exp_rd;
            branch_taken       = exp_branch_taken;
            is_illegal_opcode  = exp_illegal;
            #1;

            if (reg_write_enable   !== exp_reg_we)   begin
                fail_count = fail_count + 1;
                $display("FAIL %s  reg_write_enable exp=%b act=%b", msg, exp_reg_we, reg_write_enable);
            end
            else if (reg_write_addr !== exp_reg_wa) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  reg_write_addr exp=%h act=%h", msg, exp_reg_wa, reg_write_addr);
            end
            else if (reg_write_data_sel !== exp_reg_wd_sel) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  reg_write_data_sel exp=%h act=%h", msg, exp_reg_wd_sel, reg_write_data_sel);
            end
            else if (alu_op !== exp_alu_op) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  alu_op exp=%h act=%h", msg, exp_alu_op, alu_op);
            end
            else if (alu_operand_b_sel !== exp_alu_b_sel) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  alu_operand_b_sel exp=%b act=%b", msg, exp_alu_b_sel, alu_operand_b_sel);
            end
            else if (flag_update_enable !== exp_flag_we) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  flag_update_enable exp=%b act=%b", msg, exp_flag_we, flag_update_enable);
            end
            else if (mem_read_enable !== exp_mem_rd) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  mem_read_enable exp=%b act=%b", msg, exp_mem_rd, mem_read_enable);
            end
            else if (mem_write_enable !== exp_mem_wr) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  mem_write_enable exp=%b act=%b", msg, exp_mem_wr, mem_write_enable);
            end
            else if (pc_next_sel !== exp_pc_sel) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  pc_next_sel exp=%h act=%h", msg, exp_pc_sel, pc_next_sel);
            end
            else if (link_write_enable !== exp_link_we) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  link_write_enable exp=%b act=%b", msg, exp_link_we, link_write_enable);
            end
            else if (halt !== exp_halt_out) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  halt exp=%b act=%b", msg, exp_halt_out, halt);
            end
            else if (illegal_instruction !== exp_illegal_instr) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  illegal_instruction exp=%b act=%b", msg, exp_illegal_instr, illegal_instruction);
            end
            else begin
                pass_count = pass_count + 1;
            end
        end
    endtask

    // Convenience macros for control field expectations
    localparam logic [1:0] WD_ALU  = 2'b00;
    localparam logic [1:0] WD_IMM  = 2'b01;
    localparam logic [1:0] WD_MEM  = 2'b10;
    localparam logic [1:0] WD_PC1  = 2'b11;

    localparam logic [2:0] ALU_ADD = 3'b000;
    localparam logic [2:0] ALU_SUB = 3'b001;
    localparam logic [2:0] ALU_AND = 3'b010;
    localparam logic [2:0] ALU_OR  = 3'b011;
    localparam logic [2:0] ALU_XOR = 3'b100;
    localparam logic [2:0] ALU_NOT = 3'b101;

    localparam logic [1:0] PC_SEQ   = 2'b00;
    localparam logic [1:0] PC_BRANCH= 2'b01;
    localparam logic [1:0] PC_JUMP  = 2'b10;
    localparam logic [1:0] PC_RET   = 2'b11;

    initial begin
        $dumpfile("build/control_unit.vcd");
        $dumpvars(0, tb_control_unit);

        pass_count = 0;
        fail_count = 0;

        // ----------------------------------------------------------
        // NOP: nothing happens, PC sequential.
        // ----------------------------------------------------------
        check_control(0,0,0,0,0,0,  0,0,0,0,  1,0,0,0,0,  4'h0,  0,  0,
                      0, 4'h0, WD_ALU, ALU_ADD, 0, 0, 0, 0, PC_SEQ, 0, 0, 0,
                      "NOP");

        // ----------------------------------------------------------
        // HALT.
        // ----------------------------------------------------------
        check_control(0,0,0,0,0,0,  0,0,0,0,  0,1,0,0,0,  4'h0,  0,  0,
                      0, 4'h0, WD_ALU, ALU_ADD, 0, 0, 0, 0, PC_SEQ, 0, 1, 0,
                      "HALT");

        // ----------------------------------------------------------
        // ADD r1, r2, r3: ALU_ADD, rd=1, flags update, PC sequential.
        // ----------------------------------------------------------
        check_control(1,0,0,0,0,0,  0,0,0,0,  0,0,0,0,0,  4'h1,  0,  0,
                      1, 4'h1, WD_ALU, ALU_ADD, 0, 1, 0, 0, PC_SEQ, 0, 0, 0,
                      "ADD");

        // ----------------------------------------------------------
        // SUB: ALU_SUB, flags update.
        // ----------------------------------------------------------
        check_control(0,1,0,0,0,0,  0,0,0,0,  0,0,0,0,0,  4'h2,  0,  0,
                      1, 4'h2, WD_ALU, ALU_SUB, 0, 1, 0, 0, PC_SEQ, 0, 0, 0,
                      "SUB");

        // ----------------------------------------------------------
        // AND: ALU_AND, flags update (C=0,V=0 but flag_update_enable=1).
        // ----------------------------------------------------------
        check_control(0,0,1,0,0,0,  0,0,0,0,  0,0,0,0,0,  4'h3,  0,  0,
                      1, 4'h3, WD_ALU, ALU_AND, 0, 1, 0, 0, PC_SEQ, 0, 0, 0,
                      "AND");

        // ----------------------------------------------------------
        // OR: ALU_OR, flags update.
        // ----------------------------------------------------------
        check_control(0,0,0,1,0,0,  0,0,0,0,  0,0,0,0,0,  4'h4,  0,  0,
                      1, 4'h4, WD_ALU, ALU_OR,  0, 1, 0, 0, PC_SEQ, 0, 0, 0,
                      "OR");

        // ----------------------------------------------------------
        // XOR: ALU_XOR, flags update.
        // ----------------------------------------------------------
        check_control(0,0,0,0,1,0,  0,0,0,0,  0,0,0,0,0,  4'h5,  0,  0,
                      1, 4'h5, WD_ALU, ALU_XOR, 0, 1, 0, 0, PC_SEQ, 0, 0, 0,
                      "XOR");

        // ----------------------------------------------------------
        // NOT: ALU_NOT, flags update.
        // ----------------------------------------------------------
        check_control(0,0,0,0,0,1,  0,0,0,0,  0,0,0,0,0,  4'h6,  0,  0,
                      1, 4'h6, WD_ALU, ALU_NOT, 0, 1, 0, 0, PC_SEQ, 0, 0, 0,
                      "NOT");

        // ----------------------------------------------------------
        // ADDI: ALU_ADD, operand B from immediate, flags update.
        // ----------------------------------------------------------
        check_control(0,0,0,0,0,0,  1,0,0,0,  0,0,0,0,0,  4'h7,  0,  0,
                      1, 4'h7, WD_ALU, ALU_ADD, 1, 1, 0, 0, PC_SEQ, 0, 0, 0,
                      "ADDI");

        // ----------------------------------------------------------
        // MOVI: WD_IMM, no flags update.
        // ----------------------------------------------------------
        check_control(0,0,0,0,0,0,  0,1,0,0,  0,0,0,0,0,  4'h8,  0,  0,
                      1, 4'h8, WD_IMM, ALU_ADD, 0, 0, 0, 0, PC_SEQ, 0, 0, 0,
                      "MOVI");

        // ----------------------------------------------------------
        // LOAD: ALU_ADD for address, operand B from immediate,
        //       WD_MEM, mem read, no flags update.
        // ----------------------------------------------------------
        check_control(0,0,0,0,0,0,  0,0,1,0,  0,0,0,0,0,  4'h9,  0,  0,
                      1, 4'h9, WD_MEM, ALU_ADD, 1, 0, 1, 0, PC_SEQ, 0, 0, 0,
                      "LOAD");

        // ----------------------------------------------------------
        // STORE: ALU_ADD for address, operand B from immediate,
        //        mem write, no reg write, no flags update.
        // ----------------------------------------------------------
        check_control(0,0,0,0,0,0,  0,0,0,1,  0,0,0,0,0,  4'hA,  0,  0,
                      0, 4'h0, WD_ALU, ALU_ADD, 1, 0, 0, 1, PC_SEQ, 0, 0, 0,
                      "STORE");

        // ----------------------------------------------------------
        // CALL: write PC+1 to R15 (WD_PC1), link write, PC jump.
        // ----------------------------------------------------------
        check_control(0,0,0,0,0,0,  0,0,0,0,  0,0,0,0,1,  4'hF,  0,  0,
                      1, 4'hF, WD_PC1, ALU_ADD, 0, 0, 0, 0, PC_JUMP, 1, 0, 0,
                      "CALL");

        // ----------------------------------------------------------
        // RET: PC from R15.
        // ----------------------------------------------------------
        check_control(0,0,0,0,0,0,  0,0,0,0,  0,0,1,0,0,  4'h0,  0,  0,
                      0, 4'h0, WD_ALU, ALU_ADD, 0, 0, 0, 0, PC_RET, 0, 0, 0,
                      "RET");

        // ----------------------------------------------------------
        // JMP_R: PC from register.
        // ----------------------------------------------------------
        check_control(0,0,0,0,0,0,  0,0,0,0,  0,0,0,1,0,  4'h0,  0,  0,
                      0, 4'h0, WD_ALU, ALU_ADD, 0, 0, 0, 0, PC_JUMP, 0, 0, 0,
                      "JMP_R");

        // ----------------------------------------------------------
        // Branch taken: PC_BRANCH.
        // ----------------------------------------------------------
        check_control(0,0,0,0,0,0,  0,0,0,0,  0,0,0,0,0,  4'h0,  1,  0,
                      0, 4'h0, WD_ALU, ALU_ADD, 0, 0, 0, 0, PC_BRANCH, 0, 0, 0,
                      "BRANCH taken");

        // ----------------------------------------------------------
        // Branch not taken: PC sequential.
        // ----------------------------------------------------------
        check_control(0,0,0,0,0,0,  0,0,0,0,  0,0,0,0,0,  4'h0,  0,  0,
                      0, 4'h0, WD_ALU, ALU_ADD, 0, 0, 0, 0, PC_SEQ, 0, 0, 0,
                      "BRANCH not taken");

        // ----------------------------------------------------------
        // Illegal opcode.
        // ----------------------------------------------------------
        check_control(0,0,0,0,0,0,  0,0,0,0,  0,0,0,0,0,  4'h0,  0,  1,
                      0, 4'h0, WD_ALU, ALU_ADD, 0, 0, 0, 0, PC_SEQ, 0, 0, 1,
                      "Illegal opcode");

        // ----------------------------------------------------------
        // Register 0 and register 15 as destination.
        // ----------------------------------------------------------
        check_control(1,0,0,0,0,0,  0,0,0,0,  0,0,0,0,0,  4'h0,  0,  0,
                      1, 4'h0, WD_ALU, ALU_ADD, 0, 1, 0, 0, PC_SEQ, 0, 0, 0,
                      "ADD rd=R0");
        check_control(1,0,0,0,0,0,  0,0,0,0,  0,0,0,0,0,  4'hF,  0,  0,
                      1, 4'hF, WD_ALU, ALU_ADD, 0, 1, 0, 0, PC_SEQ, 0, 0, 0,
                      "ADD rd=R15");

        // ----------------------------------------------------------
        // Final summary.
        // ----------------------------------------------------------
        $display("---------------------------------------------");
        $display("Control unit verification summary");
        $display("---------------------------------------------");
        $display("Total passed: %0d", pass_count);
        $display("Total failed: %0d", fail_count);
        $display("---------------------------------------------");

        if (fail_count > 0)
            $fatal(1, "%0d test(s) failed", fail_count);
        else
            $finish;
    end

endmodule
