import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Container } from '../ui/Container';
import { Heading, Text, Code, Mono } from '../ui/Typography';
import { Card, Separator } from '../ui/Card';
import { Button, Badge } from '../ui/Button';
import { motionTokens } from '../../lib/motion-tokens';

type Operation = 'ADD' | 'SUB' | 'AND' | 'OR' | 'XOR' | 'NOT';

const operations: Array<{ id: Operation; name: string; aluOp: number; desc: string; usesAdder: boolean }> = [
  { id: 'ADD', name: 'ADD', aluOp: 0, desc: 'A + B', usesAdder: true },
  { id: 'SUB', name: 'SUB', aluOp: 1, desc: 'A - B (A + ~B + 1)', usesAdder: true },
  { id: 'AND', name: 'AND', aluOp: 2, desc: 'A & B', usesAdder: false },
  { id: 'OR', name: 'OR', aluOp: 3, desc: 'A | B', usesAdder: false },
  { id: 'XOR', name: 'XOR', aluOp: 4, desc: 'A ^ B', usesAdder: false },
  { id: 'NOT', name: 'NOT', aluOp: 5, desc: '~A', usesAdder: false },
];

const examples: Array<{ name: string; a: number; b: number; op: Operation }> = [
  { name: '5 + 3', a: 5, b: 3, op: 'ADD' },
  { name: '9 - 4', a: 9, b: 4, op: 'SUB' },
  { name: '5 & 3', a: 5, b: 3, op: 'AND' },
  { name: '5 | 3', a: 5, b: 3, op: 'OR' },
  { name: '5 ^ 3', a: 5, b: 3, op: 'XOR' },
  { name: '~5', a: 5, b: 0, op: 'NOT' },
  { name: 'Signed overflow', a: 0x7fff, b: 1, op: 'ADD' },
  { name: 'No-borrow carry', a: 3, b: 5, op: 'SUB' },
];

function aluExecute(op: Operation, a: number, b: number) {
  const A = a & 0xffff;
  const B = b & 0xffff;
  let result = 0;
  let C = 0;
  let V = 0;

  switch (op) {
    case 'ADD': {
      const sum = A + B;
      result = sum & 0xffff;
      C = sum > 0xffff ? 1 : 0;
      V = ((~(A ^ B) & 0x8000) !== 0 && ((result ^ A) & 0x8000) !== 0) ? 1 : 0;
      break;
    }
    case 'SUB': {
      const sum = A + ((~B) & 0xffff) + 1;
      result = sum & 0xffff;
      C = sum > 0xffff ? 1 : 0;
      V = (((A ^ B) & 0x8000) !== 0 && ((result ^ A) & 0x8000) !== 0) ? 1 : 0;
      break;
    }
    case 'AND':
      result = A & B;
      break;
    case 'OR':
      result = A | B;
      break;
    case 'XOR':
      result = A ^ B;
      break;
    case 'NOT':
      result = (~A) & 0xffff;
      break;
  }

  return {
    result,
    Z: result === 0 ? 1 : 0,
    N: (result >> 15) & 1,
    C,
    V,
  };
}

const hex16 = (value: number) => `0x${value.toString(16).toUpperCase().padStart(4, '0')}`;

export const ALU: React.FC = () => {
  const [operandA, setOperandA] = useState(5);
  const [operandB, setOperandB] = useState(3);
  const [operation, setOperation] = useState<Operation>('ADD');
  const computed = aluExecute(operation, operandA, operandB);
  const opInfo = operations.find((item) => item.id === operation) ?? operations[0];
  const signedResult = computed.result >= 0x8000 ? computed.result - 0x10000 : computed.result;

  const setOperand = (setter: React.Dispatch<React.SetStateAction<number>>, value: string) => {
    const parsed = Number.parseInt(value, 10);
    setter(Number.isNaN(parsed) ? 0 : Math.min(0xffff, Math.max(0, parsed)));
  };

  return (
    <section id="alu" className="bg-bg-elevated py-20 lg:py-32">
      <Container size="xl">
        <motion.div
          initial={{ opacity: 0, y: motionTokens.distance.md }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth }}
          className="mb-12"
        >
          <div className="section-kicker mb-4">The workhorse</div>
          <Heading level={2} className="mb-4">ALU Playground</Heading>
          <Text size="lg" color="muted" className="max-w-3xl">
            Try the 16-bit ALU (<Code>rtl/alu/alu_16bit.sv</Code>). ADD and SUB share one adder;
            logical operations bypass it and set C=0, V=0.
          </Text>
        </motion.div>

        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-xl border border-border bg-[#f2ead8] p-4 shadow-lift sm:p-6 lg:col-span-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <Badge variant={opInfo.usesAdder ? 'warning' : 'success'}>
                {opInfo.usesAdder ? 'Shared 16-bit adder' : 'Independent logic unit'}
              </Badge>
              <span className="rounded-lg border border-border bg-bg-card px-3 py-1 font-mono text-xs text-fg-muted">
                alu_op = {opInfo.aluOp.toString(2).padStart(3, '0')}
              </span>
            </div>
            <svg viewBox="0 0 760 370" role="img" aria-label={`${operation} dataflow showing operands, ALU result, and flags`} className="pixel-diagram h-auto w-full">
              <defs>
                <marker id="alu-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth">
                  <path d="M0,0 L0,6 L7,3 z" fill="#7c8294" />
                </marker>
              </defs>
              <path d="M 214 126 H 270 V 166 H 326" stroke="#148f88" strokeWidth="4" fill="none" markerEnd="url(#alu-arrow)" />
              <path d="M 214 246 H 270 V 204 H 326" stroke="#456f9d" strokeWidth="4" fill="none" markerEnd="url(#alu-arrow)" />
              <path d="M 468 185 H 540" stroke="#a96622" strokeWidth="4" fill="none" markerEnd="url(#alu-arrow)" />

              <rect x="44" y="91" width="170" height="70" rx="8" fill="#fffdf7" stroke="#148f88" strokeWidth="2" />
              <text x="64" y="117" fill="#126f6d" fontFamily="JetBrains Mono" fontSize="11">OPERAND A</text>
              <text x="64" y="143" fill="#252b49" fontFamily="JetBrains Mono" fontSize="20" fontWeight="700">{hex16(operandA)}</text>
              <rect x="44" y="211" width="170" height="70" rx="8" fill="#fffdf7" stroke="#456f9d" strokeWidth="2" />
              <text x="64" y="237" fill="#456f9d" fontFamily="JetBrains Mono" fontSize="11">OPERAND B</text>
              <text x="64" y="263" fill="#252b49" fontFamily="JetBrains Mono" fontSize="20" fontWeight="700">{hex16(operandB)}</text>

              <rect x="326" y="116" width="142" height="138" rx="8" fill="#fff4d8" stroke="#a96622" strokeWidth="3" />
              <text x="397" y="151" textAnchor="middle" fill="#85591e" fontFamily="JetBrains Mono" fontSize="11" letterSpacing="2">16-BIT</text>
              <text x="397" y="181" textAnchor="middle" fill="#252b49" fontFamily="JetBrains Mono" fontSize="20" fontWeight="700">ALU</text>
              <text x="397" y="213" textAnchor="middle" fill="#5d647d" fontFamily="JetBrains Mono" fontSize="12">{operation}</text>
              <text x="397" y="235" textAnchor="middle" fill="#697087" fontFamily="JetBrains Mono" fontSize="10">
                {opInfo.usesAdder ? 'SHARED ADDER' : 'LOGIC BYPASS'}
              </text>

              <rect x="540" y="128" width="174" height="114" rx="8" fill="#fffdf7" stroke="#bf5b4b" strokeWidth="2" />
              <text x="562" y="157" fill="#a44741" fontFamily="JetBrains Mono" fontSize="11">RESULT</text>
              <text x="562" y="190" fill="#252b49" fontFamily="JetBrains Mono" fontSize="22" fontWeight="700">{hex16(computed.result)}</text>
              <text x="562" y="216" fill="#5d647d" fontFamily="JetBrains Mono" fontSize="12">{computed.result} <tspan fill="#777e93">/ signed {signedResult}</tspan></text>

              <text x="380" y="322" textAnchor="middle" fill="#5d647d" fontFamily="JetBrains Mono" fontSize="10" letterSpacing="2">ARCHITECTURAL FLAGS · Z N C V</text>
              {(['Z', 'N', 'C', 'V'] as const).map((flag, index) => {
                const value = computed[flag];
                const x = 278 + index * 64;
                return (
                  <g key={flag}>
                    <rect x={x} y="336" width="48" height="30" rx="6" fill={value ? '#f8ecd0' : '#eee7d7'} stroke={value ? '#a96622' : '#d7cebb'} />
                    <text x={x + 24} y="356" textAnchor="middle" fill={value ? '#85591e' : '#5d647d'} fontFamily="JetBrains Mono" fontSize="12" fontWeight="700">
                      {flag}={value}
                    </text>
                  </g>
                );
              })}
            </svg>
            <p className="mt-4 text-center text-xs text-fg-subtle">
              {operation === 'SUB' ? 'SUB reuses the adder: A + ~B + 1. C=1 means no borrow.' : opInfo.desc}
            </p>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <Card variant="elevated" padding="lg">
              <Heading level={3} className="mb-4">Choose an operation</Heading>
              <div className="mb-6 flex flex-wrap gap-2">
                {operations.map((item) => (
                  <Button
                    key={item.id}
                    variant={operation === item.id ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => setOperation(item.id)}
                    aria-pressed={operation === item.id}
                  >
                    {item.name}
                  </Button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="alu-operand-a" className="mb-1 block text-xs font-semibold text-fg-muted">Operand A · 0–65,535</label>
                  <input id="alu-operand-a" type="number" min={0} max={65535} value={operandA} onChange={(event) => setOperand(setOperandA, event.target.value)} className="w-full px-3 py-2 font-mono text-sm" />
                  <Text as="div" color="subtle" size="xs" className="mt-1 font-mono">{hex16(operandA)}</Text>
                </div>
                <div>
                  <label htmlFor="alu-operand-b" className="mb-1 block text-xs font-semibold text-fg-muted">Operand B · 0–65,535</label>
                  <input id="alu-operand-b" type="number" min={0} max={65535} value={operandB} onChange={(event) => setOperand(setOperandB, event.target.value)} className="w-full px-3 py-2 font-mono text-sm" />
                  <Text as="div" color="subtle" size="xs" className="mt-1 font-mono">{hex16(operandB)}</Text>
                </div>
              </div>
              {operation === 'SUB' && (
                <div className="mt-5 rounded-xl border border-accent/25 bg-accent-bg p-3 font-mono text-xs text-fg-muted">
                  <strong className="text-accent">SUB via shared adder:</strong>
                  <div className="mt-1 break-words">{hex16(operandA)} + ~{hex16(operandB)} + 1 = {hex16(computed.result)}</div>
                </div>
              )}
              <Separator className="my-5" />
              <Heading level={4} className="mb-3">Quick examples</Heading>
              <div className="flex flex-wrap gap-2">
                {examples.map((example) => (
                  <Button key={example.name} variant="ghost" size="sm" onClick={() => {
                    setOperandA(example.a);
                    setOperandB(example.b);
                    setOperation(example.op);
                  }}>
                    {example.name}
                  </Button>
                ))}
              </div>
            </Card>
            <Card padding="md">
              <div className="mb-3 flex items-center justify-between gap-3">
                <Heading level={4}>Result bits</Heading>
                <Badge variant={opInfo.usesAdder ? 'warning' : 'info'}>16-bit</Badge>
              </div>
              <div className="break-all rounded-xl border border-border bg-bg p-3 font-mono text-sm text-fg">
                {computed.result.toString(2).padStart(16, '0').replace(/(.{4})/g, '$1 ').trim()}
              </div>
              <div className="mt-4 grid grid-cols-4 gap-2">
                {(['Z', 'N', 'C', 'V'] as const).map((flag) => (
                  <div key={flag} className={`rounded-xl border p-2 text-center ${computed[flag] ? 'border-accent/60 bg-accent-bg' : 'border-border bg-bg'}`}>
                    <Mono className={`text-lg font-bold ${computed[flag] ? 'text-accent' : 'text-fg-muted'}`}>{flag}={computed[flag]}</Mono>
                  </div>
                ))}
              </div>
              <Text color="subtle" size="xs" className="mt-3">
                Logical operations set C=0 and V=0. SUB sets C when A ≥ B (no borrow).
              </Text>
            </Card>
          </div>
        </div>
      </Container>
    </section>
  );
};
