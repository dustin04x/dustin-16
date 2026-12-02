module dustin16_full_adder (
    input logic a,
    input logic b,
    input logic carry_in,
    output logic sum,
    output logic carry_out
);

    logic partial_sum;

    assign partial_sum = a ^ b;
    assign sum = partial_sum ^ carry_in;
    assign carry_out = (a & b) | (partial_sum & carry_in);

endmodule
