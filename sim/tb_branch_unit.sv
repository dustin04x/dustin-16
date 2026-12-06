`timescale 1ns/1ps

module tb_branch_unit;

    logic [3:0]  cond;
    logic        zero;
    logic        negative;
    logic        carry_out;
    logic        overflow;

    logic        taken;
    logic        is_valid;

    dustin16_branch_unit dut (
        .cond(cond), .zero(zero), .negative(negative),
        .carry_out(carry_out), .overflow(overflow),
        .taken(taken), .is_valid(is_valid)
    );

    integer pass_count;
    integer fail_count;
    integer seed;
    logic exp_taken;
    logic exp_valid;

    task automatic check_branch(
        input logic [3:0]  exp_cond,
        input logic        exp_z, exp_n, exp_c, exp_v,
        input logic        exp_taken,
        input logic        exp_valid,
        input string       msg
    );
        begin
            cond     = exp_cond;
            zero     = exp_z;
            negative = exp_n;
            carry_out= exp_c;
            overflow = exp_v;
            #1;
            if (taken   !== exp_taken) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  taken exp=%b act=%b", msg, exp_taken, taken);
            end
            else if (is_valid !== exp_valid) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  is_valid exp=%b act=%b", msg, exp_valid, is_valid);
            end
            else begin
                pass_count = pass_count + 1;
            end
        end
    endtask

    initial begin
        $dumpfile("build/branch_unit.vcd");
        $dumpvars(0, tb_branch_unit);

        pass_count = 0;
        fail_count = 0;

        // ----------------------------------------------------------
        // BEQ: Z == 1
        // ----------------------------------------------------------
        check_branch(4'h0, 1, 0, 0, 0,  1, 1, "BEQ Z=1  -> taken");
        check_branch(4'h0, 0, 0, 0, 0,  0, 1, "BEQ Z=0  -> not taken");
        check_branch(4'h0, 1, 1, 1, 1,  1, 1, "BEQ Z=1 all flags set -> taken");

        // ----------------------------------------------------------
        // BNE: Z == 0
        // ----------------------------------------------------------
        check_branch(4'h1, 0, 0, 0, 0,  1, 1, "BNE Z=0 -> taken");
        check_branch(4'h1, 1, 0, 0, 0,  0, 1, "BNE Z=1 -> not taken");

        // ----------------------------------------------------------
        // BMI: N == 1
        // ----------------------------------------------------------
        check_branch(4'h2, 0, 1, 0, 0,  1, 1, "BMI N=1 -> taken");
        check_branch(4'h2, 0, 0, 0, 0,  0, 1, "BMI N=0 -> not taken");

        // ----------------------------------------------------------
        // BPL: N == 0
        // ----------------------------------------------------------
        check_branch(4'h3, 0, 0, 0, 0,  1, 1, "BPL N=0 -> taken");
        check_branch(4'h3, 0, 1, 0, 0,  0, 1, "BPL N=1 -> not taken");

        // ----------------------------------------------------------
        // BCS: C == 1
        // ----------------------------------------------------------
        check_branch(4'h4, 0, 0, 1, 0,  1, 1, "BCS C=1 -> taken");
        check_branch(4'h4, 0, 0, 0, 0,  0, 1, "BCS C=0 -> not taken");

        // ----------------------------------------------------------
        // BCC: C == 0
        // ----------------------------------------------------------
        check_branch(4'h5, 0, 0, 0, 0,  1, 1, "BCC C=0 -> taken");
        check_branch(4'h5, 0, 0, 1, 0,  0, 1, "BCC C=1 -> not taken");

        // ----------------------------------------------------------
        // BVS: V == 1
        // ----------------------------------------------------------
        check_branch(4'h6, 0, 0, 0, 1,  1, 1, "BVS V=1 -> taken");
        check_branch(4'h6, 0, 0, 0, 0,  0, 1, "BVS V=0 -> not taken");

        // ----------------------------------------------------------
        // BVC: V == 0
        // ----------------------------------------------------------
        check_branch(4'h7, 0, 0, 0, 0,  1, 1, "BVC V=0 -> taken");
        check_branch(4'h7, 0, 0, 0, 1,  0, 1, "BVC V=1 -> not taken");

        // ----------------------------------------------------------
        // JMP: always taken
        // ----------------------------------------------------------
        check_branch(4'h8, 0, 0, 0, 0,  1, 1, "JMP any flags -> taken");
        check_branch(4'h8, 1, 1, 1, 1,  1, 1, "JMP all flags set -> taken");

        // ----------------------------------------------------------
        // Reserved branch conditions: 1001-1111 never taken, invalid.
        // ----------------------------------------------------------
        check_branch(4'h9, 0, 0, 0, 0,  0, 0, "Reserved cond 1001 -> not taken, invalid");
        check_branch(4'hA, 0, 0, 0, 0,  0, 0, "Reserved cond 1010 -> not taken, invalid");
        check_branch(4'hB, 0, 0, 0, 0,  0, 0, "Reserved cond 1011 -> not taken, invalid");
        check_branch(4'hC, 0, 0, 0, 0,  0, 0, "Reserved cond 1100 -> not taken, invalid");
        check_branch(4'hD, 0, 0, 0, 0,  0, 0, "Reserved cond 1101 -> not taken, invalid");
        check_branch(4'hE, 0, 0, 0, 0,  0, 0, "Reserved cond 1110 -> not taken, invalid");
        check_branch(4'hF, 0, 0, 0, 0,  0, 0, "Reserved cond 1111 -> not taken, invalid");

        // Reserved conditions must never be taken even with all flags set.
        check_branch(4'h9, 1, 1, 1, 1,  0, 0, "Reserved cond 1001 all flags set -> not taken, invalid");
        check_branch(4'hF, 1, 1, 1, 1,  0, 0, "Reserved cond 1111 all flags set -> not taken, invalid");

        // ----------------------------------------------------------
        // Deterministic pseudo-random tests.
        // ----------------------------------------------------------
        seed = 32'hBEEFCAFE;
        repeat (500) begin
            cond     = $unsigned($random(seed)) & 4'hF;
            zero     = $unsigned($random(seed)) & 1'b1;
            negative = $unsigned($random(seed)) & 1'b1;
            carry_out= $unsigned($random(seed)) & 1'b1;
            overflow = $unsigned($random(seed)) & 1'b1;
            #1;

            case (cond)
                4'h0: begin exp_taken = zero;       exp_valid = 1; end  // BEQ
                4'h1: begin exp_taken = ~zero;      exp_valid = 1; end  // BNE
                4'h2: begin exp_taken = negative;   exp_valid = 1; end  // BMI
                4'h3: begin exp_taken = ~negative;  exp_valid = 1; end  // BPL
                4'h4: begin exp_taken = carry_out;  exp_valid = 1; end  // BCS
                4'h5: begin exp_taken = ~carry_out; exp_valid = 1; end  // BCC
                4'h6: begin exp_taken = overflow;   exp_valid = 1; end  // BVS
                4'h7: begin exp_taken = ~overflow;  exp_valid = 1; end  // BVC
                4'h8: begin exp_taken = 1'b1;       exp_valid = 1; end  // JMP
                default: begin exp_taken = 1'b0;    exp_valid = 0; end  // reserved
            endcase

            if (taken   !== exp_taken) begin
                fail_count = fail_count + 1;
                $display("FAIL random cond=%h z=%b n=%b c=%b v=%b  taken exp=%b act=%b",
                         cond, zero, negative, carry_out, overflow, exp_taken, taken);
            end
            else if (is_valid !== exp_valid) begin
                fail_count = fail_count + 1;
                $display("FAIL random cond=%h  is_valid exp=%b act=%b", cond, exp_valid, is_valid);
            end
            else begin
                pass_count = pass_count + 1;
            end
        end

        // ----------------------------------------------------------
        // Final summary.
        // ----------------------------------------------------------
        $display("---------------------------------------------");
        $display("Branch unit verification summary");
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
