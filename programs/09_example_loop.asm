; Diagram example C: control flow. Counts down from 3.
; The decrement must be the instruction immediately before BNE, because
; ADDI updates the flags. Expected: R1=0, R3=3, Z=1.
MOVI R1, 3
MOVI R3, 0
loop:
ADDI R3, R3, 1
ADDI R1, R1, -1
BNE  loop
HALT
