module dustin16_immediate_generator (
    input  logic [3:0]  imm4,
    input  logic [7:0]  imm8,
    input  logic [3:0]  offset4,
    input  logic [7:0]  offset8,
    input  logic [1:0]  sel,        // 00: imm4 sign-ext, 01: imm8 zero-ext,
                                    // 10: offset4 sign-ext, 11: offset8 sign-ext
    output logic [15:0] extended,
    output logic        is_valid
);

    // ------------------------------------------------------------------
    // Sign-extend a 4-bit value to 16 bits.
    // ------------------------------------------------------------------
    logic [15:0] imm4_sext;
    assign imm4_sext = {{12{imm4[3]}}, imm4};

    // ------------------------------------------------------------------
    // Sign-extend a 4-bit offset to 16 bits.
    // ------------------------------------------------------------------
    logic [15:0] offset4_sext;
    assign offset4_sext = {{12{offset4[3]}}, offset4};

    // ------------------------------------------------------------------
    // Zero-extend an 8-bit value to 16 bits.
    // ------------------------------------------------------------------
    logic [15:0] imm8_zext;
    assign imm8_zext = {8'h00, imm8};

    // ------------------------------------------------------------------
    // Sign-extend an 8-bit value to 16 bits.
    // ------------------------------------------------------------------
    logic [15:0] offset8_sext;
    assign offset8_sext = {{8{offset8[7]}}, offset8};

    // ------------------------------------------------------------------
    // Select the appropriate extended immediate.
    // ------------------------------------------------------------------
    always_comb begin
        extended = 16'h0000;
        is_valid = 1'b1;

        case (sel)
            2'b00: extended = imm4_sext;       // ADDI: sign-extended imm4
            2'b01: extended = imm8_zext;       // MOVI: zero-extended imm8
            2'b10: extended = offset4_sext;    // LOAD/STORE: sign-extended offset4
            2'b11: extended = offset8_sext;    // Branch: sign-extended offset8
            default: begin
                extended = 16'h0000;
                is_valid = 1'b0;
            end
        endcase
    end

endmodule
