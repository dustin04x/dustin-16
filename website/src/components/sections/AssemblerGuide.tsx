import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { motionTokens } from '../../lib/motion-tokens';
import { Container } from '../ui/Container';
import { Heading, Text, Code, Pre } from '../ui/Typography';
import { Card } from '../ui/Card';
import { Button, Badge, Tabs, TabList, Tab, TabPanel } from '../ui/Button';
import { Icon } from '../ui/Icons';
import { assembleProgram } from '../../lib/assembler';

const LOOP_EXAMPLE = `; programs/09_example_loop.asm
MOVI R1, 3       ; word 0
MOVI R3, 0       ; word 1
loop:            ; label = word 2 (0x0002)
ADDI R3, R3, 1   ; word 2
ADDI R1, R1, -1  ; word 3
BNE  loop        ; word 4 -> disp = 2 - 4 = -2 -> 0xE1FE
HALT             ; word 5`;

const PIPELINE_STAGES = [
  {
    id: 'source',
    title: 'Assembly Source',
    detail: 'Human-readable mnemonics, registers (R0–R15 / SP / LR), labels, and comments.',
    highlight: 'BNE loop  ; at PC = 0x0004',
  },
  {
    id: 'pass1',
    title: 'First Pass (Scan)',
    detail: 'Walks parsed lines, assigns word addresses, and records each label in the symbol table.',
    highlight: 'Symbol Table: { loop: 0x0002 }',
  },
  {
    id: 'labels',
    title: 'Label Resolution',
    detail: 'Computes signed PC-relative word displacement: target − current_pc.',
    highlight: 'offset = 0x0002 − 0x0004 = −2 (0xFE)',
  },
  {
    id: 'pass2',
    title: 'Second Pass (Encode)',
    detail: 'Checks operand ranges (−128..+127 for branches) and packs 16-bit fields.',
    highlight: '1110 (BRANCH) | 0001 (BNE) | 11111110 (−2)',
  },
  {
    id: 'machine',
    title: 'Machine Code',
    detail: 'Produces 16-bit instruction words in hex, $readmemh (.mem), or binary format.',
    highlight: '@0000: 9103, 9300, 8331, 811F, E1FE, 1000',
  },
  {
    id: 'imem',
    title: 'Instruction Memory',
    detail: 'Loaded via $readmemh into instruction_memory.sv for simulation or FPGA ROM init.',
    highlight: 'I-Mem[0x0004] = 0xE1FE',
  },
];

export const AssemblerGuide: React.FC = () => {
  const [activeTab, setActiveTab] = useState('pipeline');
  const [activeStage, setActiveStage] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [editorContent, setEditorContent] = useState(LOOP_EXAMPLE);
  const [outputFormat, setOutputFormat] = useState<'mem' | 'hex' | 'bin'>('mem');

  useEffect(() => {
    if (!autoPlay) return;
    const id = setInterval(() => {
      setActiveStage((prev) => (prev + 1) % PIPELINE_STAGES.length);
    }, 2200);
    return () => clearInterval(id);
  }, [autoPlay]);

  const assembled = assembleProgram(editorContent);

  const formattedOutput = (() => {
    if (assembled.errors.length > 0) {
      return assembled.errors.map((e) => `error at line ${e.line}: ${e.message}`).join('\n');
    }
    if (outputFormat === 'bin') {
      return assembled.instructions.map((ins) => ins.word.toString(2).padStart(16, '0')).join('\n');
    }
    const words = assembled.instructions.map((ins) => ins.word.toString(16).toUpperCase().padStart(4, '0'));
    return outputFormat === 'mem' ? ['@0000', ...words].join('\n') : words.join('\n');
  })();

  const tabs = [
    { id: 'pipeline', label: 'Two-Pass Pipeline', icon: 'gitBranch' },
    { id: 'interactive', label: 'Live Assembler', icon: 'terminal' },
    { id: 'cli', label: 'CLI & Syntax', icon: 'code' },
  ] as const;

  return (
    <section id="assembler" className="py-20 lg:py-32 bg-bg">
      <Container size="xl">
        <motion.div
          initial={{ opacity: 0, y: motionTokens.distance.md }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth }}
          className="mb-12"
        >
          <Heading level={2} className="mb-4">Two-Pass Rust Assembler (dustin16-as)</Heading>
          <Text size="lg" color="muted" className="max-w-3xl">
            Located in <Code>tools/dustin16-as/</Code>, the Rust assembler translates ISA v0.1 assembly
            into <Code>$readmemh</Code> images in two passes — resolving forward and backward branch labels
            with exact line-numbered diagnostics.
          </Text>
        </motion.div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabList className="flex flex-wrap gap-2 mb-8 bg-bg-elevated border border-border rounded-lg p-1.5">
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

          <TabPanel value="pipeline" className="space-y-8">
            <Card variant="elevated" padding="lg">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <Heading level={3} className="text-fg">How <Code className="text-accent">BNE loop</Code> Becomes <Code className="text-accent">0xE1FE</Code></Heading>
                  <Text color="muted" size="sm">Click any stage or watch the two-pass transformation animate.</Text>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setAutoPlay(!autoPlay)}>
                  <Icon name={autoPlay ? 'pause' : 'play'} size={15} />
                  {autoPlay ? 'Pause' : 'Auto-Animate'}
                </Button>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {PIPELINE_STAGES.map((stage, i) => {
                  const isActive = activeStage === i;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => {
                        setAutoPlay(false);
                        setActiveStage(i);
                      }}
                      className={`text-left p-4 rounded-xl border transition-all ${
                        isActive
                          ? 'bg-accent-bg border-accent shadow-md'
                          : 'bg-bg border-border hover:border-fg-subtle/50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Badge variant={isActive ? 'accent' : 'default'} size="xs">
                          Step {i + 1}
                        </Badge>
                        {i < PIPELINE_STAGES.length - 1 && (
                          <Icon name="arrowRight" size={14} className={isActive ? 'text-accent' : 'text-fg-subtle'} />
                        )}
                      </div>
                      <Heading level={4} className={`mb-1 ${isActive ? 'text-accent' : 'text-fg'}`}>
                        {stage.title}
                      </Heading>
                      <Text color="muted" size="xs" className="mb-3">{stage.detail}</Text>
                      <div className="p-2 rounded bg-bg-elevated border border-border font-mono text-xs text-fg">
                        {stage.highlight}
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>
          </TabPanel>

          <TabPanel value="interactive" className="space-y-6">
            <Card variant="elevated" padding="lg">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div>
                  <Heading level={3} className="text-fg">Interactive Browser Two-Pass Assembler</Heading>
                  <Text color="muted" size="sm">
                    Edit assembly on the left to inspect Pass 1 labels, Pass 2 encodings, and output formats.
                  </Text>
                </div>
                <div className="flex items-center gap-2">
                  {(['mem', 'hex', 'bin'] as const).map((fmt) => (
                    <Button
                      key={fmt}
                      variant={outputFormat === fmt ? 'primary' : 'ghost'}
                      size="sm"
                      onClick={() => setOutputFormat(fmt)}
                    >
                      -f {fmt}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs text-fg-muted mb-1">Assembly Source (.asm)</label>
                  <textarea
                    value={editorContent}
                    onChange={(e) => setEditorContent(e.target.value)}
                    className="w-full h-72 bg-bg border border-border p-4 rounded-lg font-mono text-sm text-fg focus:outline-none focus:border-accent resize-none"
                    spellCheck={false}
                  />
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs text-fg-muted mb-1">Pass 1 Symbol Table</label>
                    <div className="p-3 bg-bg border border-border rounded-lg font-mono text-xs flex flex-wrap gap-2">
                      {Object.keys(assembled.labels).length === 0 ? (
                        <span className="text-fg-subtle">No labels defined</span>
                      ) : (
                        Object.entries(assembled.labels).map(([lbl, addr]) => (
                          <Badge key={lbl} variant="accent" size="xs">
                            {lbl}: 0x{addr.toString(16).toUpperCase().padStart(4, '0')}
                          </Badge>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-fg-muted mb-1">
                      Pass 2 Output ({outputFormat})
                    </label>
                    <Pre className={`h-52 bg-bg border p-4 rounded-lg font-mono text-xs overflow-auto ${
                      assembled.errors.length > 0 ? 'border-red-500/50 text-red-300' : 'border-border text-fg'
                    }`}>
                      {formattedOutput}
                    </Pre>
                  </div>
                </div>
              </div>
            </Card>
          </TabPanel>

          <TabPanel value="cli" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <Card variant="elevated" padding="lg">
                <Heading level={3} className="mb-4 text-fg">Build & CLI Usage</Heading>
                <Pre className="font-mono text-xs bg-bg border border-border p-4 rounded-lg overflow-x-auto mb-4">
{`# Build from repository root
make assembler
make test-assembler    # 16 unit + 7 CLI integration tests

# Assemble a program to $readmemh mem format
./tools/dustin16-as/target/debug/dustin16-as \\
  programs/09_example_loop.asm -f mem -o build/loop.hex

# CLI flags
dustin16-as <INPUT> [-o FILE] [-f hex|mem|bin] [--origin ADDR] [--limit N]`}
                </Pre>
                <Text color="muted" size="xs">
                  Note: <Code>MOV rd, rs</Code> is the only pseudo-instruction; it assembles directly to <Code>OR rd, rs, rs</Code>.
                  <Code>CALL</Code> takes a register target (<Code>CALL R2</Code>), not a label.
                </Text>
              </Card>

              <Card variant="elevated" padding="lg">
                <Heading level={3} className="mb-4 text-fg">Line-Numbered Diagnostics</Heading>
                <Pre className="font-mono text-xs bg-bg border border-border p-4 rounded-lg overflow-x-auto">
{`error at line 2: 8-bit unsigned immediate out of range: 999 (allowed 0..=255)
error at line 7: undefined label \`loop_end\`
error at line 1: branch displacement 200 from PC 0x0000 is out of range (-128..=127 words)
error at line 4: invalid register \`r16\` (expected r0-r15, sp, lr, or ra)`}
                </Pre>
              </Card>
            </div>
          </TabPanel>
        </Tabs>
      </Container>
    </section>
  );
};
