module dustin16_pc_incrementer (
    input  logic [15:0] pc,
    output logic [15:0] pc_plus1
);
    assign pc_plus1 = pc + 16'h0001;
endmodule
