; DUSTIN-16 directed test: JMP_R jumps to a register address.
; Expected final state: r3=0x2A, r2=0 (the skipped instruction never runs).
MOVI  r1, 4
JMP_R r1
MOVI  r2, 0xFF         ; skipped
MOVI  r9, 0x00         ; skipped
MOVI  r3, 0x2A
HALT
