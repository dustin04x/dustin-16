`timescale 1ns/1ps

module tb_adder_16bit;

    logic [15:0] a;
    logic [15:0] b;
    logic        carry_in;

    logic [15:0] sum;
    logic        carry_out;

    dustin16_adder_16bit dut (
        .a(a),
        .b(b),
        .carry_in(carry_in),
        .sum(sum),
        .carry_out(carry_out)
    );

    logic [16:0] expected;
    logic [16:0] actual;

    integer pass_count;
    integer fail_count;

    integer seed;

    task automatic run_test(
        input logic [15:0] op_a,
        input logic [15:0] op_b,
        input logic        op_cin
    );
        begin
            a = op_a;
            b = op_b;
            carry_in = op_cin;
            #1;

            expected = {1'b0, op_a} + {1'b0, op_b} + {{16{1'b0}}, op_cin};
            actual   = {carry_out, sum};

            if (actual !== expected) begin
                fail_count = fail_count + 1;
                $display("FAIL: a=%04h b=%04h cin=%b  expected=%05h actual=%05h",
                         op_a, op_b, op_cin, expected, actual);
            end else begin
                pass_count = pass_count + 1;
            end
        end
    endtask

    initial begin
        $dumpfile("build/adder_16bit.vcd");
        $dumpvars(0, tb_adder_16bit);

        pass_count = 0;
        fail_count = 0;
        seed = 32'h12345678;

        // Directed tests.
        run_test(16'h0000, 16'h0000, 1'b0);      // zero + zero
        run_test(16'h0000, 16'h0000, 1'b1);      // zero + zero + carry_in
        run_test(16'hFFFF, 16'h0001, 1'b0);      // max + one: full carry propagation
        run_test(16'h000F, 16'h0001, 1'b0);      // carry stops at 4-bit boundary
        run_test(16'h000F, 16'h0001, 1'b1);      // carry into next 4-bit block
        run_test(16'hAAAA, 16'h5555, 1'b0);      // alternating pattern
        run_test(16'h8000, 16'h8000, 1'b0);      // high-bit overflow
        run_test(16'hFFFF, 16'hFFFF, 1'b0);      // all ones + all ones
        run_test(16'hFFFF, 16'hFFFF, 1'b1);      // max + max + carry_in
        run_test(16'h00FF, 16'h0001, 1'b0);      // byte boundary carry
        run_test(16'hFFF0, 16'h0010, 1'b0);      // exact 16-bit overflow boundary
        run_test(16'h1234, 16'h5678, 1'b1);      // directed mixed case

        // Deterministic pseudo-random tests (reproducible seed).
        repeat (1000) begin
            logic [15:0] ra;
            logic [15:0] rb;
            logic        rc;
            ra = $unsigned($random(seed)) & 16'hFFFF;
            rb = $unsigned($random(seed)) & 16'hFFFF;
            rc = $unsigned($random(seed)) & 1'b1;
            run_test(ra, rb, rc);
        end

        // Final summary.
        $display("---------------------------------------------");
        $display("Total tests: %0d", pass_count + fail_count);
        $display("Passed:      %0d", pass_count);
        $display("Failed:      %0d", fail_count);
        $display("---------------------------------------------");

        if (fail_count > 0)
            $fatal(1, "%0d test(s) failed", fail_count);
        else
            $finish;

    end

endmodule
