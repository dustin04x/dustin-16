`timescale 1ns/1ps

module tb_program_counter;

    logic        clk;
    logic        rst;
    logic        write_enable;
    logic [15:0] next_pc;
    logic [15:0] pc;

    dustin16_program_counter dut (
        .clk(clk),
        .rst(rst),
        .write_enable(write_enable),
        .next_pc(next_pc),
        .pc(pc)
    );

        integer pass_count;
        integer fail_count;
        logic [15:0] pc_before;
        integer seed;
        logic [15:0] exp_pc;

    task automatic check_pc(
        input logic [15:0] exp_pc,
        input string       msg
    );
        begin
            #1;
            if (pc !== exp_pc) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  exp_pc=%04h act_pc=%04h", msg, exp_pc, pc);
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
        $dumpfile("build/program_counter.vcd");
        $dumpvars(0, tb_program_counter);

        pass_count = 0;
        fail_count = 0;

        clk = 1'b0;
        rst = 1'b1;
        write_enable = 1'b0;
        next_pc = 16'h0000;

        // ----------------------------------------------------------
        // Reset: PC initializes to zero.
        // ----------------------------------------------------------
        apply_clock;
        check_pc(16'h0000, "reset initializes PC to 0");

        // ----------------------------------------------------------
        // Normal execution: PC advances by one each cycle.
        // ----------------------------------------------------------
        rst = 1'b0;
        write_enable = 1'b1;
        next_pc = 16'h0001;
        apply_clock;
        check_pc(16'h0001, "PC advances to next_pc=1");

        next_pc = 16'h0002;
        apply_clock;
        check_pc(16'h0002, "PC advances to next_pc=2");

        next_pc = 16'h0005;
        apply_clock;
        check_pc(16'h0005, "PC advances to next_pc=5");

        // ----------------------------------------------------------
        // PC hold: write_enable = 0 holds current value.
        // ----------------------------------------------------------
        write_enable = 1'b0;
        next_pc = 16'h00FF;
        apply_clock;
        check_pc(16'h0005, "write_enable=0 holds PC at 5");

        apply_clock;
        check_pc(16'h0005, "write_enable=0 still holds PC at 5");

        // ----------------------------------------------------------
        // Reset takes priority over normal updates.
        // ----------------------------------------------------------
        write_enable = 1'b1;
        next_pc = 16'hABCD;
        rst = 1'b1;
        apply_clock;
        check_pc(16'h0000, "reset takes priority, PC=0 even with next_pc=ABCD");

        // ----------------------------------------------------------
        // Wraparound from 0xFFFF to 0x0000.
        // ----------------------------------------------------------
        rst = 1'b0;
        write_enable = 1'b1;
        next_pc = 16'hFFFF;
        apply_clock;
        check_pc(16'hFFFF, "PC set to 0xFFFF");

        next_pc = 16'h0000;
        apply_clock;
        check_pc(16'h0000, "PC wraps from 0xFFFF to 0x0000");

        // ----------------------------------------------------------
        // Deterministic pseudo-random tests.
        // ----------------------------------------------------------
        seed = 32'hDEADBEEF;
        repeat (200) begin
            rst = 1'b0;
            write_enable = $unsigned($random(seed)) & 1'b1;
            next_pc = $unsigned($random(seed)) & 16'hFFFF;
            pc_before = pc;
            apply_clock;

            if (write_enable)
                exp_pc = next_pc;
            else
                exp_pc = pc_before;

            #1;
            if (pc !== exp_pc) begin
                fail_count = fail_count + 1;
                $display("FAIL random we=%b next_pc=%04h  exp_pc=%04h act_pc=%04h",
                         write_enable, next_pc, exp_pc, pc);
            end
            else begin
                pass_count = pass_count + 1;
            end
        end

        // ----------------------------------------------------------
        // Final summary.
        // ----------------------------------------------------------
        $display("---------------------------------------------");
        $display("Program counter verification summary");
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
