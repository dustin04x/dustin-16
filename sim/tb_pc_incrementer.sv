`timescale 1ns/1ps

module tb_pc_incrementer;

    logic [15:0] pc;
    logic [15:0] pc_plus1;

    dustin16_pc_incrementer dut (
        .pc(pc),
        .pc_plus1(pc_plus1)
    );

    integer pass_count;
    integer fail_count;
    integer i;
    integer seed;

    task automatic check_increment(
        input logic [15:0] exp_pc,
        input logic [15:0] exp_plus1,
        input string       msg
    );
        begin
            pc = exp_pc;
            #1;
            if (pc_plus1 !== exp_plus1) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  pc=%04h exp_plus1=%04h act_plus1=%04h", msg, exp_pc, exp_plus1, pc_plus1);
            end
            else begin
                pass_count = pass_count + 1;
            end
        end
    endtask

    initial begin
        $dumpfile("build/pc_incrementer.vcd");
        $dumpvars(0, tb_pc_incrementer);

        pass_count = 0;
        fail_count = 0;

        // ----------------------------------------------------------
        // Directed increment tests.
        // ----------------------------------------------------------
        check_increment(16'h0000, 16'h0001, "zero + 1");
        check_increment(16'h0001, 16'h0002, "one + 1");
        check_increment(16'h0007, 16'h0008, "7 + 1");
        check_increment(16'h7FFF, 16'h8000, "0x7FFF + 1");
        check_increment(16'h8000, 16'h8001, "0x8000 + 1");
        check_increment(16'hFFFE, 16'hFFFF, "0xFFFE + 1");
        check_increment(16'hFFFF, 16'h0000, "0xFFFF + 1 -> wraparound");

        // ----------------------------------------------------------
        // Deterministic pseudo-random tests.
        // ----------------------------------------------------------
        seed = 32'hC0FFEE;
        repeat (500) begin
            pc = $unsigned($random(seed)) & 16'hFFFF;
            #1;
            if (pc_plus1 !== (pc + 16'h0001)) begin
                fail_count = fail_count + 1;
                $display("FAIL random pc=%04h  exp_plus1=%04h act_plus1=%04h", pc, pc + 16'h0001, pc_plus1);
            end
            else begin
                pass_count = pass_count + 1;
            end
        end

        // ----------------------------------------------------------
        // Final summary.
        // ----------------------------------------------------------
        $display("---------------------------------------------");
        $display("PC incrementer verification summary");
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
