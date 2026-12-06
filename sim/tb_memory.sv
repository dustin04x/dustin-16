`timescale 1ns/1ps

// Memory subsystem tests: word addressing, initialization, read latency,
// synchronous writes, read-enable qualification, and reset behavior.
module tb_memory;

    logic        clk;
    logic        rst;

    logic [15:0] imem_addr;
    logic [15:0] imem_data;
    logic        dmem_read;
    logic        dmem_write;
    logic [15:0] dmem_addr;
    logic [15:0] dmem_wdata;
    logic [15:0] dmem_rdata;

    dustin16_instruction_memory imem (
        .clk(clk), .rst(rst), .addr(imem_addr), .data_out(imem_data)
    );

    dustin16_data_memory dmem (
        .clk(clk), .rst(rst), .read_enable(dmem_read), .write_enable(dmem_write),
        .addr(dmem_addr), .write_data(dmem_wdata), .read_data(dmem_rdata)
    );

    integer pass_count;
    integer fail_count;

    task automatic check(input bit ok, input string msg);
        begin
            if (ok) pass_count = pass_count + 1;
            else begin
                fail_count = fail_count + 1;
                $display("FAIL: %s", msg);
            end
        end
    endtask

    task automatic write_word(input logic [15:0] addr, input logic [15:0] data);
        begin
            dmem_addr = addr;
            dmem_wdata = data;
            dmem_write = 1'b1;
            @(posedge clk);
            #1;
            dmem_write = 1'b0;
        end
    endtask

    initial clk = 1'b0;
    always #5 clk = ~clk;

    initial begin
        $dumpfile("build/memory.vcd");
        $dumpvars(0, tb_memory);

        pass_count = 0;
        fail_count = 0;
        rst = 1'b1;
        imem_addr = 16'h0000;
        dmem_read = 1'b0;
        dmem_write = 1'b0;
        dmem_addr = 16'h0000;
        dmem_wdata = 16'h0000;

        imem.load_file("sim/programs/test1_basic.hex");
        #1;

        // Instruction image loaded at word addresses 0..3.
        check(imem_data === 16'h910A, "imem[0] = MOVI r1,10");
        imem_addr = 16'h0001;
        #1;
        check(imem_data === 16'h9214, "imem[1] = MOVI r2,20 (combinational read)");
        imem_addr = 16'h0002;
        #1;
        check(imem_data === 16'h2312, "imem[2] = ADD r3,r1,r2");
        imem_addr = 16'h0003;
        #1;
        check(imem_data === 16'h1000, "imem[3] = HALT");

        // Unwritten instruction words are deterministically zero.
        imem_addr = 16'h1234;
        #1;
        check(imem_data === 16'h0000, "imem uninitialized word reads zero");

        // Data memory: uninitialized read is zero, but only when requested.
        dmem_addr = 16'h0020;
        dmem_read = 1'b0;
        #1;
        check(dmem_rdata === 16'h0000, "dmem read_data is 0 when read_enable=0");
        dmem_read = 1'b1;
        #1;
        check(dmem_rdata === 16'h0000, "dmem uninitialized word reads zero");

        // Synchronous write, then combinational read.
        write_word(16'h0020, 16'hBEEF);
        dmem_read = 1'b1;
        #1;
        check(dmem_rdata === 16'hBEEF, "dmem write/read at word 0x0020");

        // Writes do not alias adjacent word addresses.
        write_word(16'h0021, 16'h1234);
        dmem_addr = 16'h0020;
        #1;
        check(dmem_rdata === 16'hBEEF, "dmem word 0x0020 unchanged by 0x0021 write");
        dmem_addr = 16'h0021;
        #1;
        check(dmem_rdata === 16'h1234, "dmem word 0x0021 holds its own value");

        // Top of the 16-bit address space.
        write_word(16'hFFFF, 16'hA5A5);
        dmem_addr = 16'hFFFF;
        #1;
        check(dmem_rdata === 16'hA5A5, "dmem word 0xFFFF");

        // Reset does not destroy data-memory contents.
        rst = 1'b1;
        @(posedge clk);
        #1;
        rst = 1'b0;
        dmem_addr = 16'h0020;
        dmem_read = 1'b1;
        #1;
        check(dmem_rdata === 16'hBEEF, "dmem contents survive reset");

        // A write while write_enable is low must be ignored.
        dmem_write = 1'b0;
        dmem_wdata = 16'hDEAD;
        dmem_addr = 16'h0020;
        @(posedge clk);
        #1;
        dmem_addr = 16'h0020;
        #1;
        check(dmem_rdata === 16'hBEEF, "dmem write ignored when disabled");

        $display("---------------------------------------------");
        $display("Memory verification summary");
        $display("---------------------------------------------");
        $display("Total passed: %0d", pass_count);
        $display("Total failed: %0d", fail_count);
        $display("---------------------------------------------");
        if (fail_count > 0) $fatal(1, "%0d test(s) failed", fail_count);
        else $finish;
    end

endmodule
