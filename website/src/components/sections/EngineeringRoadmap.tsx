import React from 'react';
import { motion } from 'motion/react';
import { motionTokens } from '../../lib/motion-tokens';
import { Container } from '../ui/Container';
import { Heading, Text, Code } from '../ui/Typography';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Icons';

const rtlModules = [
  { dir: 'rtl/core/', files: 'dustin16_cpu.sv, status_register.sv', role: 'Single-cycle CPU top level and Z/N/C/V status register' },
  { dir: 'rtl/alu/', files: 'full_adder.sv, adder_4bit.sv, adder_16bit.sv, alu_16bit.sv', role: 'Hierarchical ripple/carry adder and 16-bit ALU' },
  { dir: 'rtl/registers/', files: 'register_file_16bit.sv', role: '16 × 16-bit register file (2 async read, 1 sync write)' },
  { dir: 'rtl/control/', files: 'instruction_decoder.sv, immediate_generator.sv, branch_unit.sv, control_unit.sv, pc_incrementer.sv, program_counter.sv, next_pc.sv, fetch_unit.sv', role: 'Combinational decode, immediates, branch logic, PC & fetch' },
  { dir: 'rtl/memory/', files: 'instruction_memory.sv, data_memory.sv', role: '65,536 × 16-bit word-addressed memories ($readmemh init)' },
];

const roadmapItems = [
  { title: 'Exceptions & Interrupts', status: 'Planned', desc: 'Trap vector, saved PC/status, and timer interrupt support.' },
  { title: 'Extended Arithmetic', status: 'Planned', desc: 'Shift instructions and a wider immediate path.' },
  { title: 'Five-Stage Pipeline', status: 'Planned', desc: 'IF/ID/EX/MEM/WB stages with forwarding and hazard detection (not yet implemented).' },
  { title: 'Formal Equivalence', status: 'Planned', desc: 'Formal proofs between the Python reference model and SystemVerilog RTL.' },
];

export const EngineeringRoadmap: React.FC = () => {
  return (
    <section id="roadmap" className="py-20 lg:py-28 bg-bg">
      <Container size="xl">
        <motion.div
          initial={{ opacity: 0, y: motionTokens.distance.md }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth }}
          className="mb-12"
        >
          <Heading level={2} className="mb-4">Engineering & Roadmap</Heading>
          <Text size="lg" color="muted" className="max-w-3xl">
            Implemented SystemVerilog RTL at <Code>v1.0.0</Code> versus future architectural milestones.
            The current processor is strictly single-cycle and non-pipelined.
          </Text>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8">
          <Card variant="elevated" padding="lg">
            <div className="flex items-center justify-between mb-5">
              <Heading level={3} className="text-fg">Implemented RTL Source (v1.0.0)</Heading>
              <Badge variant="success" size="sm">Shipped & Verified</Badge>
            </div>
            <div className="space-y-3">
              {rtlModules.map((m) => (
                <div key={m.dir} className="p-3.5 rounded-lg bg-bg border border-border">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <Code className="text-accent text-xs">{m.dir}</Code>
                    <span className="font-mono text-xs text-fg-subtle">{m.files}</span>
                  </div>
                  <Text color="muted" size="xs">{m.role}</Text>
                </div>
              ))}
            </div>
          </Card>

          <Card variant="elevated" padding="lg">
            <div className="flex items-center justify-between mb-5">
              <Heading level={3} className="text-fg">Future Roadmap</Heading>
              <Badge variant="warning" size="sm">Planned (Not Implemented)</Badge>
            </div>
            <div className="space-y-3">
              {roadmapItems.map((item) => (
                <div key={item.title} className="p-3.5 rounded-lg bg-bg border border-border/80">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Heading level={4} className="text-fg text-base">{item.title}</Heading>
                    <Badge variant="default" size="xs">{item.status}</Badge>
                  </div>
                  <Text color="muted" size="xs">{item.desc}</Text>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </Container>
    </section>
  );
};
