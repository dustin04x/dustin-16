module dustin16_adder_4bit (
    input  logic [3:0] a,
    input  logic [3:0] b,
    input  logic       carry_in,
    output logic [3:0] sum,
    output logic       carry_out
);
    logic [2:0] carry;
    dustin16_full_adder fa0 (
    .a(a[0]),
    .b(b[0]),
    .carry_in(carry_in),
    .sum(sum[0]),
    .carry_out(carry[0])
);
dustin16_full_adder fa1 (
    .a(a[1]),
    .b(b[1]),
    .carry_in(carry[0]),
    .sum(sum[1]),
    .carry_out(carry[1])
);
dustin16_full_adder fa2 (
    .a(a[2]),
    .b(b[2]),
    .carry_in(carry[1]),
    .sum(sum[2]),
    .carry_out(carry[2])
);
dustin16_full_adder fa3 (
    .a(a[3]),
    .b(b[3]),
    .carry_in(carry[2]),
    .sum(sum[3]),
    .carry_out(carry_out)
);
endmodule
