; DUSTIN-16 directed test: every branch condition.
; r10 counts successful conditions; expected 9. A failed condition halts
; early with a lower count.
MOVI r0, 0
MOVI r10, 0
MOVI r1, 1

; BEQ (Z=1)
SUB  r2, r0, r0
BEQ  t1
HALT
t1: ADDI r10, r10, 1

; BNE (Z=0)
SUB  r2, r1, r0
BNE  t2
HALT
t2: ADDI r10, r10, 1

; BMI (N=1): 0 - 1 = 0xFFFF
SUB  r2, r0, r1
BMI  t3
HALT
t3: ADDI r10, r10, 1

; BPL (N=0): 1 - 0 = 1
SUB  r2, r1, r0
BPL  t4
HALT
t4: ADDI r10, r10, 1

; BCS (C=1): no borrow
SUB  r2, r1, r0
BCS  t5
HALT
t5: ADDI r10, r10, 1

; BCC (C=0): borrow
SUB  r2, r0, r1
BCC  t6
HALT
t6: ADDI r10, r10, 1

; Build 0x7FFF by doubling 1 fifteen times, subtract 1, add 1 => V=1.
MOVI r3, 1
ADD  r3, r3, r3
ADD  r3, r3, r3
ADD  r3, r3, r3
ADD  r3, r3, r3
ADD  r3, r3, r3
ADD  r3, r3, r3
ADD  r3, r3, r3
ADD  r3, r3, r3
ADD  r3, r3, r3
ADD  r3, r3, r3
ADD  r3, r3, r3
ADD  r3, r3, r3
ADD  r3, r3, r3
ADD  r3, r3, r3
ADD  r3, r3, r3        ; 0x8000
ADDI r3, r3, -1        ; 0x7FFF
MOVI r4, 1
ADD  r5, r3, r4        ; 0x8000: signed overflow
BVS  t7
HALT
t7: ADDI r10, r10, 1

; BVC (V=0)
SUB  r5, r1, r0
BVC  t8
HALT
t8: ADDI r10, r10, 1

; JMP (unconditional)
JMP  t9
HALT
t9: ADDI r10, r10, 1
HALT
