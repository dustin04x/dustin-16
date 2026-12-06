`timescale 1ns/1ps

module tb_instruction_decoder;

    logic [15:0] instruction;

    logic [3:0]  opcode;
    logic [3:0]  rd, rs1, rs2;
    logic [3:0]  imm4;
    logic [7:0]  imm8;
    logic [3:0]  base, offset4;
    logic [3:0]  cond;
    logic [7:0]  offset8;
    logic [3:0]  subop;

    logic        is_r_format, is_i_format, is_iprime_format, is_m_format;
    logic        is_b_format, is_s_format;
    logic        is_alu_op, is_memory_op, is_branch_op, is_control_op;

    logic        is_add, is_sub, is_and, is_or, is_xor, is_not;
    logic        is_addi, is_movi, is_load, is_store;
    logic        is_nop, is_halt, is_ret, is_jmp_r, is_call;

    logic [3:0]  branch_cond, special_subop;
    logic        is_illegal_opcode, is_reserved_branch_cond, is_reserved_subop;

    dustin16_instruction_decoder dut (
        .instruction(instruction),
        .opcode(opcode),
        .rd(rd), .rs1(rs1), .rs2(rs2),
        .imm4(imm4), .imm8(imm8),
        .base(base), .offset4(offset4),
        .cond(cond), .offset8(offset8),
        .subop(subop),
        .is_r_format(is_r_format), .is_i_format(is_i_format),
        .is_iprime_format(is_iprime_format), .is_m_format(is_m_format),
        .is_b_format(is_b_format), .is_s_format(is_s_format),
        .is_alu_op(is_alu_op), .is_memory_op(is_memory_op),
        .is_branch_op(is_branch_op), .is_control_op(is_control_op),
        .is_add(is_add), .is_sub(is_sub), .is_and(is_and), .is_or(is_or),
        .is_xor(is_xor), .is_not(is_not),
        .is_addi(is_addi), .is_movi(is_movi),
        .is_load(is_load), .is_store(is_store),
        .is_nop(is_nop), .is_halt(is_halt),
        .is_ret(is_ret), .is_jmp_r(is_jmp_r), .is_call(is_call),
        .branch_cond(branch_cond), .special_subop(special_subop),
        .is_illegal_opcode(is_illegal_opcode),
        .is_reserved_branch_cond(is_reserved_branch_cond),
        .is_reserved_subop(is_reserved_subop)
    );

    integer pass_count;
    integer fail_count;
    integer seed;
    integer i;

    task automatic check_field(
        input logic [15:0] inst,
        input logic        exp_r, exp_i, exp_ip, exp_m, exp_b, exp_s,
        input logic        exp_alu, exp_mem, exp_br, exp_ctrl,
        input logic        exp_add, exp_sub, exp_and, exp_or, exp_xor, exp_not,
        input logic        exp_addi, exp_movi, exp_load, exp_store,
        input logic        exp_nop, exp_halt, exp_ret, exp_jmp_r, exp_call,
        input logic        exp_illegal, exp_reserved_br, exp_reserved_sub,
        input string       msg
    );
        begin
            instruction = inst;
            #1;

            if (is_r_format        !== exp_r)        begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_r_format exp=%b act=%b", msg, inst, exp_r, is_r_format);
            end
            else if (is_i_format      !== exp_i)      begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_i_format exp=%b act=%b", msg, inst, exp_i, is_i_format);
            end
            else if (is_iprime_format !== exp_ip)     begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_iprime_format exp=%b act=%b", msg, inst, exp_ip, is_iprime_format);
            end
            else if (is_m_format      !== exp_m)      begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_m_format exp=%b act=%b", msg, inst, exp_m, is_m_format);
            end
            else if (is_b_format      !== exp_b)      begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_b_format exp=%b act=%b", msg, inst, exp_b, is_b_format);
            end
            else if (is_s_format      !== exp_s)      begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_s_format exp=%b act=%b", msg, inst, exp_s, is_s_format);
            end
            else if (is_alu_op        !== exp_alu)    begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_alu_op exp=%b act=%b", msg, inst, exp_alu, is_alu_op);
            end
            else if (is_memory_op     !== exp_mem)    begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_memory_op exp=%b act=%b", msg, inst, exp_mem, is_memory_op);
            end
            else if (is_branch_op     !== exp_br)     begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_branch_op exp=%b act=%b", msg, inst, exp_br, is_branch_op);
            end
            else if (is_control_op    !== exp_ctrl)   begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_control_op exp=%b act=%b", msg, inst, exp_ctrl, is_control_op);
            end
            else if (is_add           !== exp_add)    begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_add exp=%b act=%b", msg, inst, exp_add, is_add);
            end
            else if (is_sub           !== exp_sub)    begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_sub exp=%b act=%b", msg, inst, exp_sub, is_sub);
            end
            else if (is_and           !== exp_and)    begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_and exp=%b act=%b", msg, inst, exp_and, is_and);
            end
            else if (is_or            !== exp_or)     begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_or exp=%b act=%b", msg, inst, exp_or, is_or);
            end
            else if (is_xor           !== exp_xor)    begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_xor exp=%b act=%b", msg, inst, exp_xor, is_xor);
            end
            else if (is_not           !== exp_not)    begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_not exp=%b act=%b", msg, inst, exp_not, is_not);
            end
            else if (is_addi          !== exp_addi)   begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_addi exp=%b act=%b", msg, inst, exp_addi, is_addi);
            end
            else if (is_movi          !== exp_movi)   begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_movi exp=%b act=%b", msg, inst, exp_movi, is_movi);
            end
            else if (is_load          !== exp_load)   begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_load exp=%b act=%b", msg, inst, exp_load, is_load);
            end
            else if (is_store         !== exp_store)  begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_store exp=%b act=%b", msg, inst, exp_store, is_store);
            end
            else if (is_nop           !== exp_nop)    begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_nop exp=%b act=%b", msg, inst, exp_nop, is_nop);
            end
            else if (is_halt          !== exp_halt)   begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_halt exp=%b act=%b", msg, inst, exp_halt, is_halt);
            end
            else if (is_ret           !== exp_ret)    begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_ret exp=%b act=%b", msg, inst, exp_ret, is_ret);
            end
            else if (is_jmp_r         !== exp_jmp_r)  begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_jmp_r exp=%b act=%b", msg, inst, exp_jmp_r, is_jmp_r);
            end
            else if (is_call          !== exp_call)   begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_call exp=%b act=%b", msg, inst, exp_call, is_call);
            end
            else if (is_illegal_opcode !== exp_illegal) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_illegal_opcode exp=%b act=%b", msg, inst, exp_illegal, is_illegal_opcode);
            end
            else if (is_reserved_branch_cond !== exp_reserved_br) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_reserved_branch_cond exp=%b act=%b", msg, inst, exp_reserved_br, is_reserved_branch_cond);
            end
            else if (is_reserved_subop !== exp_reserved_sub) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  inst=%04h  is_reserved_subop exp=%b act=%b", msg, inst, exp_reserved_sub, is_reserved_subop);
            end
            else begin
                pass_count = pass_count + 1;
            end
        end
    endtask

    initial begin
        $dumpfile("build/instruction_decoder.vcd");
        $dumpvars(0, tb_instruction_decoder);

        pass_count = 0;
        fail_count = 0;

        // ----------------------------------------------------------
        // Primary opcode coverage (all 16 opcodes).
        // ----------------------------------------------------------
        check_field(16'h0000, 0,0,0,0,0,0,  0,0,0,1,  0,0,0,0,0,0,  0,0,0,0,  1,0,0,0,0,  0,0,0, "NOP opcode 0x0");
        check_field(16'h1000, 0,0,0,0,0,0,  0,0,0,1,  0,0,0,0,0,0,  0,0,0,0,  0,1,0,0,0,  0,0,0, "HALT opcode 0x1");
        check_field(16'h2123, 1,0,0,0,0,0,  1,0,0,0,  1,0,0,0,0,0,  0,0,0,0,  0,0,0,0,0,  0,0,0, "ADD opcode 0x2");
        check_field(16'h3456, 1,0,0,0,0,0,  1,0,0,0,  0,1,0,0,0,0,  0,0,0,0,  0,0,0,0,0,  0,0,0, "SUB opcode 0x3");
        check_field(16'h4123, 1,0,0,0,0,0,  1,0,0,0,  0,0,1,0,0,0,  0,0,0,0,  0,0,0,0,0,  0,0,0, "AND opcode 0x4");
        check_field(16'h5123, 1,0,0,0,0,0,  1,0,0,0,  0,0,0,1,0,0,  0,0,0,0,  0,0,0,0,0,  0,0,0, "OR opcode 0x5");
        check_field(16'h6123, 1,0,0,0,0,0,  1,0,0,0,  0,0,0,0,1,0,  0,0,0,0,  0,0,0,0,0,  0,0,0, "XOR opcode 0x6");
        check_field(16'h7120, 1,0,0,0,0,0,  1,0,0,0,  0,0,0,0,0,1,  0,0,0,0,  0,0,0,0,0,  0,0,0, "NOT opcode 0x7");
        check_field(16'h8125, 0,1,0,0,0,0,  1,0,0,0,  0,0,0,0,0,0,  1,0,0,0,  0,0,0,0,0,  0,0,0, "ADDI opcode 0x8");
        check_field(16'h9164, 0,0,1,0,0,0,  0,0,0,1,  0,0,0,0,0,0,  0,1,0,0,  0,0,0,0,0,  0,0,0, "MOVI opcode 0x9");
        check_field(16'hA000, 0,0,0,0,0,0,  0,0,0,0,  0,0,0,0,0,0,  0,0,0,0,  0,0,0,0,0,  1,0,0, "Reserved opcode 0xA");
        check_field(16'hB000, 0,0,0,0,0,0,  0,0,0,0,  0,0,0,0,0,0,  0,0,0,0,  0,0,0,0,0,  1,0,0, "Reserved opcode 0xB");
        check_field(16'hC123, 0,0,0,1,0,0,  0,1,0,0,  0,0,0,0,0,0,  0,0,1,0,  0,0,0,0,0,  0,0,0, "LOAD opcode 0xC");
        check_field(16'hD123, 0,0,0,1,0,0,  0,1,0,0,  0,0,0,0,0,0,  0,0,0,1,  0,0,0,0,0,  0,0,0, "STORE opcode 0xD");
        check_field(16'hE00A, 0,0,0,0,1,0,  0,0,1,0,  0,0,0,0,0,0,  0,0,0,0,  0,0,0,0,0,  0,0,0, "BEQ branch opcode 0xE");
        check_field(16'hF200, 0,0,0,0,0,1,  0,0,0,1,  0,0,0,0,0,0,  0,0,0,0,  0,0,1,0,0,  0,0,0, "RET special opcode 0xF");

        // ----------------------------------------------------------
        // Field extraction checks.
        // ----------------------------------------------------------
        instruction = 16'h2123; #1;
        if (opcode    !== 4'h2)  begin fail_count = fail_count + 1; $display("FAIL opcode field exp=2 act=%h", opcode); end
        else if (rd   !== 4'h1)  begin fail_count = fail_count + 1; $display("FAIL rd field exp=1 act=%h", rd); end
        else if (rs1  !== 4'h2)  begin fail_count = fail_count + 1; $display("FAIL rs1 field exp=2 act=%h", rs1); end
        else if (rs2  !== 4'h3)  begin fail_count = fail_count + 1; $display("FAIL rs2 field exp=3 act=%h", rs2); end
        else begin pass_count = pass_count + 1; end

        instruction = 16'h812D; #1;
        if (imm4 !== 4'hD) begin fail_count = fail_count + 1; $display("FAIL imm4 field exp=D act=%h", imm4); end
        else begin pass_count = pass_count + 1; end

        instruction = 16'h9164; #1;
        if (imm8 !== 8'h64) begin fail_count = fail_count + 1; $display("FAIL imm8 field exp=64 act=%h", imm8); end
        else begin pass_count = pass_count + 1; end

        instruction = 16'hC123; #1;
        if (base   !== 4'h2) begin fail_count = fail_count + 1; $display("FAIL base field exp=2 act=%h", base); end
        else if (offset4 !== 4'h3) begin fail_count = fail_count + 1; $display("FAIL offset4 field exp=3 act=%h", offset4); end
        else begin pass_count = pass_count + 1; end

        instruction = 16'hE5FB; #1;
        if (cond    !== 4'h5) begin fail_count = fail_count + 1; $display("FAIL cond field exp=5 act=%h", cond); end
        else if (offset8 !== 8'hFB) begin fail_count = fail_count + 1; $display("FAIL offset8 field exp=FB act=%h", offset8); end
        else begin pass_count = pass_count + 1; end

        instruction = 16'hF450; #1;
        if (subop !== 4'h4) begin fail_count = fail_count + 1; $display("FAIL subop field exp=4 act=%h", subop); end
        else begin pass_count = pass_count + 1; end

        // ----------------------------------------------------------
        // Register field checks: R0 and R15.
        // ----------------------------------------------------------
        instruction = 16'h2000; #1;  // ADD r0, r0, r0
        if (rd !== 4'h0 || rs1 !== 4'h0 || rs2 !== 4'h0) begin
            fail_count = fail_count + 1;
            $display("FAIL R0 fields exp=0,0,0 act=%h,%h,%h", rd, rs1, rs2);
        end else begin pass_count = pass_count + 1; end

        instruction = 16'h2FFF; #1;  // ADD r15, r15, r15
        if (rd !== 4'hF || rs1 !== 4'hF || rs2 !== 4'hF) begin
            fail_count = fail_count + 1;
            $display("FAIL R15 fields exp=F,F,F act=%h,%h,%h", rd, rs1, rs2);
        end else begin pass_count = pass_count + 1; end

        // ----------------------------------------------------------
        // Reserved branch conditions and SPECIAL sub-ops.
        // ----------------------------------------------------------
        instruction = 16'hE900; #1;  // BRANCH cond=1001 (reserved)
        if (!is_reserved_branch_cond) begin
            fail_count = fail_count + 1;
            $display("FAIL reserved branch cond exp=1 act=0");
        end else begin pass_count = pass_count + 1; end

        instruction = 16'hEF00; #1;  // BRANCH cond=1111 (reserved)
        if (!is_reserved_branch_cond) begin
            fail_count = fail_count + 1;
            $display("FAIL reserved branch cond exp=1 act=0");
        end else begin pass_count = pass_count + 1; end

        instruction = 16'hF500; #1;  // SPECIAL subop=0101 (reserved)
        if (!is_reserved_subop) begin
            fail_count = fail_count + 1;
            $display("FAIL reserved special subop exp=1 act=0");
        end else begin pass_count = pass_count + 1; end

        instruction = 16'hFF00; #1;  // SPECIAL subop=1111 (reserved)
        if (!is_reserved_subop) begin
            fail_count = fail_count + 1;
            $display("FAIL reserved special subop exp=1 act=0");
        end else begin pass_count = pass_count + 1; end

        // ----------------------------------------------------------
        // Deterministic pseudo-random tests.
        // ----------------------------------------------------------
        seed = 32'hDEADBEEF;
        repeat (500) begin
            instruction = $unsigned($random(seed)) & 16'hFFFF;
            #1;
            // Cross-check opcode classification consistency.
            if (is_r_format && !is_alu_op) begin
                fail_count = fail_count + 1;
                $display("FAIL random inst=%04h: is_r_format but not is_alu_op", instruction);
            end
            else if (is_i_format && !is_alu_op) begin
                fail_count = fail_count + 1;
                $display("FAIL random inst=%04h: is_i_format but not is_alu_op", instruction);
            end
            else if ((opcode == 4'hA || opcode == 4'hB) && !is_illegal_opcode) begin
                fail_count = fail_count + 1;
                $display("FAIL random inst=%04h: reserved opcode but not illegal", instruction);
            end
            else begin
                pass_count = pass_count + 1;
            end
        end

        // ----------------------------------------------------------
        // Final summary.
        // ----------------------------------------------------------
        $display("---------------------------------------------");
        $display("Instruction decoder verification summary");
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
