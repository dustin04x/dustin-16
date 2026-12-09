import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Container } from '../ui/Container';
import { Heading, Text, Code, Mono } from '../ui/Typography';
import { Card, Separator } from '../ui/Card';
import { Button, Badge } from '../ui/Button';
import { Icon } from '../ui/Icons';
import { motionTokens } from '../../lib/motion-tokens';

const demoValues: number[][] = [
  [0, 5, 3, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 32, 4],
  [0, 10, 20, 30, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x7ff0, 2],
  [0, 0xffff, 0x8000, 0x7fff, 0xaaaa, 0x5555, 0, 0, 0, 0, 0, 0, 0, 0, 100, 200],
  Array.from({ length: 16 }, (_, index) => index * 256),
];

const registerName = (index: number) => index === 14 ? 'R14 · SP' : index === 15 ? 'R15 · LR' : `R${index}`;

export const Registers: React.FC = () => {
  const [values, setValues] = useState<number[]>([0, 5, 3, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 32, 4]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showBinary, setShowBinary] = useState(false);
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    if (!demoMode) return;
    let index = 0;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setValues(demoValues[index]);
        index = (index + 1) % demoValues.length;
      }
    }, 2000);
    return () => window.clearInterval(interval);
  }, [demoMode]);

  const updateRegister = (index: number) => {
    setSelectedIndex(index);
    setValues((previous) => previous.map((value, slot) => slot === index ? Math.floor(Math.random() * 0x10000) : value));
  };

  return (
    <section id="registers" className="bg-bg py-20 lg:py-32">
      <Container size="xl">
        <motion.div
          initial={{ opacity: 0, y: motionTokens.distance.md }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth }}
          className="mb-12"
        >
          <div className="section-kicker mb-4">16 slots · all writable</div>
          <Heading level={2} className="mb-4">Register File</Heading>
          <Text size="lg" color="muted" className="max-w-3xl">
            Explore the 16 × 16-bit array (<Code>rtl/registers/register_file_16bit.sv</Code>).
            R0 is writable; R14 (SP) and R15 (LR) are software conventions, not special hardware.
          </Text>
        </motion.div>

        <div className="grid items-start gap-6 lg:grid-cols-12">
          <Card variant="elevated" padding="lg" className="lg:col-span-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Badge variant={demoMode ? 'success' : 'default'}>{demoMode ? 'Demo running' : 'State inspector'}</Badge>
                <Badge variant="info">2 async reads / 1 sync write</Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant={demoMode ? 'primary' : 'secondary'} size="sm" onClick={() => setDemoMode((active) => !active)} aria-pressed={demoMode}>
                  <Icon name={demoMode ? 'pause' : 'play'} size={15} />
                  {demoMode ? 'Stop demo' : 'Run demo'}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setValues(Array(16).fill(0))}>
                  <Icon name="reset" size={15} />
                  Clear
                </Button>
              </div>
            </div>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-fg-muted">
                {selectedIndex === null ? 'Select a register to write a sample value.' : `Selected ${registerName(selectedIndex)} · ${values[selectedIndex]}`}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-fg-muted">
                  <input type="checkbox" checked={showBinary} onChange={(event) => setShowBinary(event.target.checked)} />
                  Show binary
                </label>
                <Button variant="ghost" size="sm" onClick={() => setValues(values.map(() => Math.floor(Math.random() * 0x10000)))}>
                  <Icon name="reset" size={14} />
                  Randomize all
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {values.map((value, index) => {
                const special = index === 14 || index === 15;
                const display = showBinary
                  ? value.toString(2).padStart(16, '0').replace(/(.{4})/g, '$1 ').trim()
                  : `0x${value.toString(16).toUpperCase().padStart(4, '0')}`;
                return (
                  <button
                    type="button"
                    key={index}
                    onClick={() => updateRegister(index)}
                    aria-pressed={selectedIndex === index}
                    aria-label={`${registerName(index)}, value ${value}; click to write a sample value`}
                    className={`group min-h-[88px] rounded-xl border p-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                      selectedIndex === index
                        ? 'border-accent bg-accent-bg shadow-sm'
                        : special
                        ? 'border-[#148f88]/55 bg-[#e5f1eb] hover:border-accent/70'
                        : 'border-border bg-bg hover:border-accent/50 hover:bg-bg-elevated'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className={`font-mono text-[11px] font-bold ${special ? 'text-success' : 'text-fg-muted'}`}>{registerName(index)}</span>
                      {selectedIndex === index && <Icon name="check" size={13} className="text-accent" />}
                    </span>
                    <Mono className={`mt-3 block truncate text-sm font-bold ${special ? 'text-success' : 'text-fg'}`}>{display}</Mono>
                    {showBinary && <span className="mt-1 block font-mono text-[9px] text-fg-subtle">decimal {value}</span>}
                  </button>
                );
              })}
            </div>
          </Card>

          <div className="space-y-5 lg:col-span-4">
            <Card variant="elevated" padding="lg">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-sm border border-success/30 bg-success/10 text-success">
                  <Icon name="share" size={20} />
                </span>
                <Heading level={3}>Ports at a glance</Heading>
              </div>
              <div className="space-y-3">
                <div className="rounded-xl border border-border bg-bg p-3">
                  <div className="font-mono text-xs font-bold text-success">READ A · ASYNCHRONOUS</div>
                  <Text color="muted" size="sm" className="mt-1">rs1 / base / CALL target. RET reads R15.</Text>
                </div>
                <div className="rounded-xl border border-border bg-bg p-3">
                  <div className="font-mono text-xs font-bold text-info">READ B · ASYNCHRONOUS</div>
                  <Text color="muted" size="sm" className="mt-1">rs2 / STORE data (the rd field).</Text>
                </div>
                <div className="rounded-xl border border-border bg-bg p-3">
                  <div className="font-mono text-xs font-bold text-accent">WRITE · RISING EDGE</div>
                  <Text color="muted" size="sm" className="mt-1">rd field, except CALL writes R15.</Text>
                </div>
              </div>
            </Card>
            <Card padding="md">
              <Heading level={4} className="mb-3">Write-data mux</Heading>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['00', 'ALU result'],
                  ['01', 'Immediate'],
                  ['10', 'Memory read'],
                  ['11', 'PC + 1'],
                ].map(([select, value]) => (
                  <div key={select} className="rounded-lg border border-border bg-bg p-2 text-xs">
                    <Code className="mr-2 text-accent">{select}</Code>
                    <span className="text-fg-muted">{value}</span>
                  </div>
                ))}
              </div>
              <Separator className="my-4" />
              <Text color="muted" size="xs">Synchronous reset clears all registers. Read-during-write returns the old value until the clock edge.</Text>
            </Card>
          </div>
        </div>
      </Container>
    </section>
  );
};
