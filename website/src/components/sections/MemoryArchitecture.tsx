import React, { useState } from 'react';
import { motion } from 'motion/react';
import { motionTokens } from '../../lib/motion-tokens';
import { Container } from '../ui/Container';
import { Heading, Text, Code, Pre, Mono } from '../ui/Typography';
import { Card } from '../ui/Card';
import { Badge, Tabs, TabList, Tab, TabPanel } from '../ui/Button';
import { Icon } from '../ui/Icons';

export const MemoryArchitecture: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');

  const tabs = [
    { id: 'overview', label: 'Separate Spaces', icon: 'memory' },
    { id: 'addressing', label: 'Word Addressing', icon: 'map' },
    { id: 'images', label: '$readmemh Format', icon: 'fileText' },
    { id: 'stack', label: 'Stack & CALL/RET', icon: 'layers' },
  ] as const;

  return (
    <section id="memory" className="py-20 lg:py-32 bg-bg-elevated">
      <Container size="xl">
        <motion.div
          initial={{ opacity: 0, y: motionTokens.distance.md }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth }}
          className="mb-12"
        >
          <Heading level={2} className="mb-4">Memory Architecture</Heading>
          <Text size="lg" color="muted" className="max-w-3xl">
            DUSTIN-16 uses separate instruction and data memories (<Code>rtl/memory/instruction_memory.sv</Code> and{' '}
            <Code>rtl/memory/data_memory.sv</Code>), each 65,536 × 16-bit words (128 KiB).
            Every address is a 16-bit word index — there is no byte addressing in ISA v0.1.
          </Text>
        </motion.div>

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

          <TabPanel value="overview" className="space-y-8">
            <div className="grid lg:grid-cols-2 gap-8">
              <Card variant="elevated" padding="lg">
                <Heading level={3} className="mb-4 text-fg">Memory Specifications</Heading>
                <div className="grid grid-cols-2 gap-4 p-4 bg-bg border border-border rounded-lg mb-5">
                  <div>
                    <Text color="muted" size="xs" className="mb-1">Address Width</Text>
                    <Mono className="text-2xl font-bold text-fg">16-bit</Mono>
                  </div>
                  <div>
                    <Text color="muted" size="xs" className="mb-1">Word Width</Text>
                    <Mono className="text-2xl font-bold text-fg">16-bit</Mono>
                  </div>
                  <div>
                    <Text color="muted" size="xs" className="mb-1">Words per Memory</Text>
                    <Mono className="text-2xl font-bold text-accent">65,536</Mono>
                  </div>
                  <div>
                    <Text color="muted" size="xs" className="mb-1">Capacity Each</Text>
                    <Mono className="text-2xl font-bold text-fg">128 KiB</Mono>
                  </div>
                </div>

                <ul className="space-y-2 text-sm text-fg-muted">
                  <li>• <strong className="text-fg">Separate physical arrays:</strong> Instruction memory and Data memory are independent modules exposed as top-level CPU ports.</li>
                  <li>• <strong className="text-fg">Word-addressed:</strong> Consecutive instructions sit at PC = 0, 1, 2 (not 0, 2, 4).</li>
                  <li>• <strong className="text-fg">No byte addressing:</strong> All accesses are naturally 16-bit word-aligned.</li>
                  <li>• <strong className="text-fg">No MMIO peripherals in v0.1:</strong> Full 64K word space is plain RAM/ROM.</li>
                </ul>
              </Card>

              <Card variant="elevated" padding="lg">
                <Heading level={3} className="mb-4 text-fg">Read & Write Timing</Heading>
                <div className="grid sm:grid-cols-2 gap-4 mb-5">
                  <div className="p-4 bg-bg border border-border rounded-lg">
                    <Badge variant="info" size="xs" className="mb-2">Instruction Memory</Badge>
                    <ul className="space-y-1.5 text-xs text-fg-muted">
                      <li>• Read latency: <strong className="text-fg">0 cycles</strong> (combinational)</li>
                      <li>• Write port: <strong className="text-fg">none</strong> (read-only image)</li>
                      <li>• Init: zero-filled + optional <Code>$readmemh</Code></li>
                    </ul>
                  </div>
                  <div className="p-4 bg-bg border border-border rounded-lg">
                    <Badge variant="accent" size="xs" className="mb-2">Data Memory</Badge>
                    <ul className="space-y-1.5 text-xs text-fg-muted">
                      <li>• Read latency: <strong className="text-fg">0 cycles</strong> when <Code>read_enable=1</Code>, else 0x0000</li>
                      <li>• Write latency: <strong className="text-fg">1 cycle</strong>, committed on rising edge</li>
                      <li>• Reset effect: <strong className="text-fg">none</strong> (contents preserved)</li>
                    </ul>
                  </div>
                </div>

                <Pre className="font-mono text-xs bg-bg border border-border p-4 rounded-lg overflow-x-auto">
{`// SYNTHESIS macro excludes simulation $readmemh tasks
// so Yosys / vendor tools infer plain BRAM / ROM.
// CPU core (dustin16_cpu.sv) exposes memory ports externally.`}
                </Pre>
              </Card>
            </div>
          </TabPanel>

          <TabPanel value="addressing" className="space-y-8">
            <div className="grid lg:grid-cols-2 gap-8">
              <Card variant="elevated" padding="lg">
                <Heading level={3} className="mb-4 text-fg">Effective Address (LOAD / STORE)</Heading>
                <Pre className="font-mono text-sm bg-bg border border-border p-4 rounded-lg overflow-x-auto mb-4">
{`EA = (base_register + sign_extend(offset4)) mod 65536`}
                </Pre>
                <Text color="muted" size="sm" className="mb-4">
                  <Code>offset4</Code> is a 4-bit signed word offset in range <Code>−8..+7</Code>.
                  The addition uses the CPU’s shared 16-bit ALU adder, so addresses wrap modulo 65,536.
                </Text>
                <div className="p-4 bg-bg border border-border rounded-lg text-xs text-fg-muted space-y-1.5">
                  <div>• <Code>LOAD rd, base, offset4</Code> → <Code>rd ← DMem[EA]</Code></div>
                  <div>• <Code>STORE rs, base, offset4</Code> → <Code>DMem[EA] ← rs</Code></div>
                  <div>• Neither instruction modifies Z, N, C, V flags.</div>
                  <div>• To access an arbitrary address, load a base register first (via <Code>MOVI</Code> + arithmetic) and use offset <Code>0</Code>.</div>
                </div>
              </Card>

              <Card variant="elevated" padding="lg">
                <Heading level={3} className="mb-4 text-fg">Worked Example (programs/08_example_memory.asm)</Heading>
                <Pre className="font-mono text-sm bg-bg border border-border p-4 rounded-lg overflow-x-auto mb-4">
{`MOVI  R2, 32         ; base word address = 32 (0x0020)
MOVI  R1, 190        ; value = 190 (0x00BE)
STORE R1, R2, 0      ; DMem[32] <- 190 at rising edge
MOVI  R1, 0          ; clear R1
LOAD  R3, R2, 0      ; R3 <- DMem[32] = 190
HALT`}
                </Pre>
                <Text color="muted" size="xs">
                  Address <Code>32</Code> refers to the 32nd 16-bit word in data memory, not byte 32.
                  A <Code>STORE</Code> followed immediately by a <Code>LOAD</Code> of the same address observes the newly written value.
                </Text>
              </Card>
            </div>
          </TabPanel>

          <TabPanel value="images" className="space-y-8">
            <Card variant="elevated" padding="lg">
              <Heading level={3} className="mb-4 text-fg">$readmemh Image Format</Heading>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Text color="muted" size="sm" className="mb-3">
                    Both memories accept standard Verilog <Code>$readmemh</Code> files with optional <Code>@origin</Code> headers:
                  </Text>
                  <Pre className="font-mono text-sm bg-bg border border-border p-4 rounded-lg overflow-x-auto">
{`@0000
910A
9214
1000
@0100
BEEF`}
                  </Pre>
                </div>
                <div>
                  <Text color="muted" size="sm" className="mb-3">
                    Emitted directly by <Code>dustin16-as</Code>:
                  </Text>
                  <Pre className="font-mono text-sm bg-bg border border-border p-4 rounded-lg overflow-x-auto">
{`dustin16-as program.asm -f mem -o program.hex
dustin16-as program.asm -f hex -o program.hex
dustin16-as program.asm -f bin -o program.bin`}
                  </Pre>
                </div>
              </div>
            </Card>
          </TabPanel>

          <TabPanel value="stack" className="space-y-8">
            <div className="grid md:grid-cols-2 gap-6">
              <Card variant="elevated" padding="lg">
                <Heading level={3} className="mb-4 text-fg">Subroutines: CALL & RET (R15 = LR)</Heading>
                <Text color="muted" size="sm" className="mb-4">
                  In ISA v0.1, <Code>CALL rs</Code> writes <Code>PC + 1</Code> into <Code>R15</Code> and jumps to <Code>rs</Code>.
                  <Code>RET</Code> sets <Code>PC ← R15</Code>. Leaf routines need no stack at all.
                </Text>
                <Pre className="font-mono text-sm bg-bg border border-border p-4 rounded-lg overflow-x-auto">
{`; programs/11_example_call.asm
MOVI R2, 4           ; subroutine word address
CALL R2              ; R15 <- 2, PC <- 4
HALT                 ; word 2 (return target)
NOP                  ; word 3
MOVI R3, 42          ; word 4 (subroutine)
RET                  ; PC <- R15 (word 2)`}
                </Pre>
              </Card>

              <Card variant="elevated" padding="lg">
                <Heading level={3} className="mb-4 text-fg">Software Stack Convention (R14 = SP)</Heading>
                <Text color="muted" size="sm" className="mb-4">
                  Nested calls save <Code>R15</Code> onto a software stack using <Code>R14</Code> (1 word = 1 address unit):
                </Text>
                <Pre className="font-mono text-sm bg-bg border border-border p-4 rounded-lg overflow-x-auto">
{`; Push R15 onto word-addressed stack
ADDI  R14, R14, -1
STORE R15, R14, 0

; ... nested CALL ...

; Pop R15 and return
LOAD  R15, R14, 0
ADDI  R14, R14, 1
RET`}
                </Pre>
              </Card>
            </div>
          </TabPanel>
        </Tabs>
      </Container>
    </section>
  );
};
