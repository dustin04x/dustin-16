import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Container } from '../ui/Container';
import { Heading, Text, Code, Pre, Mono } from '../ui/Typography';
import { Card, Separator } from '../ui/Card';
import { Button, Badge } from '../ui/Button';
import { Icon } from '../ui/Icons';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { motionTokens } from '../../lib/motion-tokens';

type SignalKind = 'data' | 'control';
type SignalFilter = 'all' | SignalKind;

const instructionPhases = [
  {
    phase: 1,
    name: 'FETCH',
    description: 'PC drives instruction memory address. I-Mem returns word 0x2312 combinationally.',
    activeComponent: 'pc',
    activeSignal: 'pc->imem',
    registers: { pc: '0x0002' },
    code: `pc = 0x0002\ninstr_addr = pc\ninstr_data = I-Mem[pc]  // 0x2312 (ADD R3, R1, R2)`,
  },
  {
    phase: 2,
    name: 'DECODE',
    description: 'Decoder extracts opcode, rd, rs1, rs2. Control unit generates datapath enables.',
    activeComponent: 'decoder',
    activeSignal: 'imem->decoder',
    registers: { pc: '0x0002', instr: '0x2312' },
    code: `opcode = 0x2 (ADD)\nrd = 3, rs1 = 1, rs2 = 2\nis_alu_op = 1, is_add = 1\ncontrol: alu_op=ADD, reg_wr=1`,
  },
  {
    phase: 3,
    name: 'READ REGS',
    description: 'Register file asynchronously reads R1=5 and R2=3 onto both read ports.',
    activeComponent: 'regfile',
    activeSignal: 'decoder->regfile',
    registers: { pc: '0x0002', r1: 5, r2: 3 },
    code: `read_addr_a = rs1 = 1\nread_addr_b = rs2 = 2\nread_data_a = R1 = 5\nread_data_b = R2 = 3`,
  },
  {
    phase: 4,
    name: 'EXECUTE',
    description: 'ALU computes ADD: 5 + 3 = 8. Flags computed: Z=0, N=0, C=0, V=0.',
    activeComponent: 'alu',
    activeSignal: 'regfile->alu',
    registers: { pc: '0x0002', r1: 5, r2: 3, alu_result: 8 },
    code: `alu_op = ADD (000)\noperand_a = 5, operand_b = 3\nresult = 8\nflags: Z=0 N=0 C=0 V=0`,
  },
  {
    phase: 5,
    name: 'WRITEBACK (CLK ↑)',
    description: 'On the rising clock edge, R3 ← 8, flags commit, and PC advances to 0x0003.',
    activeComponent: 'regfile',
    activeSignal: 'alu->regfile',
    registers: { pc: '0x0003', r3: 8, flags: 'Z=0 N=0 C=0 V=0' },
    code: `reg_write_enable = 1\nreg_write_addr = rd = 3\nreg_write_data = alu_result = 8\npc_next = pc + 1 = 0x0003\nstatus: Z=0 N=0 C=0 V=0`,
  },
];

const nodes = [
  { id: 'pc', name: 'Program counter', x: 82, y: 92, color: '#bf5b4b' },
  { id: 'imem', name: 'Instruction memory', x: 240, y: 92, color: '#456f9d' },
  { id: 'decoder', name: 'Decode', x: 398, y: 92, color: '#bf5b4b' },
  { id: 'control', name: 'Control', x: 556, y: 92, color: '#bf5b4b' },
  { id: 'nextpc', name: 'Next PC', x: 714, y: 92, color: '#bf5b4b' },
  { id: 'branch', name: 'Branch + flags', x: 82, y: 262, color: '#bf5b4b' },
  { id: 'regfile', name: 'Register file', x: 240, y: 262, color: '#148f88' },
  { id: 'immgen', name: 'Immediate gen', x: 398, y: 262, color: '#bf5b4b' },
  { id: 'alu', name: 'ALU', x: 556, y: 262, color: '#a96622' },
  { id: 'dmem', name: 'Data memory', x: 714, y: 262, color: '#7d669f' },
];

const signals: Array<{ from: string; to: string; label: string; type: SignalKind }> = [
  { from: 'pc', to: 'imem', label: 'word address', type: 'data' },
  { from: 'imem', to: 'decoder', label: 'instruction', type: 'data' },
  { from: 'decoder', to: 'control', label: 'opcode', type: 'control' },
  { from: 'control', to: 'nextpc', label: 'PC select', type: 'control' },
  { from: 'nextpc', to: 'pc', label: 'next address', type: 'control' },
  { from: 'decoder', to: 'regfile', label: 'register fields', type: 'data' },
  { from: 'decoder', to: 'immgen', label: 'immediate', type: 'data' },
  { from: 'regfile', to: 'alu', label: 'operands', type: 'data' },
  { from: 'immgen', to: 'alu', label: 'extended value', type: 'data' },
  { from: 'alu', to: 'regfile', label: 'writeback', type: 'data' },
  { from: 'alu', to: 'dmem', label: 'address / result', type: 'data' },
  { from: 'dmem', to: 'regfile', label: 'load data', type: 'data' },
  { from: 'branch', to: 'nextpc', label: 'taken', type: 'control' },
  { from: 'regfile', to: 'branch', label: 'stored flags', type: 'data' },
];

export const Datapath: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [signalFilter, setSignalFilter] = useState<SignalFilter>('all');
  const reducedMotion = useReducedMotion();
  const stepData = instructionPhases[currentStep];

  useEffect(() => {
    if (!playing) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setCurrentStep((previous) => (previous + 1) % instructionPhases.length);
      }
    }, (reducedMotion ? 3000 : 2400) / speed);
    return () => window.clearInterval(interval);
  }, [playing, speed, reducedMotion]);

  const step = (direction: number) => {
    setPlaying(false);
    setCurrentStep((previous) => (previous + direction + instructionPhases.length) % instructionPhases.length);
  };

  return (
    <section id="datapath" className="bg-bg py-20 lg:py-32">
      <Container size="xl">
        <motion.div
          initial={{ opacity: 0, y: motionTokens.distance.md }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth }}
          className="mb-12"
        >
          <div className="section-kicker mb-4">One instruction · one clock</div>
          <Heading level={2} className="mb-4">Watch a datapath in motion</Heading>
          <Text size="lg" color="muted" className="max-w-3xl">
            Trace <Code>ADD R3, R1, R2</Code> (<Code>0x2312</Code>) through five logical phases inside one single-cycle instruction.
            These are not pipeline stages: there are no pipeline registers, stalls, or forwarding.
          </Text>
        </motion.div>

        <div className="grid min-w-0 items-start gap-6 lg:grid-cols-12">
          <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-[#f2ead8] p-4 shadow-lift lg:col-span-8 sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <Badge variant="accent">ADD R3, R1, R2 <span className="font-mono">0x2312</span></Badge>
              <div className="flex flex-wrap gap-1">
                {(['all', 'data', 'control'] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setSignalFilter(filter)}
                    aria-pressed={signalFilter === filter}
                    className={`min-h-8 rounded-full px-3 text-xs font-semibold capitalize transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                      signalFilter === filter ? 'bg-accent text-white' : 'bg-bg-card text-fg-muted hover:bg-bg-elevated'
                    }`}
                  >
                    {filter === 'all' ? 'All paths' : `${filter} paths`}
                  </button>
                ))}
              </div>
            </div>

            <svg viewBox="0 0 796 355" role="img" aria-label="Diagram showing processor blocks and the currently active instruction signal" className="pixel-diagram h-auto w-full">
              <defs>
                <marker id="datapath-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth">
                  <path d="M0,0 L0,6 L7,3 z" fill="#7c8294" />
                </marker>
              </defs>
              {signals
                .filter((signal) => signalFilter === 'all' || signal.type === signalFilter)
                .map((signal, index) => {
                  const from = nodes.find((node) => node.id === signal.from);
                  const to = nodes.find((node) => node.id === signal.to);
                  if (!from || !to) return null;
                  const isActive = signal.from === stepData.activeSignal.split('->')[0] && signal.to === stepData.activeSignal.split('->')[1];
                  const midpoint = (from.x + to.x) / 2;
                  const lane = from.y === to.y ? ((index % 2) * 2 - 1) * 18 : midpoint;
                  const path = from.y === to.y
                    ? `M ${from.x} ${from.y} H ${midpoint} V ${from.y + lane} H ${to.x} V ${to.y}`
                    : `M ${from.x} ${from.y} H ${lane} V ${to.y} H ${to.x}`;
                  return (
                    <g key={`${signal.from}-${signal.to}`}>
                      <path
                        d={path}
                        fill="none"
                        stroke={isActive ? from.color : '#a6a9b2'}
                        strokeWidth={isActive ? 3 : 1.4}
                        strokeDasharray={signal.type === 'control' ? '4 4' : undefined}
                        strokeOpacity={isActive ? 1 : 0.62}
                        markerEnd="url(#datapath-arrow)"
                      />
                      {isActive && (
                        <rect x={midpoint - 5} y={(from.y + to.y) / 2 - 5} width="10" height="10" fill={from.color} />
                      )}
                    </g>
                  );
                })}
              {nodes.map((node) => {
                const active = stepData.activeComponent === node.id;
                return (
                  <g key={node.id} aria-label={`${node.name}${active ? ', active in this phase' : ''}`}>
                    <rect
                      x={node.x - 58}
                      y={node.y - 27}
                      width="116"
                      height="54"
                      rx="2"
                      fill={active ? '#e5f1eb' : '#fffdf7'}
                      stroke={node.color}
                      strokeWidth={active ? 2.8 : 1.2}
                    />
                    <rect x={node.x - 43} y={node.y - 4} width="8" height="8" fill={node.color} />
                    <text x={node.x + 4} y={node.y + 4} textAnchor="middle" fill="#252b49" fontFamily="JetBrains Mono" fontWeight="700" fontSize="10">
                      {node.name}
                    </text>
                  </g>
                );
              })}
              <text x="398" y="338" textAnchor="middle" fill="#5d647d" fontFamily="JetBrains Mono" fontSize="10" letterSpacing="2">
                PHASE {currentStep + 1} / 5 · {stepData.name}
              </text>
            </svg>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                <Button variant={playing ? 'secondary' : 'primary'} size="sm" onClick={() => setPlaying((value) => !value)} aria-pressed={playing}>
                  <Icon name={playing ? 'pause' : 'play'} size={15} />
                  {playing ? 'Pause' : 'Play'}
                </Button>
                <Button variant="secondary" size="sm" onClick={() => step(-1)} disabled={playing}>
                  <Icon name="chevronLeft" size={15} />
                  Back
                </Button>
                <Button variant="secondary" size="sm" onClick={() => step(1)} disabled={playing}>
                  Next
                  <Icon name="chevronRight" size={15} />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => { setPlaying(false); setCurrentStep(0); }}>
                  <Icon name="reset" size={15} />
                  Reset
                </Button>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-fg-muted">
                Speed
                <select
                  value={speed}
                  onChange={(event) => setSpeed(Number(event.target.value))}
                  className="rounded-lg border border-border bg-bg-card px-2 py-2 font-mono text-xs text-fg"
                  aria-label="Animation speed"
                >
                  <option value={0.5}>0.5×</option>
                  <option value={1}>1×</option>
                  <option value={2}>2×</option>
                </select>
              </label>
            </div>
            <div className="mt-4 flex justify-center gap-2" role="group" aria-label="Choose instruction phase">
              {instructionPhases.map((phase, index) => (
                <button
                  type="button"
                  key={phase.phase}
                  onClick={() => { setPlaying(false); setCurrentStep(index); }}
                  aria-label={`Phase ${phase.phase}: ${phase.name}`}
                  aria-current={currentStep === index ? 'step' : undefined}
                  className={`h-3 rounded-sm transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    currentStep === index ? 'w-9 bg-accent' : 'w-3 bg-border hover:bg-fg-subtle'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="min-w-0 space-y-5 lg:col-span-4">
            <Card variant="elevated" padding="lg" aria-live="polite">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-bg font-mono text-lg font-bold text-accent">
                  {currentStep + 1}
                </div>
                <div>
                  <Heading level={3}>{stepData.name}</Heading>
                  <Text color="muted" size="xs">Logical phase {stepData.phase} of 5</Text>
                </div>
              </div>
              <Text color="muted" className="mb-5">{stepData.description}</Text>
              <Separator className="my-4" />
              <Heading level={4} className="mb-2">Active state</Heading>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(stepData.registers).map(([register, value]) => (
                  <div key={register} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-bg p-2 text-xs">
                    <Code className="text-accent">{register.toUpperCase()}</Code>
                    <Mono className="text-right">{typeof value === 'number' ? `0x${value.toString(16).toUpperCase().padStart(4, '0')}` : value}</Mono>
                  </div>
                ))}
              </div>
              <Separator className="my-4" />
              <Heading level={4} className="mb-2">RTL signal behavior</Heading>
              <Pre className="max-h-44 overflow-y-auto text-xs">{stepData.code}</Pre>
            </Card>
            <Card padding="md">
              <Heading level={4} className="mb-3">Signal legend</Heading>
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-3 text-fg-muted"><span className="w-8 border-t-2 border-accent" />Data: operands, results, addresses</div>
                <div className="flex items-center gap-3 text-fg-muted"><span className="w-8 border-t-2 border-dashed border-[#bf5b4b]" />Control: enables and mux selection</div>
              </div>
            </Card>
          </div>
        </div>
      </Container>
    </section>
  );
};
