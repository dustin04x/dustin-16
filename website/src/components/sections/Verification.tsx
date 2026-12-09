import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { motionTokens } from '../../lib/motion-tokens';
import { Container } from '../ui/Container';
import { Heading, Text, Code, Pre, Mono } from '../ui/Typography';
import { Card } from '../ui/Card';
import { Button, Badge, Tabs, TabList, Tab, TabPanel } from '../ui/Button';
import { Icon } from '../ui/Icons';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

// Exact documented v1.0.0 verification layers from README.md & docs/verification.md
const verificationGates = [
  { layer: 'Adder (4b + 16b)', checks: 1524, type: 'Exhaustive + Random', target: 'make test-adder4 test-adder16', detail: '512 exhaustive 4-bit + 1,012 16-bit checks' },
  { layer: '16-bit ALU', checks: 6031, type: 'Directed + Random', target: 'make test-alu16', detail: 'All 6 ops, reserved opcodes, random operands' },
  { layer: 'Register File', checks: 4056, type: 'Directed + Random', target: 'make test-regfile', detail: 'Reset, writes, R0 writable, boundaries, random' },
  { layer: 'Control Path', checks: 1602, type: 'Directed + Random', target: 'make test-control-all', detail: 'Decoder, immediate gen, branch unit, control unit' },
  { layer: 'PC & Fetch', checks: 1746, type: 'Directed + Random', target: 'make test-fetch-all', detail: 'PC, incrementer, next-PC, fetch unit (515)' },
  { layer: 'Memory Subsystem', checks: 13, type: 'Directed', target: 'make test-memory', detail: 'Image load, 0-cycle read, sync write, reset' },
  { layer: 'ISA Validation', checks: 96, type: 'Spec Validation', target: 'make validate-isa', detail: 'scripts/validate_isa.py encoding round-trip' },
];

const RTL_VS_MODEL_TRACE = [
  { step: 1, pc: '0x0000', word: '0x9103', asm: 'MOVI R1, 3', rtlState: 'PC=0001 R1=0003 R3=0000 Z=0', refState: 'PC=0001 R1=0003 R3=0000 Z=0' },
  { step: 2, pc: '0x0001', word: '0x9300', asm: 'MOVI R3, 0', rtlState: 'PC=0002 R1=0003 R3=0000 Z=0', refState: 'PC=0002 R1=0003 R3=0000 Z=0' },
  { step: 3, pc: '0x0002', word: '0x8331', asm: 'ADDI R3, R3, 1', rtlState: 'PC=0003 R1=0003 R3=0001 Z=0', refState: 'PC=0003 R1=0003 R3=0001 Z=0' },
  { step: 4, pc: '0x0003', word: '0x811F', asm: 'ADDI R1, R1, -1', rtlState: 'PC=0004 R1=0002 R3=0001 Z=0', refState: 'PC=0004 R1=0002 R3=0001 Z=0' },
  { step: 5, pc: '0x0004', word: '0xE1FE', asm: 'BNE loop (-2)', rtlState: 'PC=0002 R1=0002 R3=0001 Z=0', refState: 'PC=0002 R1=0002 R3=0001 Z=0' },
  { step: 6, pc: '0x0002', word: '0x8331', asm: 'ADDI R3, R3, 1', rtlState: 'PC=0003 R1=0002 R3=0002 Z=0', refState: 'PC=0003 R1=0002 R3=0002 Z=0' },
  { step: 7, pc: '0x0003', word: '0x811F', asm: 'ADDI R1, R1, -1', rtlState: 'PC=0004 R1=0001 R3=0002 Z=0', refState: 'PC=0004 R1=0001 R3=0002 Z=0' },
  { step: 8, pc: '0x0004', word: '0xE1FE', asm: 'BNE loop (-2)', rtlState: 'PC=0002 R1=0001 R3=0002 Z=0', refState: 'PC=0002 R1=0001 R3=0002 Z=0' },
  { step: 9, pc: '0x0002', word: '0x8331', asm: 'ADDI R3, R3, 1', rtlState: 'PC=0003 R1=0001 R3=0003 Z=0', refState: 'PC=0003 R1=0001 R3=0003 Z=0' },
  { step: 10, pc: '0x0003', word: '0x811F', asm: 'ADDI R1, R1, -1', rtlState: 'PC=0004 R1=0000 R3=0003 Z=1', refState: 'PC=0004 R1=0000 R3=0003 Z=1' },
  { step: 11, pc: '0x0004', word: '0xE1FE', asm: 'BNE loop (not taken)', rtlState: 'PC=0005 R1=0000 R3=0003 Z=1', refState: 'PC=0005 R1=0000 R3=0003 Z=1' },
];

export const Verification: React.FC = () => {
  const [activeTab, setActiveTab] = useState('comparison');
  const [traceIdx, setTraceIdx] = useState(0);
  const [playingTrace, setPlayingTrace] = useState(true);

  useEffect(() => {
    if (!playingTrace) return;
    const id = setInterval(() => {
      setTraceIdx((prev) => (prev + 1) % RTL_VS_MODEL_TRACE.length);
    }, 1400);
    return () => clearInterval(id);
  }, [playingTrace]);

  const totalChecks = verificationGates.reduce((sum, g) => sum + g.checks, 0);

  const tabs = [
    { id: 'comparison', label: 'RTL vs Python Model', icon: 'checkCircle' },
    { id: 'gates', label: 'v1.0.0 Test Gates', icon: 'list' },
    { id: 'ci', label: 'CI Pipeline', icon: 'github' },
  ] as const;

  const currentRow = RTL_VS_MODEL_TRACE[traceIdx];

  return (
    <section id="verification" className="py-20 lg:py-32 bg-bg-elevated">
      <Container size="xl">
        <motion.div
          initial={{ opacity: 0, y: motionTokens.distance.md }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth }}
          className="mb-12"
        >
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <Heading level={2}>Verification Laboratory</Heading>
            <Badge variant="success" size="sm">v1.0.0 Documented Results</Badge>
          </div>
          <Text size="lg" color="muted" className="max-w-3xl">
            DUSTIN-16 is verified against an independent Python reference model (<Code>tools/refmodel/dustin16_ref.py</Code>)
            that shares no RTL code. <Code>tools/runner/run_program.py</Code> executes both on every program and
            compares PC, ZNVC flags, all 16 registers, and memory writes after every retired instruction.
          </Text>
        </motion.div>

        {/* Documented Summary Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <Card variant="elevated" padding="lg" className="text-center">
            <Mono className="text-3xl font-bold text-accent">{totalChecks.toLocaleString()}</Mono>
            <Text color="muted" size="sm" className="mt-1">Unit & ISA Checks</Text>
          </Card>
          <Card variant="elevated" padding="lg" className="text-center">
            <Mono className="text-3xl font-bold text-fg">18</Mono>
            <Text color="muted" size="sm" className="mt-1">Directed Programs (RTL=Ref)</Text>
          </Card>
          <Card variant="elevated" padding="lg" className="text-center">
            <Mono className="text-3xl font-bold text-fg">50 / 50</Mono>
            <Text color="muted" size="sm" className="mt-1">Seeded Random Programs</Text>
          </Card>
          <Card variant="elevated" padding="lg" className="text-center">
            <Mono className="text-3xl font-bold text-fg">23 + 23</Mono>
            <Text color="muted" size="sm" className="mt-1">Assembler & RefModel Tests</Text>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabList className="flex flex-wrap gap-2 mb-8 bg-bg border border-border rounded-lg p-1.5">
            {tabs.map((tab) => (
              <Tab
                key={tab.id}
                value={tab.id}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium transition-all"
              >
                <Icon name={tab.icon} size={16} />
                {tab.label}
              </Tab>
            ))}
          </TabList>

          <TabPanel value="comparison" className="space-y-6">
            <Card variant="elevated" padding="lg">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <Heading level={3} className="text-fg">Lockstep Comparison: <Code className="text-accent">programs/09_example_loop.asm</Code></Heading>
                  <Text color="muted" size="sm">
                    11 retired instructions compared field-by-field between Icarus Verilog (<Code>tb_program.sv</Code>) and <Code>ReferenceModel</Code>.
                  </Text>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setPlayingTrace(!playingTrace)}>
                    <Icon name={playingTrace ? 'pause' : 'play'} size={15} />
                    {playingTrace ? 'Pause' : 'Play'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPlayingTrace(false);
                      setTraceIdx((prev) => (prev + 1) % RTL_VS_MODEL_TRACE.length);
                    }}
                  >
                    <Icon name="step" size={15} />
                    Next Step
                  </Button>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4 mb-6">
                <div className="p-4 rounded-xl bg-bg border border-blue-500/40">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="info" size="xs">SystemVerilog RTL (Icarus)</Badge>
                    <Mono className="text-xs text-fg-subtle">Step {currentRow.step}/11</Mono>
                  </div>
                  <div className="font-mono text-sm text-fg mb-1">
                    {currentRow.pc}: {currentRow.word} ({currentRow.asm})
                  </div>
                  <div className="font-mono text-xs text-blue-300">{currentRow.rtlState}</div>
                </div>

                <div className="p-4 rounded-xl bg-bg border border-accent/40">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="accent" size="xs">Python Reference Model</Badge>
                    <Badge variant="success" size="xs">MATCH ✓</Badge>
                  </div>
                  <div className="font-mono text-sm text-fg mb-1">
                    {currentRow.pc}: {currentRow.word} ({currentRow.asm})
                  </div>
                  <div className="font-mono text-xs text-accent">{currentRow.refState}</div>
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto border border-border rounded-lg bg-bg">
                <table className="w-full text-xs font-mono">
                  <thead>
                    <tr className="border-b border-border text-left text-fg-subtle">
                      <th className="py-2 px-3">Step</th>
                      <th className="py-2 px-3">PC</th>
                      <th className="py-2 px-3">Instruction</th>
                      <th className="py-2 px-3">Post-State (RTL == RefModel)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {RTL_VS_MODEL_TRACE.map((row, idx) => (
                      <tr
                        key={row.step}
                        onClick={() => {
                          setPlayingTrace(false);
                          setTraceIdx(idx);
                        }}
                        className={`border-b border-border/40 cursor-pointer ${
                          idx === traceIdx ? 'bg-accent-bg text-accent' : 'text-fg-muted hover:bg-bg-elevated'
                        }`}
                      >
                        <td className="py-1.5 px-3">{row.step}</td>
                        <td className="py-1.5 px-3">{row.pc}</td>
                        <td className="py-1.5 px-3">{row.asm}</td>
                        <td className="py-1.5 px-3">{row.rtlState}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabPanel>

          <TabPanel value="gates" className="space-y-6">
            <Card variant="elevated" padding="lg">
              <Heading level={3} className="mb-4 text-fg">Documented v1.0.0 Verification Gates</Heading>
              <div className="overflow-x-auto mb-6">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-fg-muted uppercase tracking-wider text-xs">
                      <th className="pb-3 px-4">Layer</th>
                      <th className="pb-3 px-4">Checks</th>
                      <th className="pb-3 px-4">Method</th>
                      <th className="pb-3 px-4">Make Target</th>
                      <th className="pb-3 px-4">Scope</th>
                    </tr>
                  </thead>
                  <tbody>
                    {verificationGates.map((g) => (
                      <tr key={g.layer} className="border-b border-border/50 hover:bg-bg/40">
                        <td className="py-3 px-4 font-medium text-fg">{g.layer}</td>
                        <td className="py-3 px-4 font-mono text-accent">{g.checks.toLocaleString()}</td>
                        <td className="py-3 px-4"><Badge variant="info" size="xs">{g.type}</Badge></td>
                        <td className="py-3 px-4"><Code className="text-xs">{g.target}</Code></td>
                        <td className="py-3 px-4 text-fg-muted text-xs">{g.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={verificationGates} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#d7cebb" />
                    <XAxis type="number" tick={{ fill: '#5d647d', fontSize: 11 }} />
                    <YAxis dataKey="layer" type="category" width={130} tick={{ fill: '#5d647d', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#fffdf7', borderColor: '#d7cebb', color: '#252b49', borderRadius: 8 }}
                      formatter={(v: unknown) => [`${Number(v).toLocaleString()} checks`, 'Checks']}
                    />
                    <Bar dataKey="checks" fill="#148f88" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card variant="default" padding="lg">
              <Heading level={4} className="mb-2 text-fg">What is Not Verified (docs/verification.md)</Heading>
              <ul className="space-y-1 text-sm text-fg-muted">
                <li>• <strong className="text-fg">Formal equivalence:</strong> Verification is simulation-based over directed and seeded-random programs (not SymbiYosys).</li>
                <li>• <strong className="text-fg">Timing / clock frequency:</strong> <Code>make synth</Code> runs Yosys synthesis + <Code>check -assert</Code>, not FPGA place-and-route STA.</li>
                <li>• <strong className="text-fg">Unimplemented features:</strong> Byte addressing, exceptions, interrupts, and pipelining are planned milestones, not implemented or tested.</li>
              </ul>
            </Card>
          </TabPanel>

          <TabPanel value="ci" className="space-y-6">
            <Card variant="elevated" padding="lg">
              <Heading level={3} className="mb-4 text-fg">GitHub Actions CI Gates (.github/workflows/ci.yml)</Heading>
              <div className="grid md:grid-cols-3 gap-4 mb-6">
                <div className="p-4 bg-bg border border-border rounded-lg">
                  <Badge variant="success" size="xs" className="mb-2">Gate 1</Badge>
                  <Heading level={4} className="text-fg mb-1">make test-all</Heading>
                  <Text color="muted" size="xs">Runs all unit testbenches, CPU integration, Rust assembler tests, Python refmodel, 18 directed + 50 random programs, and ISA validation.</Text>
                </div>
                <div className="p-4 bg-bg border border-border rounded-lg">
                  <Badge variant="success" size="xs" className="mb-2">Gate 2</Badge>
                  <Heading level={4} className="text-fg mb-1">make lint</Heading>
                  <Text color="muted" size="xs">Icarus Verilog <Code>-Wall</Code>, Yosys hierarchy check, Python <Code>py_compile</Code>, and Rust <Code>cargo clippy -D warnings</Code>.</Text>
                </div>
                <div className="p-4 bg-bg border border-border rounded-lg">
                  <Badge variant="success" size="xs" className="mb-2">Gate 3</Badge>
                  <Heading level={4} className="text-fg mb-1">make synth</Heading>
                  <Text color="muted" size="xs">Yosys synthesis of <Code>dustin16_cpu</Code> with <Code>check -assert</Code> to verify zero synthesis errors.</Text>
                </div>
              </div>
              <Pre className="font-mono text-xs bg-bg border border-border p-4 rounded-lg overflow-x-auto">
{`# Run locally from repository root
make test-all
make lint
make synth`}
              </Pre>
            </Card>
          </TabPanel>
        </Tabs>
      </Container>
    </section>
  );
};
