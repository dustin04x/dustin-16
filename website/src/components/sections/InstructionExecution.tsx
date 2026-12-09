import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { motionTokens } from '../../lib/motion-tokens';
import { Container } from '../ui/Container';
import { Heading, Text, Code, Mono } from '../ui/Typography';
import { Card } from '../ui/Card';
import { Button, Badge } from '../ui/Button';
import { Icon } from '../ui/Icons';
import { assembleProgram, AssembledInstruction, AssemblerError } from '../../lib/assembler';
import { CPUState, createInitialCPUState, executeInstruction } from '../../lib/isa';

const PRESET_PROGRAMS = {
  arithmetic: {
    label: 'Arithmetic (5+3)',
    source: `MOVI R1, 5\nMOVI R2, 3\nADD  R3, R1, R2\nHALT`,
  },
  memory: {
    label: 'Memory (08_example)',
    source: `MOVI  R2, 32\nMOVI  R1, 190\nSTORE R1, R2, 0\nMOVI  R1, 0\nLOAD  R3, R2, 0\nHALT`,
  },
  loop: {
    label: 'Loop (09_example)',
    source: `MOVI R1, 3\nMOVI R3, 0\nloop:\nADDI R3, R3, 1\nADDI R1, R1, -1\nBNE  loop\nHALT`,
  },
  call: {
    label: 'CALL/RET (11_example)',
    source: `MOVI R2, 4\nCALL R2\nHALT\nNOP\nMOVI R3, 42\nRET`,
  },
};

export const InstructionExecution: React.FC = () => {
  const [source, setSource] = useState(PRESET_PROGRAMS.arithmetic.source);
  const [program, setProgram] = useState<AssembledInstruction[]>(() => assembleProgram(PRESET_PROGRAMS.arithmetic.source).instructions);
  const [errors, setErrors] = useState<AssemblerError[]>([]);
  const [state, setState] = useState<CPUState>(createInitialCPUState);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showBinary, setShowBinary] = useState(false);
  const programRef = useRef(program);
  programRef.current = program;

  const assembleAndLoad = useCallback((asmText: string) => {
    setSource(asmText);
    setRunning(false);
    const res = assembleProgram(asmText);
    setProgram(res.instructions);
    setErrors(res.errors);
    setState(createInitialCPUState());
  }, []);

  const step = useCallback(() => {
    setState((prev) => {
      if (prev.halted || prev.illegal) return prev;
      const instrObj = programRef.current.find((p) => p.addr === prev.pc);
      if (!instrObj) {
        return {
          ...prev,
          halted: true,
          lastSummary: `End of program at PC 0x${prev.pc.toString(16).padStart(4, '0')}`,
        };
      }
      return executeInstruction(prev, instrObj.word);
    });
  }, []);

  useEffect(() => {
    if (!running) return;
    if (state.halted || state.illegal || state.pc >= program.length) {
      setRunning(false);
      return;
    }
    const id = setInterval(() => {
      step();
    }, 1000 / speed);
    return () => clearInterval(id);
  }, [running, speed, state.halted, state.illegal, state.pc, program.length, step]);

  const reset = useCallback(() => {
    setRunning(false);
    setState(createInitialCPUState());
  }, []);

  const canStep = !state.halted && !state.illegal && state.pc < program.length && errors.length === 0;

  return (
    <section id="execution" className="py-20 lg:py-32 bg-bg-elevated">
      <Container size="xl">
        <motion.div
          initial={{ opacity: 0, y: motionTokens.distance.md }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth }}
          className="mb-12"
        >
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <Heading level={2}>Interactive Execution Lab</Heading>
            <Badge variant="info" size="sm">Educational Browser ISA v0.1 Model</Badge>
          </div>
          <Text size="lg" color="muted" className="max-w-3xl">
            Write or load real DUSTIN-16 assembly and step through execution cycle by cycle.
            This browser-side model follows <Code>docs/ISA.md</Code> and <Code>tools/refmodel/dustin16_ref.py</Code> (distinct from the SystemVerilog RTL simulation).
          </Text>
        </motion.div>

        <div className="grid lg:grid-cols-12 gap-8">
          {/* Left: Assembly Editor + Controls */}
          <div className="lg:col-span-5 space-y-6">
            <Card variant="elevated" padding="lg">
              <div className="flex items-center justify-between mb-3">
                <Heading level={3} className="text-fg">Assembly Program</Heading>
                <Badge variant={errors.length > 0 ? 'danger' : 'info'} size="sm">
                  {errors.length > 0 ? `${errors.length} error(s)` : `${program.length} words`}
                </Badge>
              </div>

              <textarea
                value={source}
                onChange={(e) => assembleAndLoad(e.target.value)}
                className="w-full h-64 font-mono text-sm bg-bg border border-border rounded-lg p-4 resize-none text-fg placeholder-fg-subtle focus:outline-none focus:border-accent"
                placeholder="MOVI R1, 5&#10;MOVI R2, 3&#10;ADD  R3, R1, R2&#10;HALT"
                spellCheck={false}
              />

              {errors.length > 0 && (
                <div className="mt-3 p-3 rounded-lg bg-red-950/40 border border-red-500/40 text-xs font-mono text-red-300 space-y-1">
                  {errors.map((err, idx) => (
                    <div key={idx}>line {err.line}: {err.message}</div>
                  ))}
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {Object.entries(PRESET_PROGRAMS).map(([key, preset]) => (
                  <Button
                    key={key}
                    variant={source === preset.source ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => assembleAndLoad(preset.source)}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </Card>

            <Card variant="elevated" padding="lg">
              <Heading level={3} className="text-fg mb-4">Execution Controls</Heading>

              <div className="flex flex-wrap gap-3 mb-5">
                <Button
                  variant={running ? 'secondary' : 'primary'}
                  size="md"
                  onClick={() => setRunning(!running)}
                  disabled={!canStep && !running}
                >
                  <Icon name={running ? 'pause' : 'play'} size={18} />
                  {running ? 'Pause' : 'Run'}
                </Button>
                <Button variant="secondary" size="md" onClick={step} disabled={running || !canStep}>
                  <Icon name="step" size={18} />
                  Step
                </Button>
                <Button variant="ghost" size="md" onClick={reset}>
                  <Icon name="reset" size={18} />
                  Reset
                </Button>
                <select
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="bg-bg border border-border px-3 py-1.5 rounded font-mono text-sm ml-auto"
                  aria-label="Execution speed"
                >
                  <option value={0.5}>0.5×</option>
                  <option value={1}>1×</option>
                  <option value={2}>2×</option>
                  <option value={5}>5×</option>
                </select>
              </div>

              <div className="p-3 bg-bg border border-border rounded-lg mb-4 text-xs font-mono text-accent">
                {state.lastSummary}
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-bg border border-border rounded-lg p-3">
                  <Mono className="text-xl font-bold text-accent">{state.cycle}</Mono>
                  <Text color="subtle" size="xs">Retired</Text>
                </div>
                <div className="bg-bg border border-border rounded-lg p-3">
                  <Mono className="text-xl font-bold text-fg">0x{state.pc.toString(16).toUpperCase().padStart(4, '0')}</Mono>
                  <Text color="subtle" size="xs">PC</Text>
                </div>
                <div className="bg-bg border border-border rounded-lg p-3 flex items-center justify-center">
                  <Badge variant={state.halted ? 'accent' : state.illegal ? 'danger' : 'success'} size="sm">
                    {state.halted ? 'HALTED' : state.illegal ? 'ILLEGAL' : 'READY'}
                  </Badge>
                </div>
              </div>
            </Card>
          </div>

          {/* Right: CPU State Visualization */}
          <div className="lg:col-span-7 space-y-6">
            <Card variant="elevated" padding="lg">
              <div className="flex items-center justify-between mb-4">
                <Heading level={3} className="text-fg">Instruction Memory</Heading>
                <label className="flex items-center gap-2 text-sm text-fg-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showBinary}
                    onChange={(e) => setShowBinary(e.target.checked)}
                    className="w-4 h-4 accent-accent rounded"
                  />
                  Show Binary
                </label>
              </div>

              <div className="max-h-72 overflow-y-auto font-mono text-sm space-y-1">
                {program.map((instr) => (
                  <div
                    key={instr.addr}
                    className={`flex items-center gap-4 px-3 py-2 rounded transition-colors ${
                      instr.addr === state.pc
                        ? 'bg-accent-bg border-l-2 border-accent'
                        : 'bg-bg/40'
                    }`}
                  >
                    <div className="w-16 text-right text-fg-subtle">
                      0x{instr.addr.toString(16).toUpperCase().padStart(4, '0')}
                    </div>
                    <div className="w-40 text-accent">
                      {showBinary ? instr.bin : instr.hex}
                    </div>
                    <div className="flex-1 text-fg">{instr.asm}</div>
                    {instr.addr === state.pc && (
                      <span className="text-accent font-medium">◄ PC</span>
                    )}
                  </div>
                ))}
                {program.length === 0 && (
                  <div className="text-center py-8 text-fg-subtle">
                    Enter assembly code to inspect machine words
                  </div>
                )}
              </div>
            </Card>

            <div className="grid lg:grid-cols-2 gap-6">
              <Card variant="elevated" padding="lg">
                <div className="flex items-center justify-between mb-4">
                  <Heading level={4} className="text-fg">Register File (R0–R15)</Heading>
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="px-1.5 py-0.5 bg-blue-900/30 text-blue-300 rounded">Read</span>
                    <span className="px-1.5 py-0.5 bg-accent-bg text-accent rounded">Write</span>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {state.registers.map((val, i) => {
                    const isWritten = state.lastWriteReg === i;
                    const isRead = state.lastReadRegs.includes(i);
                    return (
                      <div
                        key={i}
                        className={`p-2.5 rounded-lg text-center border transition-all ${
                          isWritten
                            ? 'bg-accent-bg border-accent ring-1 ring-accent/50'
                            : isRead
                            ? 'bg-blue-900/20 border-blue-500/40'
                            : i === 14 || i === 15
                            ? 'bg-bg border-accent/25'
                            : 'bg-bg border-border'
                        }`}
                      >
                        <div className="text-[11px] text-fg-subtle mb-0.5">
                          {i === 14 ? 'R14 (SP)' : i === 15 ? 'R15 (LR)' : `R${i}`}
                        </div>
                        <Mono className="text-sm font-bold text-fg">
                          0x{val.toString(16).toUpperCase().padStart(4, '0')}
                        </Mono>
                        <Text color="subtle" size="xs">{val}</Text>
                      </div>
                    );
                  })}
                </div>
              </Card>

              <Card variant="elevated" padding="lg">
                <Heading level={4} className="mb-4 text-fg">Status Flags (Z N C V)</Heading>
                <div className="grid grid-cols-4 gap-3 mb-5">
                  {[
                    { key: 'Z', name: 'Zero', desc: 'Res = 0' },
                    { key: 'N', name: 'Neg', desc: 'MSB = 1' },
                    { key: 'C', name: 'Carry', desc: 'No borrow' },
                    { key: 'V', name: 'Ovfl', desc: 'Signed' },
                  ].map((flag) => (
                    <div
                      key={flag.key}
                      className={`p-3 rounded-xl text-center ${
                        state.flags[flag.key as keyof typeof state.flags]
                          ? 'bg-accent-bg border border-accent'
                          : 'bg-bg border border-border'
                      }`}
                    >
                      <div className="text-2xl font-bold font-mono text-fg">
                        {state.flags[flag.key as keyof typeof state.flags]}
                      </div>
                      <div className="text-xs font-medium text-accent mt-0.5">{flag.key}</div>
                      <Text color="subtle" size="xs">{flag.name}</Text>
                    </div>
                  ))}
                </div>

                <div className="bg-bg border border-border rounded-lg p-3 text-xs text-fg-muted space-y-1">
                  <div className="font-medium text-fg">Flag Rules (ISA v0.1):</div>
                  <div>✓ ADD, SUB, ADDI update Z, N, C, V</div>
                  <div>✓ AND, OR, XOR, NOT update Z, N (C=0, V=0)</div>
                  <div>✗ MOVI, LOAD, STORE, branches, CALL/RET leave flags unchanged</div>
                </div>
              </Card>
            </div>

            <Card variant="elevated" padding="lg">
              <Heading level={4} className="mb-3 text-fg">Data Memory (non-zero words)</Heading>
              {state.memory.size === 0 ? (
                <div className="text-center py-4 text-sm text-fg-subtle">
                  No memory writes yet. Try the <span className="text-accent">Memory (08_example)</span> preset.
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2 text-xs font-mono">
                  <div className="text-fg-subtle font-medium">Word Addr</div>
                  <div className="text-fg-subtle font-medium">Hex</div>
                  <div className="text-fg-subtle font-medium">Decimal</div>
                  <div className="text-fg-subtle font-medium">Binary</div>
                  {Array.from(state.memory.entries())
                    .sort((a, b) => a[0] - b[0])
                    .map(([addr, val]) => (
                      <React.Fragment key={addr}>
                        <div className="px-2 py-1 bg-accent-bg text-accent rounded">0x{addr.toString(16).toUpperCase().padStart(4, '0')}</div>
                        <div className="px-2 py-1 text-fg">0x{val.toString(16).toUpperCase().padStart(4, '0')}</div>
                        <div className="px-2 py-1 text-fg">{val}</div>
                        <div className="px-2 py-1 text-fg-muted">{val.toString(2).padStart(16, '0').replace(/(.{4})/g, '$1 ')}</div>
                      </React.Fragment>
                    ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </Container>
    </section>
  );
};
