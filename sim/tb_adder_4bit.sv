`timescale 1ns/1ps

module tb_adder_4bit;

    logic [3:0] a;
    logic [3:0] b;
    logic carry_in;

    logic [3:0] sum;
    logic carry_out;

    // 5-bit values so the full result (carry_out as the top bit + sum) fits
    // without losing a bit.
    logic [4:0] expected;
    logic [4:0] actual;

    // Bookkeeping for the final report.
    integer pass_count;
    integer fail_count;

    // Loop counters. We use integers on purpose (not the 4-bit a/b signals):
    // a 4-bit counter would wrap 15 -> 0 and never reach 16, giving an infinite
    // loop. An integer can actually count up to 16 and stop.
    integer i_ci;
    integer i_a;
    integer i_b;

    // Hardware we're testing
    dustin16_adder_4bit dut (
        .a(a),
        .b(b),
        .carry_in(carry_in),
        .sum(sum),
        .carry_out(carry_out)
    );

    // Simulation instructions
    initial begin

        $dumpfile("build/adder_4bit.vcd");
        $dumpvars(0, tb_adder_4bit);

        pass_count = 0;
        fail_count = 0;

        // Test every possible input combination with three nested loops:
        //   outer: carry_in = 0..1   (2 values)
        //   middle: a       = 0..15  (16 values)
        //   inner: b        = 0..15  (16 values)
        // Total = 2 * 16 * 16 = 512 cases.
        for (i_ci = 0; i_ci < 2; i_ci = i_ci + 1) begin
            for (i_a = 0; i_a < 16; i_a = i_a + 1) begin
                for (i_b = 0; i_b < 16; i_b = i_b + 1) begin

                    // Drive the inputs for this one case.
                    carry_in = i_ci;
                    a = i_a;
                    b = i_b;

                    // Fixed delay so every case gets its own time slot in the
                    // waveform and simulation time advances predictably.
                    #10;

                    // Expected 5-bit result. The explicit zero-extension
                    // ({4'b0, carry_in}, {1'b0, a}, {1'b0, b}) makes this a clean
                    // 5-bit add, so the final carry-out is included in the answer.
                    expected = {4'b0, carry_in} + {1'b0, a} + {1'b0, b};

                    // Actual result straight from the DUT: carry_out is the top bit.
                    actual = {carry_out, sum};

                    // Use !== (case inequality) so an X or Z on any bit is caught as
                    // a failure. Plain == would silently treat X/Z as "not equal but
                    // unknown" and could let a broken result slip through.
                    if (actual !== expected) begin
                        fail_count = fail_count + 1;
                        $display("FAIL: A=%h B=%h carry_in=%b  expected=%h actual=%h  (expected=%b actual=%b)",
                                 a, b, carry_in, expected, actual, expected, actual);
                    end else begin
                        pass_count = pass_count + 1;
                    end

                end
            end
        end

        // Clear summary so the result is obvious at a glance.
        $display("---------------------------------------------");
        $display("Total tests: %0d", pass_count + fail_count);
        $display("Passed:      %0d", pass_count);
        $display("Failed:      %0d", fail_count);
        $display("---------------------------------------------");

        // Exit with a nonzero status if anything failed so scripts/CI notice.
        if (fail_count > 0)
            $fatal(1, "%0d test(s) failed", fail_count);
        else
            $finish;

    end

endmodule