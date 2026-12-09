import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Container } from '../ui/Container';
import { Heading, Text, Code } from '../ui/Typography';
import { Card, Separator } from '../ui/Card';
import { Button, Badge } from '../ui/Button';
import { Icon } from '../ui/Icons';
import { motionTokens } from '../../lib/motion-tokens';

interface ArchitecturePart {
  id: string;
  name: string;
  label: string;
  rtlFile: string;
  color: string;
  position: [number, number];
  description: string;
  details: string[];
  signals: { name: string; desc: string }[];
}

const parts: ArchitecturePart[] = [
  {
    id: 'pc',
    name: 'Program Counter',
    label: 'PC',
    rtlFile: 'rtl/control/program_counter.sv',
    color: '#bf5b4b',
    position: [80, 82],
    description: '16-bit register holding the word address of the currently executing instruction.',
    details: ['Synchronous active-high reset to 0x0000', 'Held by HALT or illegal instructions', 'Wraps naturally at 0xFFFF'],
    signals: [{ name: 'pc_next_sel', desc: '00=seq, 01=branch, 10=jump, 11=return' }, { name: 'pc[15:0]', desc: 'Current word address' }],
  },
  {
    id: 'imem',
    name: 'Instruction Memory',
    label: 'I-Mem',
    rtlFile: 'rtl/memory/instruction_memory.sv',
    color: '#456f9d',
    position: [230, 82],
    description: '65,536 × 16-bit word-addressable memory with combinational read.',
    details: ['Address is the PC word index', 'Initialized from $readmemh images', 'Separate from data memory'],
    signals: [{ name: 'addr[15:0]', desc: 'Word address from PC' }, { name: 'data_out[15:0]', desc: 'Instruction at addr' }],
  },
  {
    id: 'decoder',
    name: 'Instruction Decoder',
    label: 'Decoder',
    rtlFile: 'rtl/control/instruction_decoder.sv',
    color: '#bf5b4b',
    position: [380, 82],
    description: 'Combinationally extracts instruction fields and classifies each operation.',
    details: ['Supports all six instruction formats', 'Identifies ALU, memory, branch, and control ops', 'Flags illegal and reserved encodings'],
    signals: [{ name: 'opcode[3:0]', desc: 'Primary operation' }, { name: 'rd/rs1/rs2', desc: 'Register fields' }],
  },
  {
    id: 'control',
    name: 'Control Unit',
    label: 'Control',
    rtlFile: 'rtl/control/control_unit.sv',
    color: '#bf5b4b',
    position: [530, 82],
    description: 'Generates datapath, register, memory, and next-PC control signals.',
    details: ['Selects ALU op and operand source', 'Controls writeback and memory access', 'Stops fetch on HALT or illegal instruction'],
    signals: [{ name: 'reg_write_enable', desc: 'Register write qualifier' }, { name: 'pc_next_sel[1:0]', desc: 'Next-PC source' }],
  },
  {
    id: 'nextpc',
    name: 'Next-PC Selection',
    label: 'Next PC',
    rtlFile: 'rtl/control/next_pc.sv',
    color: '#bf5b4b',
    position: [680, 82],
    description: 'Chooses the next word address from four supported sources.',
    details: ['Sequential: PC + 1', 'Taken branch: PC + sext(offset8)', 'Register jump and RET via R15'],
    signals: [{ name: 'pc_next_sel[1:0]', desc: 'Four-way source select' }, { name: 'next_pc[15:0]', desc: 'Selected next address' }],
  },
  {
    id: 'branch',
    name: 'Branch Unit',
    label: 'Branch',
    rtlFile: 'rtl/control/branch_unit.sv',
    color: '#bf5b4b',
    position: [80, 332],
    description: 'Evaluates nine branch conditions against the stored flags.',
    details: ['BEQ, BNE, BMI, BPL, BCS, BCC, BVS, BVC, JMP', 'Reserved conditions are never taken', 'Branches read the stored status flags'],
    signals: [{ name: 'cond[3:0]', desc: 'Condition selector' }, { name: 'taken', desc: 'Branch decision' }],
  },
  {
    id: 'immgen',
    name: 'Immediate Generator',
    label: 'ImmGen',
    rtlFile: 'rtl/control/immediate_generator.sv',
    color: '#bf5b4b',
    position: [230, 332],
    description: 'Sign- or zero-extends the immediate fields used by each instruction format.',
    details: ['imm4 and offset4 sign-extend', 'MOVI imm8 zero-extends', 'Branch offset8 sign-extends'],
    signals: [{ name: 'sel[1:0]', desc: 'Extension mode' }, { name: 'extended[15:0]', desc: 'Extended immediate' }],
  },
  {
    id: 'regfile',
    name: 'Register File',
    label: 'Registers',
    rtlFile: 'rtl/registers/register_file_16bit.sv',
    color: '#148f88',
    position: [380, 332],
    description: '16 × 16-bit registers with two asynchronous read ports and one synchronous write port.',
    details: ['All registers are writable, including R0', 'R14 (SP) and R15 (LR) are software conventions', 'Reset clears all registers'],
    signals: [{ name: 'read_data_a/b', desc: 'Two asynchronous read values' }, { name: 'write_enable', desc: 'Synchronous write control' }],
  },
  {
    id: 'alu',
    name: 'Arithmetic Logic Unit',
    label: 'ALU',
    rtlFile: 'rtl/alu/alu_16bit.sv',
    color: '#a96622',
    position: [530, 332],
    description: 'Shares one 16-bit adder between ADD and SUB; logic operations use independent gates.',
    details: ['SUB = A + ~B + 1', 'AND, OR, XOR, NOT bypass the adder', 'Produces Z, N, C, V flags'],
    signals: [{ name: 'alu_op[2:0]', desc: 'ADD, SUB, AND, OR, XOR, NOT' }, { name: 'result[15:0]', desc: 'ALU output' }],
  },
  {
    id: 'status',
    name: 'Status Register',
    label: 'Flags',
    rtlFile: 'rtl/core/status_register.sv',
    color: '#bf5b4b',
    position: [680, 332],
    description: 'Stores ALU flags on the rising edge when flag_update_enable is asserted.',
    details: ['Stores Z, N, C, V', 'Updated by ALU ops and ADDI only', 'Branches read the stored values'],
    signals: [{ name: 'flag_update_enable', desc: 'Synchronous write qualifier' }, { name: 'Z/N/C/V', desc: 'Stored architectural flags' }],
  },
  {
    id: 'dmem',
    name: 'Data Memory',
    label: 'D-Mem',
    rtlFile: 'rtl/memory/data_memory.sv',
    color: '#7d669f',
    position: [380, 207],
    description: 'Separate 65,536 × 16-bit word-addressable memory for LOAD and STORE.',
    details: ['Combinational read when enabled', 'Synchronous write on the rising edge', 'Reset does not clear program data'],
    signals: [{ name: 'addr[15:0]', desc: 'Effective word address' }, { name: 'read/write_enable', desc: 'Memory access controls' }],
  },
];

const links: Array<{ from: string; to: string; color: string }> = [
  { from: 'pc', to: 'imem', color: '#456f9d' },
  { from: 'imem', to: 'decoder', color: '#bf5b4b' },
  { from: 'decoder', to: 'regfile', color: '#148f88' },
  { from: 'decoder', to: 'immgen', color: '#bf5b4b' },
  { from: 'decoder', to: 'branch', color: '#bf5b4b' },
  { from: 'decoder', to: 'control', color: '#bf5b4b' },
  { from: 'immgen', to: 'alu', color: '#a96622' },
  { from: 'regfile', to: 'alu', color: '#148f88' },
  { from: 'alu', to: 'regfile', color: '#a96622' },
  { from: 'alu', to: 'status', color: '#bf5b4b' },
  { from: 'alu', to: 'dmem', color: '#7d669f' },
  { from: 'dmem', to: 'regfile', color: '#7d669f' },
  { from: 'branch', to: 'nextpc', color: '#bf5b4b' },
  { from: 'control', to: 'nextpc', color: '#bf5b4b' },
  { from: 'control', to: 'alu', color: '#a96622' },
  { from: 'control', to: 'regfile', color: '#148f88' },
  { from: 'control', to: 'dmem', color: '#7d669f' },
  { from: 'nextpc', to: 'pc', color: '#bf5b4b' },
  { from: 'regfile', to: 'nextpc', color: '#148f88' },
];

export const Architecture: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showConnections, setShowConnections] = useState(true);
  const selected = parts.find((part) => part.id === selectedId) ?? null;
  const positions = useMemo(() => new Map(parts.map((part) => [part.id, part.position])), []);

  const selectPart = (id: string) => setSelectedId((current) => current === id ? null : id);
  const onKeyDown = (event: React.KeyboardEvent<SVGGElement>, id: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectPart(id);
    }
  };

  return (
    <section id="architecture" className="bg-bg-elevated py-20 lg:py-32">
      <Container size="xl">
        <motion.div
          initial={{ opacity: 0, y: motionTokens.distance.md }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth }}
          className="mb-12"
        >
          <div className="section-kicker mb-4">The actual RTL, made legible</div>
          <Heading level={2} className="mb-4">Architecture Explorer</Heading>
          <Text size="lg" color="muted" className="max-w-3xl">
            Follow the implemented blocks from the program counter through decode, execution, memory, and writeback.
            Select any block to inspect its real SystemVerilog module and interface signals.
          </Text>
        </motion.div>

        <div className="grid min-w-0 items-start gap-6 lg:grid-cols-12">
          <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-bg-card p-3 shadow-lift lg:col-span-8 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold tracking-wider text-fg-muted">
                <span className="h-2 w-2 rounded-full bg-accent" />
                11 IMPLEMENTED RTL BLOCKS
              </div>
              <Button variant="secondary" size="sm" onClick={() => setShowConnections((value) => !value)} aria-pressed={showConnections}>
                <Icon name="share" size={15} />
                {showConnections ? 'Hide signal paths' : 'Show signal paths'}
              </Button>
            </div>
            <svg
              viewBox="0 0 760 410"
              role="group"
              aria-label="Interactive diagram of DUSTIN-16 processor modules and signal paths"
              className="architecture-diagram pixel-diagram h-auto w-full overflow-visible"
            >
              <defs>
                <marker id="architecture-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth">
                  <path d="M0,0 L0,6 L7,3 z" fill="#7c8294" />
                </marker>
                <pattern id="architecture-grid" width="22" height="22" patternUnits="userSpaceOnUse">
                  <rect x="1" y="1" width="2" height="2" fill="#d5ccba" />
                </pattern>
              </defs>
              <rect x="0" y="0" width="760" height="410" fill="#f8f3e8" />
              <rect x="0" y="0" width="760" height="410" fill="url(#architecture-grid)" />

              {showConnections && links.map((link, index) => {
                const from = positions.get(link.from);
                const to = positions.get(link.to);
                if (!from || !to) return null;
                const [x1, y1] = from;
                const [x2, y2] = to;
                const midX = (x1 + x2) / 2;
                const lane = y1 === y2 ? (index % 2 ? y1 - 14 : y1 + 14) : midX;
                const isActive = [selectedId, hoveredId].some((id) => id === link.from || id === link.to);
                return (
                  <path
                    key={`${link.from}-${link.to}`}
                    d={y1 === y2
                      ? `M ${x1} ${y1} H ${midX} V ${lane} H ${x2} V ${y2}`
                      : `M ${x1} ${y1} H ${lane} V ${y2} H ${x2}`}
                    fill="none"
                    stroke={isActive ? link.color : '#a6a9b2'}
                    strokeWidth={isActive ? 2.4 : 1.4}
                    strokeOpacity={isActive ? 0.96 : 0.58}
                    markerEnd="url(#architecture-arrow)"
                  />
                );
              })}

              <text x="380" y="266" textAnchor="middle" fill="#697087" fontFamily="JetBrains Mono" fontSize="9" fontWeight="700" letterSpacing="1.5">
                SINGLE-CYCLE · ONE INSTRUCTION PER CLOCK
              </text>

              {parts.map((part) => {
                const [x, y] = part.position;
                const isSelected = selectedId === part.id;
                const isHighlighted = isSelected || hoveredId === part.id;
                return (
                  <g
                    key={part.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${part.name}: ${part.description}`}
                    aria-pressed={isSelected}
                    onClick={() => selectPart(part.id)}
                    onKeyDown={(event) => onKeyDown(event, part.id)}
                    onMouseEnter={() => setHoveredId(part.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    className="architecture-node cursor-pointer outline-none"
                  >
                    <rect
                      x={x - 54}
                      y={y - 25}
                      width="108"
                      height="50"
                      rx="7"
                      fill={isHighlighted ? '#e5f1eb' : '#fffdf7'}
                      stroke={part.color}
                      strokeWidth={isHighlighted ? 2.5 : 1.2}
                    />
                    <rect x={x - 40} y={y - 4} width="8" height="8" fill={part.color} />
                    <text x={x + 2} y={y + 4} textAnchor="middle" fill="#252b49" fontFamily="JetBrains Mono" fontSize="10" fontWeight="700">
                      {part.label}
                    </text>
                    <rect
                      x={x - 55}
                      y={y - 26}
                      width="110"
                      height="52"
                      rx="7"
                      fill="transparent"
                      stroke="transparent"
                      className="focus-visible:stroke-accent"
                    />
                  </g>
                );
              })}
            </svg>
            <p className="architecture-mobile-hint">
              Tap a block to inspect its connections, signals, and RTL module.
            </p>
            <div className="architecture-block-list mt-4 flex flex-wrap gap-2 px-1" role="group" aria-label="Choose an architecture block">
              {parts.map((part) => (
                <button
                  type="button"
                  key={part.id}
                  onClick={() => selectPart(part.id)}
                  aria-pressed={selectedId === part.id}
                  className={`min-h-9 rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    selectedId === part.id ? 'border-accent bg-accent text-white' : 'border-border bg-bg-elevated text-fg-muted hover:border-accent/50 hover:bg-accent-bg'
                  }`}
                >
                  {part.name}
                </button>
              ))}
            </div>
          </div>

          <div className="min-w-0 lg:col-span-4">
            <Card variant="elevated" padding="lg">
              {selected ? (
                <div>
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <div className="mb-1 flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: selected.color }} />
                        <Heading level={3}>{selected.name}</Heading>
                      </div>
                      <Code className="text-xs">{selected.rtlFile}</Code>
                      <Text color="muted" size="sm" className="mt-3">{selected.description}</Text>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedId(null)} aria-label="Clear selected block">
                      <Icon name="x" size={16} />
                    </Button>
                  </div>
                  <Separator className="my-4" />
                  <Heading level={4} className="mb-2">What it does</Heading>
                  <ul className="space-y-2">
                    {selected.details.map((detail) => (
                      <li key={detail} className="flex gap-2 text-sm text-fg-muted">
                        <Icon name="check" size={14} className="mt-1 shrink-0 text-success" />
                        {detail}
                      </li>
                    ))}
                  </ul>
                  <Heading level={4} className="mb-2 mt-5">Key signals</Heading>
                  <div className="space-y-2">
                    {selected.signals.map((signal) => (
                      <div key={signal.name} className="rounded-xl border border-border bg-bg p-3">
                        <Code className="text-xs text-accent">{signal.name}</Code>
                        <Text color="muted" size="xs" className="mt-1">{signal.desc}</Text>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div className="mb-4 flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-bg text-accent">
                      <Icon name="cpu" size={20} />
                    </span>
                    <Heading level={3}>Follow a signal</Heading>
                  </div>
                  <Text color="muted" size="sm">
                    Select any block in the map or list. Connections are architectural signals, not pipeline stages.
                  </Text>
                  <div className="mt-5 grid grid-cols-2 gap-2">
                    {[
                      ['16-bit PC', 'Word address'],
                      ['Separate I/D-Mem', '65,536 words each'],
                      ['Single-cycle', 'No pipeline'],
                      ['11 RTL blocks', 'Implemented'],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-xl border border-border bg-bg p-3">
                        <div className="font-mono text-xs font-bold text-fg">{label}</div>
                        <div className="mt-1 text-[11px] text-fg-muted">{value}</div>
                      </div>
                    ))}
                  </div>
                  <Badge variant="success" className="mt-5">Implemented and verified</Badge>
                </>
              )}
            </Card>
          </div>
        </div>
      </Container>
    </section>
  );
};
