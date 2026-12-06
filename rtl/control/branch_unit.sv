module dustin16_branch_unit (
    input  logic [3:0]  cond,
    input  logic        zero,
    input  logic        negative,
    input  logic        carry_out,
    input  logic        overflow,

    output logic        taken,
    output logic        is_valid
);

    // ------------------------------------------------------------------
    // Evaluate each branch condition against the current flags.
    // ------------------------------------------------------------------
    logic cond_eq;   // Z == 1
    logic cond_ne;   // Z == 0
    logic cond_mi;   // N == 1
    logic cond_pl;   // N == 0
    logic cond_cs;   // C == 1
    logic cond_cc;   // C == 0
    logic cond_vs;   // V == 1
    logic cond_vc;   // V == 0

    assign cond_eq =  zero;
    assign cond_ne = ~zero;
    assign cond_mi =  negative;
    assign cond_pl = ~negative;
    assign cond_cs =  carry_out;
    assign cond_cc = ~carry_out;
    assign cond_vs =  overflow;
    assign cond_vc = ~overflow;

    // ------------------------------------------------------------------
    // Decode the condition field and produce the taken decision.
    // Reserved conditions (1001-1111) are never taken and flagged invalid.
    // ------------------------------------------------------------------
    always_comb begin
        taken   = 1'b0;
        is_valid = 1'b1;

        case (cond)
            4'h0: taken = cond_eq;   // BEQ
            4'h1: taken = cond_ne;   // BNE
            4'h2: taken = cond_mi;   // BMI
            4'h3: taken = cond_pl;   // BPL
            4'h4: taken = cond_cs;   // BCS
            4'h5: taken = cond_cc;   // BCC
            4'h6: taken = cond_vs;   // BVS
            4'h7: taken = cond_vc;   // BVC
            4'h8: taken = 1'b1;      // JMP (always taken)
            default: begin           // 1001-1111: reserved
                taken   = 1'b0;
                is_valid = 1'b0;
            end
        endcase
    end

endmodule
