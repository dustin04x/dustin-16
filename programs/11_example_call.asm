; Diagram 07 example: CALL saves PC+1 in R15, RET returns to it.
; Expected: R3=42, R15=2, execution resumes at address 2 (HALT).
MOVI R2, 4           ; address of the subroutine
CALL R2              ; R15 <- 2, PC <- 4
HALT
NOP
MOVI R3, 42
RET
