module dustin16_alu_16bit (
    input  logic [15:0] a,
    input  logic [15:0] b,
    input  logic [2:0]  alu_op,
    output logic [15:0] result,
    output logic        zero,
    output logic        negative,
    output logic        carry_out,
    output logic        overflow
);

    // ------------------------------------------------------------------
    // Arithmetic datapath: the existing 16-bit adder is instantiated
    // exactly once and is shared by ADD and SUB.
    //
    //   ADD: result = a + b,              carry_in = 0
    //   SUB: result = a + ~b + 1 = a - b, carry_in = 1
    // ------------------------------------------------------------------
    logic [15:0] add_b;
    logic        add_carry_in;
    logic [15:0] add_sum;
    logic        add_carry_out;

    dustin16_adder_16bit add16 (
        .a(a),
        .b(add_b),
        .carry_in(add_carry_in),
        .sum(add_sum),
        .carry_out(add_carry_out)
    );

    // Select the adder's second operand and carry-in based on opcode.
    //   ADD: pass B directly, carry_in = 0
    //   SUB: invert B (~b), carry_in = 1  =>  a + ~b + 1 = a - b
    always_comb begin
        add_b       = (alu_op == 3'b001) ? ~b : b;
        add_carry_in = (alu_op == 3'b001) ? 1'b1 : 1'b0;
    end

    // ------------------------------------------------------------------
    // Logical datapath: independent of the adder, no shared hardware.
    // ------------------------------------------------------------------
    logic [15:0] and_res;
    logic [15:0] or_res;
    logic [15:0] xor_res;
    logic [15:0] not_res;

    assign and_res = a & b;
    assign or_res  = a | b;
    assign xor_res = a ^ b;
    assign not_res = ~a;

    // ------------------------------------------------------------------
    // Result mux and status flags. Every opcode drives all four flags;
    // reserved opcodes (110, 111) yield a deterministic zero result.
    // ------------------------------------------------------------------
    always_comb begin
        // Defaults: reserved opcode behavior.
        result     = 16'h0000;
        carry_out  = 1'b0;
        overflow   = 1'b0;

        case (alu_op)
            3'b000: begin                       // ADD
                result     = add_sum;
                carry_out  = add_carry_out;
                overflow   = ~(a[15] ^ b[15]) & (add_sum[15] ^ a[15]);
            end

            3'b001: begin                       // SUB = a + ~b + 1
                result     = add_sum;
                carry_out  = add_carry_out;     // 1 = no borrow (a >= b)
                overflow   = (a[15] ^ b[15]) & (add_sum[15] ^ a[15]);
            end

            3'b010: begin                       // AND
                result     = and_res;
                carry_out  = 1'b0;
                overflow   = 1'b0;
            end

            3'b011: begin                       // OR
                result     = or_res;
                carry_out  = 1'b0;
                overflow   = 1'b0;
            end

            3'b100: begin                       // XOR
                result     = xor_res;
                carry_out  = 1'b0;
                overflow   = 1'b0;
            end

            3'b101: begin                       // NOT A
                result     = not_res;
                carry_out  = 1'b0;
                overflow   = 1'b0;
            end

            default: begin                      // 110, 111: reserved
                result     = 16'h0000;
                carry_out  = 1'b0;
                overflow   = 1'b0;
            end
        endcase
    end

    // ------------------------------------------------------------------
    // Zero and negative flags depend only on the final result.
    // ------------------------------------------------------------------
    assign zero     = (result == 16'h0000);
    assign negative = result[15];

endmodule
