module dustin16_adder_16bit (
    input  logic [15:0] a,
    input  logic [15:0] b,
    input  logic       carry_in,
    output logic [15:0] sum,
    output logic       carry_out
);
    logic [3:0] carry;

    dustin16_adder_4bit add0 (
        .a(a[3:0]),
        .b(b[3:0]),
        .carry_in(carry_in),
        .sum(sum[3:0]),
        .carry_out(carry[0])
    );

    dustin16_adder_4bit add1 (
        .a(a[7:4]),
        .b(b[7:4]),
        .carry_in(carry[0]),
        .sum(sum[7:4]),
        .carry_out(carry[1])
    );

    dustin16_adder_4bit add2 (
        .a(a[11:8]),
        .b(b[11:8]),
        .carry_in(carry[1]),
        .sum(sum[11:8]),
        .carry_out(carry[2])
    );

    dustin16_adder_4bit add3 (
        .a(a[15:12]),
        .b(b[15:12]),
        .carry_in(carry[2]),
        .sum(sum[15:12]),
        .carry_out(carry[3])
    );

    assign carry_out = carry[3];

endmodule
