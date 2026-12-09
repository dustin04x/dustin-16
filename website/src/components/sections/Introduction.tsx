import React from 'react';
import { motion } from 'framer-motion';
import { Container } from '../ui/Container';
import { Heading, Text, Mono } from '../ui/Typography';
import { Card } from '../ui/Card';
import { Badge, Icon } from '../ui/Icons';

const features = [
  {
    icon: 'cpu',
    title: 'Single-Cycle Datapath',
    description: 'Every instruction fetches, decodes, executes, and writes back in one clock cycle. No pipeline registers, no hazards, no stalls.',
    details: ['1 instruction per clock', 'No stalls or forwarding', 'Deterministic timing'],
  },
  {
    icon: 'code',
    title: 'Complete ISA v0.1',
    description: '24 instructions across arithmetic, logical, data movement, memory, branching, subroutines, and control (+ MOV alias).',
    details: ['6 instruction formats', '9 branch conditions', 'CALL/RET via R15 (LR)'],
  },
  {
    icon: 'register',
    title: '16 General-Purpose Registers',
    description: 'All 16 registers are writable. R14 is SP and R15 is LR by software convention — no special hardware.',
    details: ['R0 writable (not hardwired zero)', 'Dual async read ports', 'Single sync write port'],
  },
  {
    icon: 'alu',
    title: 'Shared-Adder ALU',
    description: 'One 16-bit adder shared by ADD and SUB (A + ~B + 1). Independent logical units bypass the adder.',
    details: ['Single 16-bit adder', 'Z, N, C, V flags', 'Logical ops set C=0, V=0'],
  },
  {
    icon: 'memory',
    title: 'Separate Word Memories',
    description: 'Independent instruction and data memories, each 65,536 × 16-bit words (128 KiB). Word-addressed, initialized via $readmemh.',
    details: ['Combinational I-Mem read', 'Sync D-Mem write', 'EA = base + sext(offset4)'],
  },
  {
    icon: 'check',
    title: 'Verified End-to-End',
    description: 'Independent Python reference model compares PC, flags, all 16 registers, and memory writes after every instruction.',
    details: ['18 directed programs', '50 seeded random programs', 'make test-all, lint & synth'],
  },
];

export const Introduction: React.FC = () => {
  return (
    <section id="introduction" className="py-20 lg:py-32 bg-bg">
      <Container size="lg">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
        >
          <div className="text-center max-w-3xl mx-auto mb-16">
            <Heading level={2} className="mb-6">What is DUSTIN-16?</Heading>
            <Text size="lg" color="muted" className="leading-relaxed">
              DUSTIN-16 is a complete 16-bit RISC processor designed and implemented from first principles.
              It includes synthesizable SystemVerilog RTL, a formally specified ISA, a two-pass Rust assembler,
              an independent Python reference model, and an automated verification suite — all in agreement.
            </Text>
          </div>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.06 }}
            >
              <Card variant="interactive" padding="lg" className="h-full">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-11 h-11 rounded-lg bg-accent-bg border border-accent/30 flex items-center justify-center">
                    <Icon name={feature.icon} size={22} className="text-accent" />
                  </div>
                  <div className="flex-1">
                    <Heading level={4} className="mb-2">{feature.title}</Heading>
                    <Text color="muted" size="sm" className="mb-3">{feature.description}</Text>
                    <ul className="space-y-1">
                      {feature.details.map((detail, j) => (
                        <li key={j} className="flex items-center gap-2 text-xs text-fg-subtle">
                          <Icon name="check" size={12} className="text-accent/70 flex-shrink-0" />
                          {detail}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-16"
        >
          <Card variant="elevated" padding="lg">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="flex-1">
                <Heading level={3} className="mb-2">Implementation Status (v1.0.0)</Heading>
                <Text color="muted" size="sm" className="mb-4">
                  Implemented and verified end-to-end as a single-cycle processor. All modules pass
                  Icarus Verilog simulation, lint, and Yosys synthesis checks. Pipelining is a planned future milestone.
                </Text>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  {[
                    { label: 'RTL Modules', value: '17' },
                    { label: 'Directed Programs', value: '18' },
                    { label: 'Random Programs', value: '50/50' },
                    { label: 'ISA Checks', value: '96/96' },
                  ].map((stat) => (
                    <div key={stat.label} className="flex flex-col items-center p-3 bg-bg rounded-lg border border-border">
                      <Mono className="text-2xl font-bold text-accent">{stat.value}</Mono>
                      <Text color="muted" size="xs">{stat.label}</Text>
                      <Badge variant="success" size="xs" className="mt-1">Pass</Badge>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 md:max-w-xs">
                <Badge variant="accent">Single-Cycle</Badge>
                <Badge variant="success">16-bit</Badge>
                <Badge variant="info">24 Instructions</Badge>
                <Badge variant="default">16 Registers</Badge>
                <Badge variant="warning">64K Words/Mem</Badge>
                <Badge variant="accent">v1.0.0</Badge>
              </div>
            </div>
          </Card>
        </motion.div>
      </Container>
    </section>
  );
};
