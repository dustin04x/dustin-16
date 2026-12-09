import React, { useState } from 'react';
import { motion } from 'motion/react';
import { motionTokens } from '../../lib/motion-tokens';
import { Container } from '../ui/Container';
import { Heading, Text, Code, Pre } from '../ui/Typography';
import { Card } from '../ui/Card';
import { Badge, Tabs, TabList, Tab, TabPanel } from '../ui/Button';
import { Icon } from '../ui/Icons';
import { BRANCH_CONDITIONS, ISA_INSTRUCTIONS, ISACategory, ISAInstructionDef } from '../../lib/isa';

const CATEGORIES: Array<{ id: 'all' | ISACategory; label: string }> = [
  { id: 'all', label: 'All (24+MOV)' },
  { id: 'arithmetic', label: 'Arithmetic' },
  { id: 'logical', label: 'Logical' },
  { id: 'data', label: 'Data Movement' },
  { id: 'memory', label: 'Memory' },
  { id: 'branching', label: 'Branching' },
  { id: 'subroutines', label: 'Subroutines' },
  { id: 'control', label: 'Control' },
];

export const ISAReference: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'all' | ISACategory>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<ISAInstructionDef>(ISA_INSTRUCTIONS[0]);

  const filterList = (cat: 'all' | ISACategory) =>
    ISA_INSTRUCTIONS.filter((inst) => {
      if (cat !== 'all' && inst.category !== cat) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        inst.mnemonic.toLowerCase().includes(q) ||
        inst.syntax.toLowerCase().includes(q) ||
        inst.description.toLowerCase().includes(q) ||
        inst.opcode.toLowerCase().includes(q)
      );
    });

  return (
    <section id="isa" className="py-20 lg:py-32 bg-bg">
      <Container size="xl">
        <motion.div
          initial={{ opacity: 0, y: motionTokens.distance.md }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth }}
          className="mb-10"
        >
          <Heading level={2} className="mb-4">Instruction Set Explorer (ISA v0.1)</Heading>
          <Text size="lg" color="muted" className="max-w-3xl">
            Authoritative 16-bit fixed-width instruction set from <Code>docs/ISA.md</Code>.
            24 native instructions across 7 categories, plus <Code>MOV</Code> as an ISA-defined alias for <Code>OR rd, rs, rs</Code>.
          </Text>
        </motion.div>

        {/* Search + Inspector */}
        <div className="grid lg:grid-cols-12 gap-6 mb-10 items-start">
          <div className="lg:col-span-5">
            <div className="relative mb-4">
              <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" size={18} />
              <input
                type="text"
                placeholder="Filter by mnemonic, opcode, or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-bg-elevated border border-border pl-10 pr-4 py-2.5 rounded-lg text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
              />
            </div>
            <Text color="subtle" size="xs">
              Click any instruction row below to inspect its 16-bit encoding, bit fields, and example machine code.
            </Text>
          </div>

          <div className="lg:col-span-7">
            <Card variant="elevated" padding="md">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-3">
                  <Code className="text-accent text-base font-bold">{selected.syntax}</Code>
                  <Badge variant="info" size="xs">Format {selected.format}</Badge>
                </div>
                <Badge variant="accent" size="xs">Opcode: {selected.opcode}</Badge>
              </div>
              <Text color="muted" size="sm" className="mb-3">{selected.description}</Text>
              <div className="grid sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-bg border border-border rounded p-2.5">
                  <Text color="subtle" size="xs" className="mb-1">Bit Layout (15..0)</Text>
                  <Code className="text-fg">{selected.encoding}</Code>
                </div>
                <div className="bg-bg border border-border rounded p-2.5">
                  <Text color="subtle" size="xs" className="mb-1">Semantics & Flags</Text>
                  <Code className="text-fg">{selected.behavior}</Code>
                  <div className="text-fg-subtle mt-1">Flags: {selected.flags}</div>
                </div>
                <div className="bg-bg border border-border rounded p-2.5">
                  <Text color="subtle" size="xs" className="mb-1">Example Encoding</Text>
                  <Code className="text-accent">{selected.exampleAsm} → {selected.exampleHex}</Code>
                  <div className="text-fg-subtle mt-1">{selected.exampleNote}</div>
                </div>
              </div>
            </Card>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'all' | ISACategory)} className="w-full">
          <TabList className="flex flex-wrap gap-1.5 bg-bg-elevated border border-border rounded-lg p-1.5 mb-6">
            {CATEGORIES.map((cat) => (
              <Tab
                key={cat.id}
                value={cat.id}
                className="flex items-center gap-2 px-3 py-1.5 text-xs sm:text-sm font-medium transition-all"
              >
                {cat.label}
              </Tab>
            ))}
          </TabList>

          {CATEGORIES.map((cat) => (
            <TabPanel key={cat.id} value={cat.id}>
              <InstructionTable
                instructions={filterList(cat.id)}
                selectedMnemonic={selected.mnemonic}
                onSelect={setSelected}
              />
            </TabPanel>
          ))}
        </Tabs>

        {/* 9 Branch Condition Codes */}
        <div className="mt-16">
          <Heading level={3} className="mb-6 text-fg">Branch Condition Codes (Opcode 1110)</Heading>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {BRANCH_CONDITIONS.map((cond) => (
              <Card key={cond.code} variant="default" padding="md" className="text-center hover:border-accent/50 transition-colors">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Badge variant="accent" size="sm">{cond.mnemonic}</Badge>
                  <Code className="text-xs">{cond.code}</Code>
                </div>
                <Text weight="medium" size="xs" className="mb-1">{cond.name}</Text>
                <Text color="muted" size="xs" className="font-mono">{cond.condition}</Text>
              </Card>
            ))}
          </div>
        </div>

        {/* 6 Actual Instruction Formats */}
        <div className="mt-16">
          <Heading level={3} className="mb-6 text-fg">16-Bit Instruction Formats</Heading>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card variant="default" padding="md">
              <Heading level={4} className="mb-3 text-fg">Format R — Register ALU</Heading>
              <Pre className="font-mono text-xs overflow-x-auto bg-bg border border-border p-3 rounded-lg">
{`15:12   11:8    7:4     3:0
┌──────┬──────┬──────┬──────┐
│ opc  │  rd  │ rs1  │ rs2  │
└──────┴──────┴──────┴──────┘
ADD, SUB, AND, OR, XOR, NOT`}
              </Pre>
            </Card>
            <Card variant="default" padding="md">
              <Heading level={4} className="mb-3 text-fg">Format I — Immediate ALU</Heading>
              <Pre className="font-mono text-xs overflow-x-auto bg-bg border border-border p-3 rounded-lg">
{`15:12   11:8    7:4     3:0
┌──────┬──────┬──────┬──────┐
│ 1000 │  rd  │ rs1  │ imm4 │
└──────┴──────┴──────┴──────┘
ADDI (signed −8..+7)`}
              </Pre>
            </Card>
            <Card variant="default" padding="md">
              <Heading level={4} className="mb-3 text-fg">Format I' — Load Immediate</Heading>
              <Pre className="font-mono text-xs overflow-x-auto bg-bg border border-border p-3 rounded-lg">
{`15:12   11:8    7:0
┌──────┬──────┬─────────────┐
│ 1001 │  rd  │    imm8     │
└──────┴──────┴─────────────┘
MOVI (unsigned 0..255)`}
              </Pre>
            </Card>
            <Card variant="default" padding="md">
              <Heading level={4} className="mb-3 text-fg">Format M — Memory</Heading>
              <Pre className="font-mono text-xs overflow-x-auto bg-bg border border-border p-3 rounded-lg">
{`15:12   11:8    7:4     3:0
┌──────┬──────┬──────┬──────┐
│ opc  │rd/rs │ base │ off4 │
└──────┴──────┴──────┴──────┘
LOAD (1100), STORE (1101)`}
              </Pre>
            </Card>
            <Card variant="default" padding="md">
              <Heading level={4} className="mb-3 text-fg">Format B — Branch</Heading>
              <Pre className="font-mono text-xs overflow-x-auto bg-bg border border-border p-3 rounded-lg">
{`15:12   11:8    7:0
┌──────┬──────┬─────────────┐
│ 1110 │ cond │   offset8   │
└──────┴──────┴─────────────┘
PC + sext(offset8) (−128..+127)`}
              </Pre>
            </Card>
            <Card variant="default" padding="md">
              <Heading level={4} className="mb-3 text-fg">Format S — Special / Control</Heading>
              <Pre className="font-mono text-xs overflow-x-auto bg-bg border border-border p-3 rounded-lg">
{`15:12   11:8    7:4     3:0
┌──────┬──────┬──────┬──────┐
│ 1111 │subop │  rs  │ 0000 │
└──────┴──────┴──────┴──────┘
RET (0010), JMP_R (0011), CALL (0100)`}
              </Pre>
            </Card>
          </div>
        </div>
      </Container>
    </section>
  );
};

const InstructionTable: React.FC<{
  instructions: ISAInstructionDef[];
  selectedMnemonic: string;
  onSelect: (inst: ISAInstructionDef) => void;
}> = ({ instructions, selectedMnemonic, onSelect }) => (
  <div
    className="min-w-0 max-w-full overflow-x-auto border border-border rounded-xl bg-bg-elevated/40"
    role="region"
    aria-label="Instruction reference table"
    tabIndex={0}
  >
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-border text-left text-fg-muted uppercase tracking-wider text-xs">
          <th className="py-3 px-4">Syntax</th>
          <th className="py-3 px-4">Opcode</th>
          <th className="py-3 px-4">Format</th>
          <th className="py-3 px-4">16-bit Encoding</th>
          <th className="py-3 px-4">Behavior</th>
          <th className="py-3 px-4">Flags</th>
        </tr>
      </thead>
      <tbody>
        {instructions.map((inst) => (
          <tr
            key={inst.mnemonic}
            onClick={() => onSelect(inst)}
            className={`border-b border-border/50 cursor-pointer transition-colors ${
              selectedMnemonic === inst.mnemonic ? 'bg-accent-bg' : 'hover:bg-bg-elevated/60'
            }`}
          >
            <td className="py-3 px-4">
              <Code className="text-fg font-mono">{inst.syntax}</Code>
            </td>
            <td className="py-3 px-4">
              <Code className="text-accent font-mono text-xs">{inst.opcode}</Code>
            </td>
            <td className="py-3 px-4">
              <Badge variant="default" size="xs">{inst.format}</Badge>
            </td>
            <td className="py-3 px-4">
              <Code className="text-fg-subtle font-mono text-xs">{inst.encoding}</Code>
            </td>
            <td className="py-3 px-4 text-fg-muted text-xs">{inst.behavior}</td>
            <td className="py-3 px-4 text-xs text-fg-subtle">{inst.flags}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
