`timescale 1ns/1ps

module tb_alu_16bit;

    logic [15:0] a;
    logic [15:0] b;
    logic [2:0]  alu_op;

    logic [15:0] result;
    logic        zero;
    logic        negative;
    logic        carry_out;
    logic        overflow;

    dustin16_alu_16bit dut (
        .a(a),
        .b(b),
        .alu_op(alu_op),
        .result(result),
        .zero(zero),
        .negative(negative),
        .carry_out(carry_out),
        .overflow(overflow)
    );

    // Counters: total + per-opcode breakdown.
    integer pass_count;
    integer fail_count;
    integer pass_by_op [7:0];
    integer fail_by_op [7:0];

    integer seed;
    integer i;

    // Reusable self-checking task.
    // Applies inputs, waits for combinational settle, computes expected
    // values independently from the DUT, and compares every output.
    task automatic run_test(
        input logic [15:0] op_a,
        input logic [15:0] op_b,
        input logic [2:0]  op_alu_op
    );
        logic [15:0] exp_result;
        logic        exp_zero;
        logic        exp_negative;
        logic        exp_carry_out;
        logic        exp_overflow;
        logic [16:0] full;
        integer      op_index;
        begin
            op_index = op_alu_op;

            // Drive the DUT.
            a       = op_a;
            b       = op_b;
            alu_op  = op_alu_op;
            #1;   // let combinational logic settle

            // ---- Independent reference model ----
            case (op_alu_op)
                3'b000: begin                          // ADD
                    full             = {1'b0, op_a} + {1'b0, op_b};
                    exp_result       = full[15:0];
                    exp_carry_out    = full[16];
                    exp_overflow     = ~(op_a[15] ^ op_b[15]) &
                                       (full[15] ^ op_a[15]);
                end

                3'b001: begin                          // SUB = a + ~b + 1
                    full             = {1'b0, op_a} + {1'b0, ~op_b} + 17'd1;
                    exp_result       = full[15:0];
                    exp_carry_out    = full[16];       // 1 = no borrow
                    exp_overflow     = (op_a[15] ^ op_b[15]) &
                                       (full[15] ^ op_a[15]);
                end

                3'b010: begin                          // AND
                    exp_result       = op_a & op_b;
                    exp_carry_out    = 1'b0;
                    exp_overflow     = 1'b0;
                end

                3'b011: begin                          // OR
                    exp_result       = op_a | op_b;
                    exp_carry_out    = 1'b0;
                    exp_overflow     = 1'b0;
                end

                3'b100: begin                          // XOR
                    exp_result       = op_a ^ op_b;
                    exp_carry_out    = 1'b0;
                    exp_overflow     = 1'b0;
                end

                3'b101: begin                          // NOT A
                    exp_result       = ~op_a;
                    exp_carry_out    = 1'b0;
                    exp_overflow     = 1'b0;
                end

                default: begin                         // 110, 111 reserved
                    exp_result       = 16'h0000;
                    exp_carry_out    = 1'b0;
                    exp_overflow     = 1'b0;
                end
            endcase

            exp_zero     = (exp_result == 16'h0000);
            exp_negative = exp_result[15];

            // ---- Compare every output against the reference ----
            if (result       !== exp_result) begin
                fail_count      = fail_count + 1;
                fail_by_op[op_index] = fail_by_op[op_index] + 1;
                $display("FAIL op=%b a=%04h b=%04h  result exp=%04h act=%04h",
                         op_alu_op, op_a, op_b, exp_result, result);
            end
            else if (zero          !== exp_zero) begin
                fail_count      = fail_count + 1;
                fail_by_op[op_index] = fail_by_op[op_index] + 1;
                $display("FAIL op=%b a=%04h b=%04h  zero exp=%b act=%b",
                         op_alu_op, op_a, op_b, exp_zero, zero);
            end
            else if (negative      !== exp_negative) begin
                fail_count      = fail_count + 1;
                fail_by_op[op_index] = fail_by_op[op_index] + 1;
                $display("FAIL op=%b a=%04h b=%04h  negative exp=%b act=%b",
                         op_alu_op, op_a, op_b, exp_negative, negative);
            end
            else if (carry_out     !== exp_carry_out) begin
                fail_count      = fail_count + 1;
                fail_by_op[op_index] = fail_by_op[op_index] + 1;
                $display("FAIL op=%b a=%04h b=%04h  carry_out exp=%b act=%b",
                         op_alu_op, op_a, op_b, exp_carry_out, carry_out);
            end
            else if (overflow      !== exp_overflow) begin
                fail_count      = fail_count + 1;
                fail_by_op[op_index] = fail_by_op[op_index] + 1;
                $display("FAIL op=%b a=%04h b=%04h  overflow exp=%b act=%b",
                         op_alu_op, op_a, op_b, exp_overflow, overflow);
            end
            else begin
                pass_count      = pass_count + 1;
                pass_by_op[op_index] = pass_by_op[op_index] + 1;
            end
        end
    endtask

    initial begin
        $dumpfile("build/alu_16bit.vcd");
        $dumpvars(0, tb_alu_16bit);

        pass_count = 0;
        fail_count = 0;
        for (i = 0; i < 8; i = i + 1) begin
            pass_by_op[i] = 0;
            fail_by_op[i] = 0;
        end
        seed = 32'h12345678;

        // ----------------------------------------------------------
        // Directed tests — every operation, boundary-oriented inputs.
        // ----------------------------------------------------------

        // ADD (000)
        run_test(16'h0000, 16'h0000, 3'b000);   // zero + zero
        run_test(16'h0001, 16'h0001, 3'b000);   // 1 + 1
        run_test(16'hFFFF, 16'h0001, 3'b000);   // 0xFFFF + 1 (carry out)
        run_test(16'h7FFF, 16'h0001, 3'b000);   // 0x7FFF + 1 (signed overflow)
        run_test(16'h8000, 16'h8000, 3'b000);   // 0x8000 + 0x8000 (overflow + carry)
        run_test(16'hAAAA, 16'h5555, 3'b000);   // alternating pattern
        run_test(16'hFFFF, 16'hFFFF, 3'b000);   // all ones + all ones

        // SUB (001)
        run_test(16'h0000, 16'h0000, 3'b001);   // zero - zero
        run_test(16'h0005, 16'h0003, 3'b001);   // 5 - 3
        run_test(16'h0003, 16'h0005, 3'b001);   // 3 - 5 (unsigned borrow)
        run_test(16'h0000, 16'h0001, 3'b001);   // 0 - 1 (borrow)
        run_test(16'h8000, 16'h0001, 3'b001);   // 0x8000 - 1 (signed overflow)
        run_test(16'h7FFF, 16'hFFFF, 3'b001);   // 0x7FFF - 0xFFFF (signed overflow)
        run_test(16'hFFFF, 16'hFFFF, 3'b001);   // all ones - all ones = 0

        // AND (010)
        run_test(16'h0000, 16'hFFFF, 3'b010);   // zero & max = 0
        run_test(16'hFFFF, 16'hFFFF, 3'b010);   // max & max = max
        run_test(16'hAAAA, 16'h5555, 3'b010);   // alternating & = 0
        run_test(16'h8000, 16'h8000, 3'b010);   // high bit & itself

        // OR (011)
        run_test(16'h0000, 16'h0000, 3'b011);   // zero | zero = 0
        run_test(16'hFFFF, 16'h0000, 3'b011);   // max | zero = max
        run_test(16'hAAAA, 16'h5555, 3'b011);   // alternating | = all ones
        run_test(16'h8000, 16'h0001, 3'b011);   // high bit | low bit

        // XOR (100)
        run_test(16'h0000, 16'h0000, 3'b100);   // zero ^ zero = 0
        run_test(16'hFFFF, 16'hFFFF, 3'b100);   // max ^ max = 0
        run_test(16'hAAAA, 16'h5555, 3'b100);   // alternating ^ = all ones
        run_test(16'h8000, 16'h8000, 3'b100);   // high bit ^ itself = 0

        // NOT A (101)
        run_test(16'h0000, 16'h0000, 3'b101);   // not zero = max
        run_test(16'hFFFF, 16'h0000, 3'b101);   // not max = zero
        run_test(16'h8000, 16'h0000, 3'b101);   // not high bit

        // Reserved opcodes
        run_test(16'hFFFF, 16'hFFFF, 3'b110);   // reserved 110 -> zero
        run_test(16'h0000, 16'h0000, 3'b111);   // reserved 111 -> zero

        // ----------------------------------------------------------
        // Deterministic pseudo-random tests: 1000 per valid operation.
        // Reproducible seed so failures can be re-run.
        // ----------------------------------------------------------

        repeat (1000) begin
            logic [15:0] ra;
            logic [15:0] rb;
            ra = $unsigned($random(seed)) & 16'hFFFF;
            rb = $unsigned($random(seed)) & 16'hFFFF;
            run_test(ra, rb, 3'b000);   // ADD
        end

        repeat (1000) begin
            logic [15:0] ra;
            logic [15:0] rb;
            ra = $unsigned($random(seed)) & 16'hFFFF;
            rb = $unsigned($random(seed)) & 16'hFFFF;
            run_test(ra, rb, 3'b001);   // SUB
        end

        repeat (1000) begin
            logic [15:0] ra;
            logic [15:0] rb;
            ra = $unsigned($random(seed)) & 16'hFFFF;
            rb = $unsigned($random(seed)) & 16'hFFFF;
            run_test(ra, rb, 3'b010);   // AND
        end

        repeat (1000) begin
            logic [15:0] ra;
            logic [15:0] rb;
            ra = $unsigned($random(seed)) & 16'hFFFF;
            rb = $unsigned($random(seed)) & 16'hFFFF;
            run_test(ra, rb, 3'b011);   // OR
        end

        repeat (1000) begin
            logic [15:0] ra;
            logic [15:0] rb;
            ra = $unsigned($random(seed)) & 16'hFFFF;
            rb = $unsigned($random(seed)) & 16'hFFFF;
            run_test(ra, rb, 3'b100);   // XOR
        end

        repeat (1000) begin
            logic [15:0] ra;
            ra = $unsigned($random(seed)) & 16'hFFFF;
            run_test(ra, 16'h0000, 3'b101);   // NOT A (b unused)
        end

        // ----------------------------------------------------------
        // Final summary, grouped by operation.
        // ----------------------------------------------------------
        $display("---------------------------------------------");
        $display("ALU verification summary");
        $display("---------------------------------------------");
        $display("Total passed: %0d", pass_count);
        $display("Total failed: %0d", fail_count);
        $display("---------------------------------------------");
        $display("Per-opcode results:");
        $display("  000 ADD : passed=%0d failed=%0d", pass_by_op[0], fail_by_op[0]);
        $display("  001 SUB : passed=%0d failed=%0d", pass_by_op[1], fail_by_op[1]);
        $display("  010 AND : passed=%0d failed=%0d", pass_by_op[2], fail_by_op[2]);
        $display("  011 OR  : passed=%0d failed=%0d", pass_by_op[3], fail_by_op[3]);
        $display("  100 XOR : passed=%0d failed=%0d", pass_by_op[4], fail_by_op[4]);
        $display("  101 NOT : passed=%0d failed=%0d", pass_by_op[5], fail_by_op[5]);
        $display("  110 RSV : passed=%0d failed=%0d", pass_by_op[6], fail_by_op[6]);
        $display("  111 RSV : passed=%0d failed=%0d", pass_by_op[7], fail_by_op[7]);
        $display("---------------------------------------------");

        if (fail_count > 0)
            $fatal(1, "%0d test(s) failed", fail_count);
        else
            $finish;

    end

endmodule
