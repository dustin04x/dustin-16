`timescale 1ns/1ps

module tb_immediate_generator;

    logic [3:0]  imm4;
    logic [7:0]  imm8;
    logic [3:0]  offset4;
    logic [7:0]  offset8;
    logic [1:0]  sel;

    logic [15:0] extended;
    logic        is_valid;

    dustin16_immediate_generator dut (
        .imm4(imm4), .imm8(imm8),
        .offset4(offset4), .offset8(offset8),
        .sel(sel),
        .extended(extended), .is_valid(is_valid)
    );

    integer pass_count;
    integer fail_count;
    integer i;
    integer seed;
    logic [15:0] exp_extended;

    task automatic check_extend(
        input logic [15:0] exp_extended,
        input logic        exp_valid,
        input string       msg
    );
        begin
            #1;
            if (extended !== exp_extended) begin
                fail_count = fail_count + 1;
                $display("FAIL %s  extended exp=%04h act=%04h", msg, exp_extended, extended);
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
        $dumpfile("build/immediate_generator.vcd");
        $dumpvars(0, tb_immediate_generator);

        pass_count = 0;
        fail_count = 0;

        // ----------------------------------------------------------
        // sel = 00: imm4 sign-extension (ADDI).
        // ----------------------------------------------------------
        sel = 2'b00;
        imm4 = 4'h0; check_extend(16'h0000, 1, "imm4 sign-ext 0");
        imm4 = 4'h1; check_extend(16'h0001, 1, "imm4 sign-ext +1");
        imm4 = 4'h7; check_extend(16'h0007, 1, "imm4 sign-ext +7");
        imm4 = 4'h8; check_extend(16'hFFF8, 1, "imm4 sign-ext -8");
        imm4 = 4'h9; check_extend(16'hFFF9, 1, "imm4 sign-ext -7");
        imm4 = 4'hF; check_extend(16'hFFFF, 1, "imm4 sign-ext -1");

        // ----------------------------------------------------------
        // sel = 01: imm8 zero-extension (MOVI).
        // ----------------------------------------------------------
        sel = 2'b01;
        imm8 = 8'h00; check_extend(16'h0000, 1, "imm8 zero-ext 0");
        imm8 = 8'h01; check_extend(16'h0001, 1, "imm8 zero-ext 1");
        imm8 = 8'h7F; check_extend(16'h007F, 1, "imm8 zero-ext 127");
        imm8 = 8'h80; check_extend(16'h0080, 1, "imm8 zero-ext 128");
        imm8 = 8'hFF; check_extend(16'h00FF, 1, "imm8 zero-ext 255");

        // ----------------------------------------------------------
        // sel = 10: offset4 sign-extension (LOAD/STORE).
        // ----------------------------------------------------------
        sel = 2'b10;
        offset4 = 4'h0; check_extend(16'h0000, 1, "offset4 sign-ext 0");
        offset4 = 4'h1; check_extend(16'h0001, 1, "offset4 sign-ext +1");
        offset4 = 4'h7; check_extend(16'h0007, 1, "offset4 sign-ext +7");
        offset4 = 4'h8; check_extend(16'hFFF8, 1, "offset4 sign-ext -8");
        offset4 = 4'h9; check_extend(16'hFFF9, 1, "offset4 sign-ext -7");
        offset4 = 4'hF; check_extend(16'hFFFF, 1, "offset4 sign-ext -1");

        // ----------------------------------------------------------
        // sel = 11: offset8 sign-extension (branch).
        // ----------------------------------------------------------
        sel = 2'b11;
        offset8 = 8'h00; check_extend(16'h0000, 1, "offset8 sign-ext 0");
        offset8 = 8'h01; check_extend(16'h0001, 1, "offset8 sign-ext +1");
        offset8 = 8'h7F; check_extend(16'h007F, 1, "offset8 sign-ext +127");
        offset8 = 8'h80; check_extend(16'hFF80, 1, "offset8 sign-ext -128");
        offset8 = 8'hFF; check_extend(16'hFFFF, 1, "offset8 sign-ext -1");

        // ----------------------------------------------------------
        // All four sel values are valid; test that is_valid stays 1 for all.
        // ----------------------------------------------------------
        sel = 2'b00; imm4 = 4'h0; imm8 = 8'h00; offset4 = 4'h0; offset8 = 8'h00; check_extend(16'h0000, 1, "sel=00 valid");
        sel = 2'b01; imm4 = 4'h0; imm8 = 8'h00; offset4 = 4'h0; offset8 = 8'h00; check_extend(16'h0000, 1, "sel=01 valid");
        sel = 2'b10; imm4 = 4'h0; imm8 = 8'h00; offset4 = 4'h0; offset8 = 8'h00; check_extend(16'h0000, 1, "sel=10 valid");
        sel = 2'b11; imm4 = 4'h0; imm8 = 8'h00; offset4 = 4'h0; offset8 = 8'h00; check_extend(16'h0000, 1, "sel=11 valid");

        // ----------------------------------------------------------
        // Deterministic pseudo-random tests.
        // ----------------------------------------------------------
        seed = 32'hC0FFEE;
        repeat (500) begin
            imm4   = $unsigned($random(seed)) & 4'hF;
            imm8   = $unsigned($random(seed)) & 8'hFF;
            offset4= $unsigned($random(seed)) & 4'hF;
            offset8= $unsigned($random(seed)) & 8'hFF;
            sel    = $unsigned($random(seed)) & 2'h3;
            #1;

            case (sel)
                2'b00: exp_extended = {{12{imm4[3]}}, imm4};
                2'b01: exp_extended = {8'h00, imm8};
                2'b10: exp_extended = {{12{offset4[3]}}, offset4};
                2'b11: exp_extended = {{8{offset8[7]}}, offset8};
            endcase

            if (extended !== exp_extended) begin
                fail_count = fail_count + 1;
                $display("FAIL random inst: sel=%b extended exp=%04h act=%04h", sel, exp_extended, extended);
            end
            else if (!is_valid) begin
                fail_count = fail_count + 1;
                $display("FAIL random inst: is_valid should be 1 for sel=%b", sel);
            end
            else begin
                pass_count = pass_count + 1;
            end
        end

        // ----------------------------------------------------------
        // Final summary.
        // ----------------------------------------------------------
        $display("---------------------------------------------");
        $display("Immediate generator verification summary");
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
