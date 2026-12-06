; Diagram 07 example: a taken branch skips one instruction.
; R1 - R2 = 0 sets Z=1; BEQ jumps over "MOVI R3, 99".
; Expected: R3=7, R0=0, Z=1.
MOVI R1, 5
MOVI R2, 5
SUB  R0, R1, R2
BEQ  skip
MOVI R3, 99
skip:
MOVI R3, 7
HALT
