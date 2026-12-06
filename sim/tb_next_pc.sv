`timescale 1ns/1ps

module tb_next_pc;

    logic [15:0] current_pc;
    logic [1:0]  pc_next_sel;
    logic [15:0] branch_offset_sext;
    logic [15:0] reg_jump_target;
    logic [15:0] ret_target;
    logic [15:0] next_pc;

    dustin16_next_pc dut (
        .current_pc(current_pc),
        .pc_next_sel(pc_next_sel),
        .branch_offset_sext(branch_offset_sext),
        .reg_jump_target(reg_jump_target),
        .ret_target(ret_target),
        .next_pc(next_pc)
    );

    integer pass_count;
    integer fail_count;
    integer seed;
    logic [15:0] exp_pc;

    task automatic check_next_pc(
        input logic [15:0] exp_pc,
        input string       msg
    );
        begin
            #1;
            if (next_pc !== exp_pc) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  exp_next_pc=%04h act_next_pc=%04h", msg, exp_pc, next_pc);
            end
            else begin
                pass_count = pass_count + 1;
            end
        end
    endtask

    initial begin
        $dumpfile("build/next_pc.vcd");
        $dumpvars(0, tb_next_pc);

        pass_count = 0;
        fail_count = 0;

        // ----------------------------------------------------------
        // pc_next_sel = 00: Sequential (PC + 1)
        // ----------------------------------------------------------
        current_pc = 16'h0000; pc_next_sel = 2'b00;
        check_next_pc(16'h0001, "SEQ pc=0 -> 1");

        current_pc = 16'h0005; pc_next_sel = 2'b00;
        check_next_pc(16'h0006, "SEQ pc=5 -> 6");

        current_pc = 16'h7FFF; pc_next_sel = 2'b00;
        check_next_pc(16'h8000, "SEQ pc=0x7FFF -> 0x8000");

        current_pc = 16'hFFFF; pc_next_sel = 2'b00;
        check_next_pc(16'h0000, "SEQ pc=0xFFFF -> wraparound to 0");

        // ----------------------------------------------------------
        // pc_next_sel = 01: Branch (PC + sext(offset8))
        // ----------------------------------------------------------
        current_pc = 16'h0010; pc_next_sel = 2'b01; branch_offset_sext = 16'h000A;
        check_next_pc(16'h001A, "BRANCH pc=0x10 +10 -> 0x1A");

        current_pc = 16'h0010; pc_next_sel = 2'b01; branch_offset_sext = 16'hFFF6;
        check_next_pc(16'h0006, "BRANCH pc=0x10 -10 -> 0x06");

        current_pc = 16'h0000; pc_next_sel = 2'b01; branch_offset_sext = 16'h0000;
        check_next_pc(16'h0000, "BRANCH pc=0 +0 -> 0");

        current_pc = 16'h0000; pc_next_sel = 2'b01; branch_offset_sext = 16'hFF80;
        check_next_pc(16'hFF80, "BRANCH pc=0 -128 -> 0xFF80");

        current_pc = 16'hFFFF; pc_next_sel = 2'b01; branch_offset_sext = 16'h0001;
        check_next_pc(16'h0000, "BRANCH pc=0xFFFF +1 -> wraparound to 0");

        current_pc = 16'h0000; pc_next_sel = 2'b01; branch_offset_sext = 16'hFFFF;
        check_next_pc(16'hFFFF, "BRANCH pc=0 -1 -> wraps to 0xFFFF");

        // ----------------------------------------------------------
        // pc_next_sel = 10: Register jump
        // ----------------------------------------------------------
        current_pc = 16'h0000; pc_next_sel = 2'b10; reg_jump_target = 16'h1234;
        check_next_pc(16'h1234, "JUMP pc=0 -> reg target 0x1234");

        current_pc = 16'hABCD; pc_next_sel = 2'b10; reg_jump_target = 16'h0000;
        check_next_pc(16'h0000, "JUMP pc=0xABCD -> reg target 0");

        // ----------------------------------------------------------
        // pc_next_sel = 11: Return (R15)
        // ----------------------------------------------------------
        current_pc = 16'h0000; pc_next_sel = 2'b11; ret_target = 16'h5678;
        check_next_pc(16'h5678, "RET pc=0 -> R15=0x5678");

        current_pc = 16'hFFFF; pc_next_sel = 2'b11; ret_target = 16'h0000;
        check_next_pc(16'h0000, "RET pc=0xFFFF -> R15=0");

        // ----------------------------------------------------------
        // Unknown/reserved pc_next_sel: deterministic safe default (sequential)
        // ----------------------------------------------------------
        // Only 2 bits, so all 4 values are valid. But default case handles any
        // unexpected value safely.
        current_pc = 16'h0042; pc_next_sel = 2'b00;
        check_next_pc(16'h0043, "DEFAULT treated as sequential pc=0x42 -> 0x43");

        // ----------------------------------------------------------
        // Deterministic pseudo-random tests.
        // ----------------------------------------------------------
        seed = 32'hBEEFCAFE;
        repeat (500) begin
            current_pc = $unsigned($random(seed)) & 16'hFFFF;
            pc_next_sel = $unsigned($random(seed)) & 2'h3;
            branch_offset_sext = $unsigned($random(seed)) & 16'hFFFF;
            reg_jump_target = $unsigned($random(seed)) & 16'hFFFF;
            ret_target = $unsigned($random(seed)) & 16'hFFFF;
            #1;

            case (pc_next_sel)
                2'b00: exp_pc = current_pc + 16'h0001;
                2'b01: exp_pc = current_pc + branch_offset_sext;
                2'b10: exp_pc = reg_jump_target;
                2'b11: exp_pc = ret_target;
                default: exp_pc = current_pc + 16'h0001;
            endcase

            if (next_pc !== exp_pc) begin
                fail_count = fail_count + 1;
                $display("FAIL random sel=%h pc=%04h off=%04h reg=%04h ret=%04h  exp=%04h act=%04h",
                         pc_next_sel, current_pc, branch_offset_sext, reg_jump_target, ret_target,
                         exp_pc, next_pc);
            end
            else begin
                pass_count = pass_count + 1;
            end
        end

        // ----------------------------------------------------------
        // Final summary.
        // ----------------------------------------------------------
        $display("---------------------------------------------");
        $display("Next-PC selection verification summary");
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
