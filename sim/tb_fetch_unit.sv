`timescale 1ns/1ps

module tb_fetch_unit;

    logic        clk;
    logic        rst;
    logic        fetch_enable;
    logic [1:0]  pc_next_sel;
    logic [15:0] branch_offset_sext;
    logic [15:0] reg_jump_target;
    logic [15:0] ret_target;
    logic [15:0] instruction_in;
    logic [15:0] pc;
    logic [15:0] instruction;
    logic        fetch_valid;

    dustin16_fetch_unit dut (
        .clk(clk),
        .rst(rst),
        .fetch_enable(fetch_enable),
        .pc_next_sel(pc_next_sel),
        .branch_offset_sext(branch_offset_sext),
        .reg_jump_target(reg_jump_target),
        .ret_target(ret_target),
        .instruction_in(instruction_in),
        .pc(pc),
        .instruction(instruction),
        .fetch_valid(fetch_valid)
    );

    integer pass_count;
    integer fail_count;
    integer seed;
    logic [15:0] pc_before;
    logic [15:0] exp_pc;
    logic [15:0] exp_instr;
    logic [15:0] exp_instr_hold;
    logic        exp_valid;

    task automatic check_fetch(
        input logic [15:0] exp_pc,
        input logic [15:0] exp_instr,
        input logic        exp_valid,
        input string       msg
    );
        begin
            #1;
            if (pc !== exp_pc) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  exp_pc=%04h act_pc=%04h", msg, exp_pc, pc);
            end
            else if (instruction !== exp_instr) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  exp_instr=%04h act_instr=%04h", msg, exp_instr, instruction);
            end
            else if (fetch_valid !== exp_valid) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  exp_valid=%b act_valid=%b", msg, exp_valid, fetch_valid);
            end
            else begin
                pass_count = pass_count + 1;
            end
        end
    endtask

    task automatic apply_clock;
        begin
            clk = 1'b0; #5;
            clk = 1'b1; #5;
        end
    endtask

    initial begin
        $dumpfile("build/fetch_unit.vcd");
        $dumpvars(0, tb_fetch_unit);

        pass_count = 0;
        fail_count = 0;

        clk = 1'b0;
        rst = 1'b1;
        fetch_enable = 1'b0;
        pc_next_sel = 2'b00;
        branch_offset_sext = 16'h0000;
        reg_jump_target = 16'h0000;
        ret_target = 16'h0000;
        instruction_in = 16'h0000;

        // ----------------------------------------------------------
        // Reset: PC = 0, fetch_valid = 0.
        // ----------------------------------------------------------
        apply_clock;
        check_fetch(16'h0000, 16'h0000, 1'b0, "reset: PC=0, valid=0");

        // ----------------------------------------------------------
        // Normal sequential fetch: PC advances by 1 each cycle.
        // ----------------------------------------------------------
        rst = 1'b0;
        fetch_enable = 1'b1;
        pc_next_sel = 2'b00;
        instruction_in = 16'h2123;
        apply_clock;
        check_fetch(16'h0001, 16'h2123, 1'b1, "seq fetch: PC=1, instr=0x2123");

        instruction_in = 16'h3456;
        apply_clock;
        check_fetch(16'h0002, 16'h3456, 1'b1, "seq fetch: PC=2, instr=0x3456");

        // ----------------------------------------------------------
        // fetch_enable = 0: PC holds, fetch_valid = 0.
        // ----------------------------------------------------------
        fetch_enable = 1'b0;
        instruction_in = 16'hABCD;
        apply_clock;
        check_fetch(16'h0002, 16'h3456, 1'b0, "fetch_enable=0: PC holds at 2, valid=0, instr holds");

        // ----------------------------------------------------------
        // Positive branch offset.
        // ----------------------------------------------------------
        fetch_enable = 1'b1;
        pc_next_sel = 2'b01;
        branch_offset_sext = 16'h000A;
        instruction_in = 16'hE00A;
        apply_clock;
        check_fetch(16'h000C, 16'hE00A, 1'b1, "branch +10: PC=2+10=0x0C");

        // ----------------------------------------------------------
        // Negative branch offset.
        // ----------------------------------------------------------
        pc_next_sel = 2'b01;
        branch_offset_sext = 16'hFFF6;  // -10
        instruction_in = 16'hE5F6;
        apply_clock;
        check_fetch(16'h0002, 16'hE5F6, 1'b1, "branch -10: PC=0x0C-10=0x02");

        // ----------------------------------------------------------
        // Branch offset zero.
        // ----------------------------------------------------------
        pc_next_sel = 2'b01;
        branch_offset_sext = 16'h0000;
        instruction_in = 16'hE000;
        apply_clock;
        check_fetch(16'h0002, 16'hE000, 1'b1, "branch +0: PC stays at 2");

        // ----------------------------------------------------------
        // Branch at address zero.
        // Jump to 0, then test sequential from 0.
        // ----------------------------------------------------------
        pc_next_sel = 2'b10;
        reg_jump_target = 16'h0000;
        instruction_in = 16'h0000;
        apply_clock;
        check_fetch(16'h0000, 16'h0000, 1'b1, "jump to PC=0");

        pc_next_sel = 2'b00;
        branch_offset_sext = 16'h0000;
        instruction_in = 16'h1000;
        apply_clock;
        check_fetch(16'h0001, 16'h1000, 1'b1, "seq from PC=0: PC=1");

        // ----------------------------------------------------------
        // Branch near 0xFFFF: wrap.
        // ----------------------------------------------------------
        // Set PC to 0xFFFE via sequential from 0xFFFD.
        // Easier: use jump to 0xFFFE.
        pc_next_sel = 2'b10;
        reg_jump_target = 16'hFFFE;
        instruction_in = 16'hF3F0;
        apply_clock;
        check_fetch(16'hFFFE, 16'hF3F0, 1'b1, "jump to 0xFFFE");

        // Now branch +2 from 0xFFFE should wrap to 0x0000.
        pc_next_sel = 2'b01;
        branch_offset_sext = 16'h0002;
        instruction_in = 16'hE802;
        apply_clock;
        check_fetch(16'h0000, 16'hE802, 1'b1, "branch +2 from 0xFFFE -> wrap to 0x0000");

        // ----------------------------------------------------------
        // Register jump.
        // ----------------------------------------------------------
        pc_next_sel = 2'b10;
        reg_jump_target = 16'h1234;
        instruction_in = 16'hF350;
        apply_clock;
        check_fetch(16'h1234, 16'hF350, 1'b1, "jump to reg target 0x1234");

        // ----------------------------------------------------------
        // RET through R15.
        // ----------------------------------------------------------
        pc_next_sel = 2'b11;
        ret_target = 16'h5678;
        instruction_in = 16'hF200;
        apply_clock;
        check_fetch(16'h5678, 16'hF200, 1'b1, "RET to R15=0x5678");

        // ----------------------------------------------------------
        // CALL target selection (PC_JUMP via reg_jump_target).
        // link_write_enable (R15 <- PC+1) is handled by control_unit/register_file,
        // not by the fetch unit. The fetch unit just routes reg_jump_target.
        // ----------------------------------------------------------
        pc_next_sel = 2'b10;
        reg_jump_target = 16'h2000;
        instruction_in = 16'hF450;
        apply_clock;
        check_fetch(16'h2000, 16'hF450, 1'b1, "CALL jump to target 0x2000");

        // ----------------------------------------------------------
        // Halt holds PC (fetch_enable=0).
        // ----------------------------------------------------------
        fetch_enable = 1'b0;
        pc_next_sel = 2'b00;
        instruction_in = 16'h1000;
        apply_clock;
        check_fetch(16'h2000, 16'hF450, 1'b0, "HALT: fetch_enable=0 holds PC at 0x2000");

        // ----------------------------------------------------------
        // Reset takes priority.
        // ----------------------------------------------------------
        fetch_enable = 1'b1;
        pc_next_sel = 2'b10;
        reg_jump_target = 16'hABCD;
        rst = 1'b1;
        apply_clock;
        check_fetch(16'h0000, 16'h0000, 1'b0, "reset: PC=0 even with jump target 0xABCD");

        // ----------------------------------------------------------
        // Deterministic pseudo-random tests.
        // ----------------------------------------------------------
        seed = 32'hC0FFEE;
        exp_instr_hold = 16'h0000;
        repeat (300) begin
            rst = 1'b0;
            fetch_enable = $unsigned($random(seed)) & 1'b1;
            pc_next_sel = $unsigned($random(seed)) & 2'h3;
            branch_offset_sext = $unsigned($random(seed)) & 16'hFFFF;
            reg_jump_target = $unsigned($random(seed)) & 16'hFFFF;
            ret_target = $unsigned($random(seed)) & 16'hFFFF;
            instruction_in = $unsigned($random(seed)) & 16'hFFFF;
            pc_before = pc;
            apply_clock;

            if (fetch_enable) begin
                case (pc_next_sel)
                    2'b00: exp_pc = pc_before + 16'h0001;
                    2'b01: exp_pc = pc_before + branch_offset_sext;
                    2'b10: exp_pc = reg_jump_target;
                    2'b11: exp_pc = ret_target;
                    default: exp_pc = pc_before + 16'h0001;
                endcase
                exp_instr_hold = instruction_in;
            end else begin
                exp_pc = pc_before;
            end
            exp_instr = exp_instr_hold;
            exp_valid = fetch_enable;

            #1;
            if (pc !== exp_pc) begin
                fail_count = fail_count + 1;
                $display("FAIL random fe=%b sel=%h pc=%04h off=%04h reg=%04h ret=%04h  exp_pc=%04h act_pc=%04h",
                         fetch_enable, pc_next_sel, pc_before, branch_offset_sext, reg_jump_target, ret_target,
                         exp_pc, pc);
            end
            else if (instruction !== exp_instr) begin
                fail_count = fail_count + 1;
                $display("FAIL random  exp_instr=%04h act_instr=%04h", exp_instr, instruction);
            end
            else if (fetch_valid !== exp_valid) begin
                fail_count = fail_count + 1;
                $display("FAIL random  exp_valid=%b act_valid=%b", exp_valid, fetch_valid);
            end
            else begin
                pass_count = pass_count + 1;
            end
        end

        // ----------------------------------------------------------
        // Final summary.
        // ----------------------------------------------------------
        $display("---------------------------------------------");
        $display("Fetch unit verification summary");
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
