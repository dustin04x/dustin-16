; DUSTIN-16 directed test: nested CALL/RET with the link register saved on a
; software stack at R14 (sp). CALL takes a register target, so subroutine
; addresses are loaded with MOVI. Expected final state: r1=11.
MOVI sp, 0x80          ; stack base (word addresses)
MOVI r1, 0
MOVI r2, 5             ; address of sub1 (MOVI takes an imm8, not a label)
CALL r2
HALT

sub1:
STORE lr, sp, 0        ; save return address
ADDI  sp, sp, 1
MOVI  r3, 13           ; address of sub2
CALL  r3
ADDI  sp, sp, -1
LOAD  lr, sp, 0        ; restore return address
ADDI  r1, r1, 1
RET

sub2:
ADDI r1, r1, 5
ADDI r1, r1, 5          ; +10 in two imm4 steps
RET
