; DUSTIN-16 directed test: HALT as the first instruction.
; Expected: halted with PC=0 and no architectural writes.
HALT
MOVI r1, 1
HALT
