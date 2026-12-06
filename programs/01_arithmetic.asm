; DUSTIN-16 directed test: arithmetic and logical operations.
; Expected final state: r3=0x0012 r4=0x000C r5=0x0003 r6=0x000F
;                        r7=0x000C r8=0xFFF0 r9=0x000A r12=0x0001
MOVI r1, 0x0F
MOVI r2, 0x03
ADD  r3, r1, r2        ; 15 + 3  = 18
SUB  r4, r1, r2        ; 15 - 3  = 12
AND  r5, r1, r2        ; 0x03
OR   r6, r1, r2        ; 0x0F
XOR  r7, r1, r2        ; 0x0C
NOT  r8, r1            ; 0xFFF0
ADDI r9, r1, -5        ; 10 (sign-extended imm4)
MOVI r10, 0
SUB  r11, r10, r2      ; 0xFFFD, borrow => C=0
BCC  borrow_ok
MOVI r12, 0x00         ; failure marker
HALT
borrow_ok:
MOVI r12, 0x01
HALT
