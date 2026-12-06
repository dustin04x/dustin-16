`timescale 1ns / 1ps

// Program-level testbench.
//
// Usage:
//   vvp build/tb_program.out +PROGRAM=<hex> [+MAX_CYCLES=<n>] [+TRACE]
//
// Emits machine-readable lines:
//   STATE pc=.... halted=.. illegal=.. cycles=.. z=.. n=.. c=.. v=..
//   REG <index> <hex>
//   MEM <addr> <hex>          (final value of every written word)
//   TRACE <step> <instr_pc> <instr> <pc_after> <ZNVC> <r0> ... <r15>
//
// TRACE lines describe architectural state *after* each clocked instruction.
// HALT/illegal words are not clocked; they are visible via STATE.
module tb_program;

    logic        clk;
    logic        rst;

    logic [15:0] instr_addr;
    logic [15:0] instr_data_in;

    logic        data_read_enable;
    logic        data_write_enable;
    logic [15:0] data_addr;
    logic [15:0] data_write_data;
    logic [15:0] data_read_data;

    logic        cpu_halt;
    logic        cpu_illegal_instruction;

    string  program_file;
    integer max_cycles;
    integer cycles;
    integer i;
    bit     trace_on;

    // Shadow of the final value of every word written by STORE.
    logic [15:0] shadow [0:65535];
    bit          written [0:65535];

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

    dustin16_instruction_memory imem (
        .clk(clk),
        .rst(rst),
        .addr(instr_addr),
        .data_out(instr_data_in)
    );

    dustin16_data_memory dmem (
        .clk(clk),
        .rst(rst),
        .read_enable(data_read_enable),
        .write_enable(data_write_enable),
        .addr(data_addr),
        .write_data(data_write_data),
        .read_data(data_read_data)
    );

    initial clk = 1'b0;
    always #5 clk = ~clk;

    // Capture data-memory writes at the committing edge.
    always @(posedge clk) begin
        if (!rst && data_write_enable) begin
            written[data_addr] <= 1'b1;
            shadow[data_addr]  <= data_write_data;
        end
    end

    initial begin
        if (!$value$plusargs("PROGRAM=%s", program_file)) begin
            $display("ERROR: missing +PROGRAM=<hex file>");
            $fatal(1);
        end
        if (!$value$plusargs("MAX_CYCLES=%d", max_cycles))
            max_cycles = 100000;
        trace_on = $test$plusargs("TRACE");

        imem.load_file(program_file);

        rst = 1'b1;
        repeat (3) @(posedge clk);
        @(negedge clk);
        rst = 1'b0;

        cycles = 0;
        // HALT and illegal encodings assert their status combinationally
        // while their word is on the PC, so they are never clocked.
        while (!cpu_halt && !cpu_illegal_instruction && cycles < max_cycles) begin
            logic [15:0] instr_pc_before;
            logic [15:0] instr_before;
            instr_pc_before = dut.pc;
            instr_before    = dut.instruction;
            @(posedge clk);
            #1;
            cycles = cycles + 1;
            if (trace_on) begin
                $write("TRACE %0d %04h %04h %04h %0d%0d%0d%0d",
                       cycles, instr_pc_before, instr_before, dut.pc,
                       dut.status_reg.zero_out, dut.status_reg.negative_out,
                       dut.status_reg.carry_out, dut.status_reg.overflow_out);
                for (i = 0; i < 16; i = i + 1)
                    $write(" %04h", dut.reg_file.regs[i]);
                $write("\n");
            end
        end

        #1;
        $display("STATE pc=%04h halted=%0d illegal=%0d cycles=%0d z=%0d n=%0d c=%0d v=%0d",
                 dut.pc, cpu_halt, cpu_illegal_instruction, cycles,
                 dut.status_reg.zero_out, dut.status_reg.negative_out,
                 dut.status_reg.carry_out, dut.status_reg.overflow_out);
        for (i = 0; i < 16; i = i + 1)
            $display("REG %0d %04h", i, dut.reg_file.regs[i]);
        for (i = 0; i < 65536; i = i + 1) begin
            if (written[i])
                $display("MEM %04h %04h", i, shadow[i]);
        end
        $finish;
    end

    // Hard timeout guard independent of the software loop.
    initial begin
        #20_000_000;
        $display("ERROR: simulation wall-clock guard expired");
        $fatal(1);
    end

endmodule
