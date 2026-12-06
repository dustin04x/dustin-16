`timescale 1ns / 1ps

module tb_cpu;

    logic        clk;
    logic        rst;

    // ---- Instruction memory ----
    logic [15:0] instr_addr;
    logic [15:0] instr_data_in;

    // ---- Data memory ----
    logic        data_read_enable;
    logic        data_write_enable;
    logic [15:0] data_addr;
    logic [15:0] data_write_data;
    logic [15:0] data_read_data;

    // ---- Status ----
    logic        cpu_halt;
    logic        cpu_illegal_instruction;

    // ---- DUT: CPU ----
    dustin16_cpu dut (
        .clk(clk),
        .rst(rst),
        .instr_addr(instr_addr),
        .instr_data_in(instr_data_in),
        .data_read_enable(data_read_enable),
        .data_write_enable(data_write_enable),
        .data_addr(data_addr),
        .data_write_data(data_write_data),
        .data_read_data(data_read_data),
        .cpu_halt(cpu_halt),
        .cpu_illegal_instruction(cpu_illegal_instruction)
    );

    // ---- Instruction memory ----
    dustin16_instruction_memory #(
        .MEM_FILE("sim/programs/test1_basic.hex")
    ) imem (
        .clk(clk),
        .rst(rst),
        .addr(instr_addr),
        .data_out(instr_data_in)
    );

    // ---- Data memory ----
    dustin16_data_memory dmem (
        .clk(clk),
        .rst(rst),
        .read_enable(data_read_enable),
        .write_enable(data_write_enable),
        .addr(data_addr),
        .write_data(data_write_data),
        .read_data(data_read_data)
    );

    // ---- Clock generation ----
    initial begin
        clk = 0;
        forever #5 clk = ~clk;
    end

    // ---- Test ----
    integer errors;
    integer cycles;

    initial begin
        errors = 0;
        cycles = 0;

        // ---- Reset ----
        // Release reset on the falling edge so no always_ff block sees a
        // reset-value race with the rising edge that starts execution.
        rst = 1;
        repeat (3) @(posedge clk);
        @(negedge clk);
        rst = 0;

        // ---- Run until HALT or timeout ----
        // HALT is detected combinationally while its word is on the PC, so
        // the loop stops before clocking the halt instruction.
        while (!cpu_halt && cycles < 100) begin
            @(posedge clk);
            #1;
            cycles = cycles + 1;
        end

        if (cpu_halt) begin
            $display("PASS: CPU halted after %0d cycles", cycles);
        end else begin
            $display("FAIL: CPU did not halt within %0d cycles", cycles);
            errors = errors + 1;
        end

        // ---- Check register values ----
        // Expected: r1 = 10, r2 = 20, r3 = 30
        if (dut.reg_file.regs[1] !== 16'd10) begin
            $display("FAIL: r1 = %0d, expected 10", dut.reg_file.regs[1]);
            errors = errors + 1;
        end else begin
            $display("PASS: r1 = %0d", dut.reg_file.regs[1]);
        end

        if (dut.reg_file.regs[2] !== 16'd20) begin
            $display("FAIL: r2 = %0d, expected 20", dut.reg_file.regs[2]);
            errors = errors + 1;
        end else begin
            $display("PASS: r2 = %0d", dut.reg_file.regs[2]);
        end

        if (dut.reg_file.regs[3] !== 16'd30) begin
            $display("FAIL: r3 = %0d, expected 30", dut.reg_file.regs[3]);
            errors = errors + 1;
        end else begin
            $display("PASS: r3 = %0d", dut.reg_file.regs[3]);
        end

        // ---- Check PC held at HALT address ----
        // HALT deasserts fetch_enable, so the PC does not advance on the
        // cycle that retires HALT. It remains at the HALT word (address 3).
        if (dut.pc !== 16'h0003) begin
            $display("FAIL: PC = %h, expected %h (HALT address)", dut.pc, 16'h0003);
            errors = errors + 1;
        end else begin
            $display("PASS: PC = %h (HALT address)", dut.pc);
        end

        // ---- Report ----
        if (errors == 0) begin
            $display("========================================");
            $display("CPU TEST: ALL PASSED");
            $display("========================================");
        end else begin
            $display("========================================");
            $display("CPU TEST: %0d ERROR(S)", errors);
            $display("========================================");
        end

        $finish;
    end

endmodule
