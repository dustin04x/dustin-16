`timescale 1ns/1ps

// Verifies the single-cycle fetch stage.
//
// Contract under test:
//   * PC is the only state; it advances by the selected next-PC source at
//     each rising edge while fetch_enable is high.
//   * `instruction` is combinational and always equals `instruction_in`
//     for the address currently in `pc`.
//   * fetch_valid mirrors fetch_enable.
//   * Active-high synchronous reset forces PC=0 and valid=0.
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

    task automatic apply_clock;
        begin
            clk = 1'b0; #5;
            clk = 1'b1; #5;
        end
    endtask

    task automatic check(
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
            end else if (instruction !== exp_instr) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  exp_instr=%04h act_instr=%04h", msg, exp_instr, instruction);
            end else if (fetch_valid !== exp_valid) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  exp_valid=%b act_valid=%b", msg, exp_valid, fetch_valid);
            end else begin
                pass_count = pass_count + 1;
            end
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

        // Reset: PC = 0, instruction = word at PC, valid = 0.
        apply_clock;
        check(16'h0000, 16'h0000, 1'b0, "reset");

        // Sequential: PC increments by one word each enabled edge.
        rst = 1'b0;
        fetch_enable = 1'b1;
        pc_next_sel = 2'b00;
        instruction_in = 16'h2123;
        apply_clock;
        check(16'h0001, 16'h2123, 1'b1, "seq fetch PC=1");

        instruction_in = 16'h3456;
        apply_clock;
        check(16'h0002, 16'h3456, 1'b1, "seq fetch PC=2");

        // Disabled fetch holds PC and reports invalid.
        fetch_enable = 1'b0;
        instruction_in = 16'hABCD;
        apply_clock;
        check(16'h0002, 16'hABCD, 1'b0, "fetch disabled holds PC");

        // Positive branch displacement.
        fetch_enable = 1'b1;
        pc_next_sel = 2'b01;
        branch_offset_sext = 16'h000A;
        instruction_in = 16'hE00A;
        apply_clock;
        check(16'h000C, 16'hE00A, 1'b1, "branch +10");

        // Negative branch displacement.
        branch_offset_sext = 16'hFFF6;  // -10
        instruction_in = 16'hE5F6;
        apply_clock;
        check(16'h0002, 16'hE5F6, 1'b1, "branch -10");

        // Zero displacement.
        branch_offset_sext = 16'h0000;
        instruction_in = 16'hE000;
        apply_clock;
        check(16'h0002, 16'hE000, 1'b1, "branch +0");

        // Register jump absolute target.
        pc_next_sel = 2'b10;
        reg_jump_target = 16'h1234;
        instruction_in = 16'hF350;
        apply_clock;
        check(16'h1234, 16'hF350, 1'b1, "JMP_R");

        // RET through R15.
        pc_next_sel = 2'b11;
        ret_target = 16'h5678;
        instruction_in = 16'hF200;
        apply_clock;
        check(16'h5678, 16'hF200, 1'b1, "RET");

        // CALL: jump target is the register value.
        pc_next_sel = 2'b10;
        reg_jump_target = 16'h2000;
        instruction_in = 16'hF450;
        apply_clock;
        check(16'h2000, 16'hF450, 1'b1, "CALL target");

        // HALT: external fetch_enable=0 holds PC.
        fetch_enable = 1'b0;
        instruction_in = 16'h1000;
        apply_clock;
        check(16'h2000, 16'h1000, 1'b0, "HALT holds PC");

        // PC wraparound through the jump path.
        fetch_enable = 1'b1;
        pc_next_sel = 2'b10;
        reg_jump_target = 16'hFFFE;
        instruction_in = 16'hF3F0;
        apply_clock;
        check(16'hFFFE, 16'hF3F0, 1'b1, "jump to FFFE");
        pc_next_sel = 2'b00;
        instruction_in = 16'h0000;
        apply_clock;
        check(16'hFFFF, 16'h0000, 1'b1, "seq to FFFF");
        apply_clock;
        check(16'h0000, 16'h0000, 1'b1, "PC wraps FFFF->0000");

        // Reset priority.
        pc_next_sel = 2'b10;
        reg_jump_target = 16'hABCD;
        rst = 1'b1;
        apply_clock;
        check(16'h0000, 16'h0000, 1'b0, "reset priority");

        // Deterministic random controls.
        seed = 32'hC0FFEE;
        rst = 1'b0;
        repeat (500) begin
            logic [15:0] pc_before;
            logic [15:0] exp_pc;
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
            end else begin
                exp_pc = pc_before;
            end
            check(exp_pc, instruction_in, fetch_enable, "random");
        end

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
