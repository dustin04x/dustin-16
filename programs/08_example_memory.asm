; Diagram example B: memory. Expected: mem[32]=190, R3=190.
MOVI  R2, 32         ; base address
MOVI  R1, 190        ; value to store (0x00BE)
STORE R1, R2, 0      ; mem[32] <- 190
MOVI  R1, 0
LOAD  R3, R2, 0      ; R3 <- mem[32]
HALT
