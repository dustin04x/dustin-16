import React, { useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { motion } from 'framer-motion';
import { Container } from '../ui/Container';
import { Heading, Text, Code, Mono } from '../ui/Typography';
import { Card, Separator } from '../ui/Card';
import { Button, Badge } from '../ui/Button';
import { Icon } from '../ui/Icons';
import { CanvasWrapper } from '../ui/CanvasWrapper';

const operations = [
  { id: 'ADD', name: 'ADD', aluOp: 0, desc: 'A + B', usesAdder: true, updatesFlags: true },
  { id: 'SUB', name: 'SUB', aluOp: 1, desc: 'A - B (A + ~B + 1)', usesAdder: true, updatesFlags: true },
  { id: 'AND', name: 'AND', aluOp: 2, desc: 'A & B', usesAdder: false, updatesFlags: true },
  { id: 'OR', name: 'OR', aluOp: 3, desc: 'A | B', usesAdder: false, updatesFlags: true },
  { id: 'XOR', name: 'XOR', aluOp: 4, desc: 'A ^ B', usesAdder: false, updatesFlags: true },
  { id: 'NOT', name: 'NOT', aluOp: 5, desc: '~A', usesAdder: false, updatesFlags: true },
];

const EXAMPLES = [
  { name: '5 + 3', a: 5, b: 3, op: 'ADD' },
  { name: '9 - 4', a: 9, b: 4, op: 'SUB' },
  { name: '5 & 3', a: 5, b: 3, op: 'AND' },
  { name: '5 | 3', a: 5, b: 3, op: 'OR' },
  { name: '5 ^ 3', a: 5, b: 3, op: 'XOR' },
  { name: '~5', a: 5, b: 0, op: 'NOT' },
  { name: 'Signed Overflow', a: 0x7FFF, b: 1, op: 'ADD' },
  { name: 'Unsigned Borrow', a: 3, b: 5, op: 'SUB' },
];

function aluExecute(op: string, a: number, b: number): { result: number; Z: number; N: number; C: number; V: number } {
  const A = a & 0xFFFF;
  const B = b & 0xFFFF;
  let result = 0;
  let C = 0;
  let V = 0;

  switch (op) {
    case 'ADD': {
      const sum = A + B;
      result = sum & 0xFFFF;
      C = sum > 0xFFFF ? 1 : 0;
      V = ((~(A ^ B) & 0x8000) !== 0 && ((result ^ A) & 0x8000) !== 0) ? 1 : 0;
      break;
    }
    case 'SUB': {
      const sum = A + ((~B) & 0xFFFF) + 1;
      result = sum & 0xFFFF;
      C = sum > 0xFFFF ? 1 : 0; // C=1 means no borrow (A >= B)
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
      result = (~A) & 0xFFFF;
      break;
  }

  const Z = result === 0 ? 1 : 0;
  const N = (result >> 15) & 1;

  return { result, Z, N, C, V };
}

const ALUScene: React.FC<{
  operation: string;
  operandA: number;
  operandB: number;
  result: { result: number; Z: number; N: number; C: number; V: number };
  animating: boolean;
}> = ({ operation, operandA, operandB, result, animating }) => {
  const opInfo = operations.find((o) => o.id === operation) || operations[0];
  const flags = { Z: result.Z, N: result.N, C: result.C, V: result.V };

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 15, 10]} intensity={1} castShadow />
      <hemisphereLight color="#fff8e8" groundColor="#1a1a2e" intensity={0.4} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]} receiveShadow>
        <planeGeometry args={[20, 12]} />
        <meshStandardMaterial color="#0a0a0a" metalness={0.1} roughness={0.9} />
      </mesh>
      <gridHelper args={[20, 20, '#222222', '#141414']} position={[0, -0.99, 0]} />

      <group>
        {/* Operand A */}
        <mesh position={[-3.2, 0, -1.5]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 0.8, 1.2]} />
          <meshStandardMaterial color="#4ec9b0" metalness={0.5} roughness={0.4} emissive="#4ec9b0" emissiveIntensity={animating ? 0.35 : 0.05} />
        </mesh>
        <Html position={[-3.2, 1.0, -1.5]} center distanceFactor={9} className="pointer-events-none">
          <div className="bg-bg-elevated/95 border border-border/60 text-fg px-2 py-1 rounded text-[11px] font-mono text-center whitespace-nowrap">
            Operand A: 0x{operandA.toString(16).toUpperCase().padStart(4, '0')}
          </div>
        </Html>

        {/* Operand B */}
        <mesh position={[3.2, 0, -1.5]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 0.8, 1.2]} />
          <meshStandardMaterial color="#4ec9b0" metalness={0.5} roughness={0.4} emissive="#4ec9b0" emissiveIntensity={animating ? 0.35 : 0.05} />
        </mesh>
        <Html position={[3.2, 1.0, -1.5]} center distanceFactor={9} className="pointer-events-none">
          <div className="bg-bg-elevated/95 border border-border/60 text-fg px-2 py-1 rounded text-[11px] font-mono text-center whitespace-nowrap">
            Operand B: 0x{operandB.toString(16).toUpperCase().padStart(4, '0')}
          </div>
        </Html>

        {/* ALU Core */}
        <group position={[0, 0, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.0, 1.0, 1.5]} />
            <meshStandardMaterial color="#d4a843" metalness={0.7} roughness={0.3} emissive="#d4a843" emissiveIntensity={opInfo.usesAdder && animating ? 0.4 : 0.05} />
          </mesh>

          <mesh position={[0, 0.75, 0]} castShadow>
            <cylinderGeometry args={[0.4, 0.4, 0.3, 8]} />
            <meshStandardMaterial color="#dcdcaa" metalness={0.6} roughness={0.4} />
          </mesh>
          <Html position={[0, 1.3, 0]} center distanceFactor={9} className="pointer-events-none">
            <div className="bg-bg-elevated/95 border border-accent/40 text-accent px-2 py-1 rounded text-[11px] font-mono text-center whitespace-nowrap">
              {operation} (alu_op={opInfo.aluOp.toString(2).padStart(3, '0')})
            </div>
          </Html>

          <mesh position={[-1.2, 0, 1]} castShadow>
            <boxGeometry args={[0.5, 0.6, 0.5]} />
            <meshStandardMaterial color={opInfo.usesAdder ? '#333333' : '#4ec9b0'} metalness={0.4} roughness={0.6} />
          </mesh>
          <mesh position={[1.2, 0, 1]} castShadow>
            <boxGeometry args={[0.5, 0.6, 0.5]} />
            <meshStandardMaterial color={opInfo.usesAdder ? '#333333' : '#4ec9b0'} metalness={0.4} roughness={0.6} />
          </mesh>
        </group>

        {/* Result */}
        <mesh position={[0, 0, 2.3]} castShadow receiveShadow>
          <boxGeometry args={[1.5, 0.8, 1.2]} />
          <meshStandardMaterial color="#ce9178" metalness={0.6} roughness={0.4} emissive="#ce9178" emissiveIntensity={animating ? 0.4 : 0.05} />
        </mesh>
        <Html position={[0, 1.0, 2.3]} center distanceFactor={9} className="pointer-events-none">
          <div className="bg-bg-elevated/95 border border-border/60 text-fg px-2 py-1 rounded text-[11px] font-mono text-center whitespace-nowrap">
            Result: 0x{result.result.toString(16).toUpperCase().padStart(4, '0')}
          </div>
        </Html>

        {/* Flags */}
        <group position={[3.2, 0, 2.3]}>
          <mesh castShadow>
            <boxGeometry args={[0.8, 1.2, 1.2]} />
            <meshStandardMaterial color="#2a2a2a" metalness={0.6} roughness={0.4} />
          </mesh>

          {(['Z', 'N', 'C', 'V'] as const).map((flag, i) => (
            <mesh key={flag} position={[0, 0.33 - i * 0.22, 0]} castShadow>
              <boxGeometry args={[0.85, 0.14, 0.85]} />
              <meshStandardMaterial
                color={flags[flag] ? '#d4a843' : '#333333'}
                emissive={flags[flag] ? '#d4a843' : '#000000'}
                emissiveIntensity={flags[flag] ? 0.45 : 0}
              />
            </mesh>
          ))}

          <Html position={[0, 1.15, 0]} center distanceFactor={9} className="pointer-events-none">
            <div className="bg-bg-elevated/95 border border-border/60 text-fg px-2 py-1 rounded text-[11px] font-mono text-center whitespace-nowrap">
              Z={flags.Z} N={flags.N} C={flags.C} V={flags.V}
            </div>
          </Html>
        </group>
      </group>
    </>
  );
};

export const ALU: React.FC = () => {
  const [operandA, setOperandA] = useState(0x0005);
  const [operandB, setOperandB] = useState(0x0003);
  const [operation, setOperation] = useState('ADD');
  const [animating, setAnimating] = useState(false);

  const computed = aluExecute(operation, operandA, operandB);
  const flags = { Z: computed.Z, N: computed.N, C: computed.C, V: computed.V };

  useEffect(() => {
    setAnimating(true);
    const id = setTimeout(() => setAnimating(false), 450);
    return () => clearTimeout(id);
  }, [operation, operandA, operandB]);

  const activeOpInfo = operations.find((o) => o.id === operation) || operations[0];

  const flagDescriptions: Record<'Z' | 'N' | 'C' | 'V', { name: string; desc: string }> = {
    Z: { name: 'Zero', desc: 'Result == 0' },
    N: { name: 'Negative', desc: 'MSB == 1' },
    C: { name: 'Carry', desc: operation === 'SUB' ? 'No borrow (A >= B)' : 'Unsigned carry out' },
    V: { name: 'Overflow', desc: 'Signed overflow' },
  };

  return (
    <section id="alu" className="py-20 lg:py-32 bg-bg-elevated">
      <Container size="xl">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="mb-12"
        >
          <Heading level={2} className="mb-4">ALU Playground</Heading>
          <Text size="lg" color="muted" className="max-w-3xl">
            Experiment with the 16-bit ALU (<Code>rtl/alu/alu_16bit.sv</Code>). ADD and SUB share a
            single 16-bit adder (<Code>SUB = A + ~B + 1</Code>); logical operations bypass the adder
            and hardwire <Code>C=0, V=0</Code>.
          </Text>
        </motion.div>

        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 relative rounded-2xl border border-border/60 bg-bg/50 overflow-hidden" style={{ height: '65vh', minHeight: '450px' }}>
            <CanvasWrapper>
              <Canvas
                camera={{ position: [0, 3.0, 7.2], fov: 42 }}
                gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
                shadows
              >
                <PerspectiveCamera makeDefault fov={42} position={[0, 3.0, 7.2]} />
                <OrbitControls
                  enablePan={true}
                  enableZoom={true}
                  enableRotate={true}
                  minDistance={3}
                  maxDistance={14}
                  target={[0, 0, 0.3]}
                />
                <ALUScene
                  operation={operation}
                  operandA={operandA}
                  operandB={operandB}
                  result={computed}
                  animating={animating}
                />
              </Canvas>
            </CanvasWrapper>

            <div className="absolute bottom-4 left-4 right-4 pointer-events-none">
              <div className="pointer-events-auto flex items-center gap-2 flex-wrap">
                <Badge variant={activeOpInfo.usesAdder ? 'accent' : 'info'} size="sm">
                  {activeOpInfo.usesAdder ? 'Uses Shared 16-bit Adder' : 'Independent Logical Unit'}
                </Badge>
                <Badge variant="success" size="sm">
                  {operation === 'SUB' ? 'A + ~B + 1' : activeOpInfo.desc}
                </Badge>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <Card variant="elevated" padding="lg">
              <Heading level={3} className="mb-4 text-fg">Operation</Heading>

              <div className="flex flex-wrap gap-2 mb-6">
                {operations.map((op) => (
                  <Button
                    key={op.id}
                    variant={operation === op.id ? 'primary' : 'ghost'}
                    size="sm"
                    onClick={() => setOperation(op.id)}
                    className="whitespace-nowrap"
                  >
                    {op.name}
                  </Button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4 mb-5">
                <div>
                  <label className="block text-xs text-fg-muted mb-1">Operand A (0–65535)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={operandA}
                      onChange={(e) => setOperandA(Math.max(0, Math.min(65535, parseInt(e.target.value, 10) || 0)))}
                      className="flex-1 bg-bg border border-border px-3 py-1.5 rounded font-mono text-sm focus:outline-none focus:border-accent min-w-0"
                      min={0}
                      max={65535}
                    />
                    <Button variant="ghost" size="sm" onClick={() => setOperandA(Math.floor(Math.random() * 65536))}>
                      <Icon name="reset" size={14} />
                    </Button>
                  </div>
                  <Text color="subtle" size="xs" className="mt-1 font-mono">
                    0x{operandA.toString(16).toUpperCase().padStart(4, '0')} · {operandA.toString(2).padStart(16, '0').replace(/(.{4})/g, '$1 ').trim()}
                  </Text>
                </div>

                <div>
                  <label className="block text-xs text-fg-muted mb-1">Operand B (0–65535)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={operandB}
                      onChange={(e) => setOperandB(Math.max(0, Math.min(65535, parseInt(e.target.value, 10) || 0)))}
                      className="flex-1 bg-bg border border-border px-3 py-1.5 rounded font-mono text-sm focus:outline-none focus:border-accent min-w-0"
                      min={0}
                      max={65535}
                    />
                    <Button variant="ghost" size="sm" onClick={() => setOperandB(Math.floor(Math.random() * 65536))}>
                      <Icon name="reset" size={14} />
                    </Button>
                  </div>
                  <Text color="subtle" size="xs" className="mt-1 font-mono">
                    0x{operandB.toString(16).toUpperCase().padStart(4, '0')} · {operandB.toString(2).padStart(16, '0').replace(/(.{4})/g, '$1 ').trim()}
                  </Text>
                </div>
              </div>

              {operation === 'SUB' && (
                <div className="mb-4 p-3 bg-bg border border-accent/30 rounded-lg text-xs font-mono text-fg-muted">
                  <span className="text-accent font-semibold">SUB via Adder:</span>{' '}
                  0x{operandA.toString(16).toUpperCase().padStart(4, '0')} + ~0x{operandB.toString(16).toUpperCase().padStart(4, '0')} (0x{((~operandB) & 0xFFFF).toString(16).toUpperCase().padStart(4, '0')}) + 1 = 0x{computed.result.toString(16).toUpperCase().padStart(4, '0')}
                </div>
              )}

              <Separator className="my-4" />

              <Heading level={3} className="mb-3 text-fg">Result</Heading>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-bg border border-border rounded-lg p-3">
                    <Text color="muted" size="xs" className="mb-1">Hex</Text>
                    <Mono className="text-xl font-bold text-accent">0x{computed.result.toString(16).toUpperCase().padStart(4, '0')}</Mono>
                  </div>
                  <div className="bg-bg border border-border rounded-lg p-3">
                    <Text color="muted" size="xs" className="mb-1">Unsigned / Signed</Text>
                    <Mono className="text-xl font-bold text-fg">
                      {computed.result} ({computed.result >= 0x8000 ? computed.result - 0x10000 : computed.result})
                    </Mono>
                  </div>
                </div>

                <div className="bg-bg border border-border rounded-lg p-3">
                  <Text color="muted" size="xs" className="mb-1">Binary (16-bit)</Text>
                  <Mono className="text-sm text-fg">
                    {computed.result.toString(2).padStart(16, '0').replace(/(.{4})/g, '$1 ').trim()}
                  </Mono>
                </div>

                <Separator className="my-2" />

                <Heading level={4} className="mb-2 text-fg">Condition Flags (Z N C V)</Heading>
                <div className="grid grid-cols-4 gap-2.5">
                  {(['Z', 'N', 'C', 'V'] as const).map((flag) => {
                    const info = flagDescriptions[flag];
                    const val = flags[flag];
                    return (
                      <div
                        key={flag}
                        className={`p-2.5 rounded-xl text-center ${
                          val ? 'bg-accent-bg border border-accent' : 'bg-bg border border-border'
                        }`}
                      >
                        <div className="text-2xl font-bold font-mono text-fg">{val}</div>
                        <div className="text-xs font-semibold text-accent mt-0.5">{flag}</div>
                        <Text color="subtle" size="xs">{info.name}</Text>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>

            <Card variant="default" padding="md">
              <Heading level={4} className="mb-3 text-fg">Quick Examples</Heading>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((ex) => (
                  <Button
                    key={ex.name}
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setOperandA(ex.a);
                      setOperandB(ex.b);
                      setOperation(ex.op);
                    }}
                  >
                    {ex.name}
                  </Button>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </Container>
    </section>
  );
};
