`timescale 1ns/1ps

module tb_register_file_16bit;

    logic        clk;
    logic        rst;
    logic        write_enable;
    logic [3:0]  read_addr_a;
    logic [3:0]  read_addr_b;
    logic [3:0]  write_addr;
    logic [15:0] write_data;

    logic [15:0] read_data_a;
    logic [15:0] read_data_b;

    logic [15:0] ref_regs [0:15];

    dustin16_register_file dut (
        .clk         (clk),
        .rst         (rst),
        .write_enable(write_enable),
        .read_addr_a (read_addr_a),
        .read_addr_b (read_addr_b),
        .write_addr  (write_addr),
        .write_data  (write_data),
        .read_data_a (read_data_a),
        .read_data_b (read_data_b)
    );

    integer pass_count;
    integer fail_count;
    integer i;
    integer seed;
    integer ops;

    initial clk = 0;
    always #5 clk = ~clk;

    initial begin
        $dumpfile("build/register_file_16bit.vcd");
        $dumpvars(0, tb_register_file_16bit);

        pass_count = 0;
        fail_count = 0;

        rst = 1;
        write_enable = 0;
        read_addr_a = 0;
        read_addr_b = 0;
        write_addr = 0;
        write_data = 0;

        for (i = 0; i < 16; i = i + 1)
            ref_regs[i] = 16'h0000;

        @(posedge clk);
        #1;
        rst = 0;

        // Timing test 1: reset between edges
        write_enable = 1;
        write_addr   = 3;
        write_data   = 16'h1234;
        @(posedge clk);
        #1;
        write_enable = 0;
        ref_regs[3] = 16'h1234;

        rst = 1;
        #1;
        read_addr_a = 3;
        #1;
        if (read_data_a !== 16'h1234) begin fail_count = fail_count + 1; $display("FAIL: t1"); end else pass_count = pass_count + 1;

        @(posedge clk);
        #1;
        read_addr_a = 3;
        #1;
        if (read_data_a !== 16'h0000) begin fail_count = fail_count + 1; $display("FAIL: t1b"); end else pass_count = pass_count + 1;
        ref_regs[3] = 16'h0000;
        rst = 0;

        // Timing test 2: data not written before clock edge
        @(negedge clk);
        write_enable = 1;
        write_addr   = 5;
        write_data   = 16'hABCD;
        #1;
        read_addr_a = 5;
        #1;
        if (read_data_a !== 16'h0000) begin fail_count = fail_count + 1; $display("FAIL: t2"); end else pass_count = pass_count + 1;

        @(posedge clk);
        #1;
        read_addr_a = 5;
        #1;
        if (read_data_a !== 16'hABCD) begin fail_count = fail_count + 1; $display("FAIL: t2b"); end else pass_count = pass_count + 1;
        ref_regs[5] = 16'hABCD;
        write_enable = 0;

        // Timing test 3: data stable with we=0
        @(negedge clk);
        write_enable = 0;
        write_addr   = 5;
        write_data   = 16'hFFFF;
        #1;
        read_addr_a = 5;
        #1;
        if (read_data_a !== 16'hABCD) begin fail_count = fail_count + 1; $display("FAIL: t3"); end else pass_count = pass_count + 1;

        @(posedge clk);
        #1;
        read_addr_a = 5;
        #1;
        if (read_data_a !== 16'hABCD) begin fail_count = fail_count + 1; $display("FAIL: t3b"); end else pass_count = pass_count + 1;
        write_enable = 0;

        // Timing test 4: async reads
        write_enable = 1;
        write_addr   = 9;
        write_data   = 16'h5555;
        @(posedge clk);
        #1;
        write_enable = 0;
        ref_regs[9] = 16'h5555;

        read_addr_a = 9;
        #1;
        if (read_data_a !== 16'h5555) begin fail_count = fail_count + 1; $display("FAIL: t4"); end else pass_count = pass_count + 1;

        read_addr_a = 2;
        #1;
        if (read_data_a !== 16'h0000) begin fail_count = fail_count + 1; $display("FAIL: t4b"); end else pass_count = pass_count + 1;

        // Directed tests: write all 16
        for (i = 0; i < 16; i = i + 1) begin
            write_enable = 1;
            write_addr   = i[3:0];
            write_data   = {i[3:0], i[3:0], i[3:0], i[3:0]};
            @(posedge clk);
            #1;
        end
        write_enable = 0;

        for (i = 0; i < 16; i = i + 1) begin
            read_addr_a = i[3:0];
            #1;
            if (read_data_a !== {i[3:0], i[3:0], i[3:0], i[3:0]}) begin
                fail_count = fail_count + 1;
                $display("FAIL: directed reg[%0d]", i);
            end else begin
                pass_count = pass_count + 1;
            end
            ref_regs[i] = {i[3:0], i[3:0], i[3:0], i[3:0]};
        end

        // Simultaneous reads
        read_addr_a = 3;
        read_addr_b = 12;
        #1;
        if (read_data_a !== 16'h3333) begin fail_count = fail_count + 1; $display("FAIL: sim A"); end else pass_count = pass_count + 1;
        if (read_data_b !== 16'hCCCC) begin fail_count = fail_count + 1; $display("FAIL: sim B"); end else pass_count = pass_count + 1;

        read_addr_a = 7;
        read_addr_b = 7;
        #1;
        if (read_data_a !== 16'h7777) begin fail_count = fail_count + 1; $display("FAIL: dual A"); end else pass_count = pass_count + 1;
        if (read_data_b !== 16'h7777) begin fail_count = fail_count + 1; $display("FAIL: dual B"); end else pass_count = pass_count + 1;

        // write_enable = 0 preserves
        write_enable = 0;
        write_addr   = 0;
        write_data   = 16'hDEAD;
        @(negedge clk);
        #1;
        read_addr_a = 0;
        #1;
        if (read_data_a !== 16'h0000) begin fail_count = fail_count + 1; $display("FAIL: we0 before"); end else pass_count = pass_count + 1;

        @(posedge clk);
        #1;
        read_addr_a = 0;
        #1;
        if (read_data_a !== 16'h0000) begin fail_count = fail_count + 1; $display("FAIL: we0 at edge"); end else pass_count = pass_count + 1;
        write_enable = 0;

        // Reg0 writable
        write_enable = 1;
        write_addr   = 0;
        write_data   = 16'hAAAA;
        @(posedge clk);
        #1;
        write_enable = 0;
        ref_regs[0] = 16'hAAAA;

        read_addr_a = 0;
        #1;
        if (read_data_a !== 16'hAAAA) begin fail_count = fail_count + 1; $display("FAIL: reg0 writable"); end else pass_count = pass_count + 1;

        // Repeated writes
        write_enable = 1;
        write_addr   = 0;
        write_data   = 16'h0000;
        @(posedge clk);
        #1;
        write_enable = 0;
        ref_regs[0] = 16'h0000;

        write_enable = 1;
        write_addr   = 0;
        write_data   = 16'h1111;
        @(posedge clk);
        #1;
        write_enable = 0;
        ref_regs[0] = 16'h1111;

        write_enable = 1;
        write_addr   = 0;
        write_data   = 16'h2222;
        @(posedge clk);
        #1;
        write_enable = 0;
        ref_regs[0] = 16'h2222;

        read_addr_a = 0;
        #1;
        if (read_data_a !== 16'h2222) begin fail_count = fail_count + 1; $display("FAIL: repeated write"); end else pass_count = pass_count + 1;

        // Boundary tests
        write_enable = 1;
        write_addr   = 0;
        write_data   = 16'h0000;
        @(posedge clk);
        #1;
        write_enable = 0;
        ref_regs[0] = 16'h0000;

        write_enable = 1;
        write_addr   = 15;
        write_data   = 16'hFFFF;
        @(posedge clk);
        #1;
        write_enable = 0;
        ref_regs[15] = 16'hFFFF;

        read_addr_a = 0;
        #1;
        if (read_data_a !== 16'h0000) begin fail_count = fail_count + 1; $display("FAIL: boundary 0"); end else pass_count = pass_count + 1;

        read_addr_a = 15;
        #1;
        if (read_data_a !== 16'hFFFF) begin fail_count = fail_count + 1; $display("FAIL: boundary 15"); end else pass_count = pass_count + 1;

        // All-zero data
        write_enable = 1;
        write_addr   = 1;
        write_data   = 16'h0000;
        @(posedge clk);
        #1;
        write_enable = 0;
        ref_regs[1] = 16'h0000;

        read_addr_a = 1;
        #1;
        if (read_data_a !== 16'h0000) begin fail_count = fail_count + 1; $display("FAIL: all-zero"); end else pass_count = pass_count + 1;

        // All-one data
        write_enable = 1;
        write_addr   = 2;
        write_data   = 16'hFFFF;
        @(posedge clk);
        #1;
        write_enable = 0;
        ref_regs[2] = 16'hFFFF;

        read_addr_a = 2;
        #1;
        if (read_data_a !== 16'hFFFF) begin fail_count = fail_count + 1; $display("FAIL: all-one"); end else pass_count = pass_count + 1;

        // Alternating patterns
        write_enable = 1;
        write_addr   = 3;
        write_data   = 16'hAAAA;
        @(posedge clk);
        #1;
        write_enable = 0;
        ref_regs[3] = 16'hAAAA;

        write_enable = 1;
        write_addr   = 4;
        write_data   = 16'h5555;
        @(posedge clk);
        #1;
        write_enable = 0;
        ref_regs[4] = 16'h5555;

        read_addr_a = 3;
        #1;
        if (read_data_a !== 16'hAAAA) begin fail_count = fail_count + 1; $display("FAIL: AAAA"); end else pass_count = pass_count + 1;

        read_addr_a = 4;
        #1;
        if (read_data_a !== 16'h5555) begin fail_count = fail_count + 1; $display("FAIL: 5555"); end else pass_count = pass_count + 1;

        // High-bit-only values
        write_enable = 1;
        write_addr   = 5;
        write_data   = 16'h8000;
        @(posedge clk);
        #1;
        write_enable = 0;
        ref_regs[5] = 16'h8000;

        write_enable = 1;
        write_addr   = 6;
        write_data   = 16'h0001;
        @(posedge clk);
        #1;
        write_enable = 0;
        ref_regs[6] = 16'h0001;

        read_addr_a = 5;
        #1;
        if (read_data_a !== 16'h8000) begin fail_count = fail_count + 1; $display("FAIL: 8000"); end else pass_count = pass_count + 1;

        read_addr_a = 6;
        #1;
        if (read_data_a !== 16'h0001) begin fail_count = fail_count + 1; $display("FAIL: 0001"); end else pass_count = pass_count + 1;

        // Reset after populated storage
        rst = 1;
        @(posedge clk);
        #1;
        for (i = 0; i < 16; i = i + 1) begin
            read_addr_a = i[3:0];
            #1;
            if (read_data_a !== 16'h0000) begin fail_count = fail_count + 1; $display("FAIL: reset-after-populate %0d", i); end else pass_count = pass_count + 1;
            ref_regs[i] = 16'h0000;
        end
        rst = 0;

        // Randomized testing: 2000 operations
        seed = 32'hDEADBEEF;
        ops  = 0;

        repeat (2000) begin
            logic [3:0]  ra;
            logic [3:0]  rb;
            logic [3:0]  wa;
            logic [15:0] wd;
            logic        we;
            logic [15:0] exp_a;
            logic [15:0] exp_b;

            ra   = $unsigned($random(seed)) & 4'hF;
            rb   = $unsigned($random(seed)) & 4'hF;
            wa   = $unsigned($random(seed)) & 4'hF;
            wd   = $unsigned($random(seed)) & 16'hFFFF;
            we   = $unsigned($random(seed)) & 1'b1;

            read_addr_a  = ra;
            read_addr_b  = rb;
            write_addr   = wa;
            write_data   = wd;
            write_enable = we;
            #1;

            exp_a = ref_regs[ra];
            exp_b = ref_regs[rb];

            if (read_data_a !== exp_a) begin
                fail_count = fail_count + 1;
                $display("RAND FAIL[%0d]: read_addr_a=%0d exp=%04h act=%04h (we=%b wa=%0d wd=%04h)", ops, ra, exp_a, read_data_a, we, wa, wd);
            end else begin
                pass_count = pass_count + 1;
            end
            if (read_data_b !== exp_b) begin
                fail_count = fail_count + 1;
                $display("RAND FAIL[%0d]: read_addr_b=%0d exp=%04h act=%04h (we=%b wa=%0d wd=%04h)", ops, rb, exp_b, read_data_b, we, wa, wd);
            end else begin
                pass_count = pass_count + 1;
            end

            if (we) begin
                @(posedge clk);
                #1;
                ref_regs[wa] = wd;
            end else begin
                @(posedge clk);
                #1;
            end
            write_enable = 0;
            ops = ops + 1;
        end

        $display("Passed: %0d, Failed: %0d", pass_count, fail_count);
        $finish;
    end
endmodule
