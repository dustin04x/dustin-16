; DUSTIN-16 directed test: LOAD/STORE with positive and negative offsets.
; Expected: mem[0x0020]=0x00BE, mem[0x0038]=0x00BE, r8=1.
MOVI r2, 0x20
MOVI r1, 0xBE
STORE r1, r2, 0        ; mem[0x20] = 0xBE
MOVI  r1, 0
LOAD  r3, r2, 0        ; r3 = 0xBE
MOVI  r4, 0x40
STORE r3, r4, -8       ; mem[0x38] = 0xBE
MOVI  r5, 0
LOAD  r6, r4, -8       ; r6 = 0xBE
SUB   r7, r3, r6       ; equal => Z=1
BNE   fail
MOVI  r8, 1
HALT
fail:
MOVI r8, 0
HALT
