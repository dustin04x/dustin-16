import React, { useState, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { motion } from 'framer-motion';
import { Container } from '../ui/Container';
import { Heading, Text, Code, Mono } from '../ui/Typography';
import { Card } from '../ui/Card';
import { Button, Badge } from '../ui/Button';
import { Icon } from '../ui/Icons';
import { CanvasWrapper } from '../ui/CanvasWrapper';

const registerColors = [
  '#4ec9b0', '#4ec9b0', '#4ec9b0', '#4ec9b0',
  '#4ec9b0', '#4ec9b0', '#4ec9b0', '#4ec9b0',
  '#4ec9b0', '#4ec9b0', '#4ec9b0', '#4ec9b0',
  '#4ec9b0', '#4ec9b0', '#d4a843', '#d4a843',
];

const RegisterCell: React.FC<{
  index: number;
  value: number;
  position: [number, number, number];
  highlighted: boolean;
  animating: boolean;
  onClick: () => void;
}> = ({ index, value, position, highlighted, animating, onClick }) => {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (meshRef.current) {
      const targetScale = highlighted ? 1.12 : animating ? 1.06 : 1;
      meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.15);
      const mat = meshRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = highlighted ? 0.45 : animating ? 0.25 : 0.05;
    }
  });

  const name = index === 14 ? 'R14 (SP)' : index === 15 ? 'R15 (LR)' : `R${index}`;

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <mesh ref={meshRef} castShadow receiveShadow>
        <boxGeometry args={[1.1, 0.55, 0.7]} />
        <meshStandardMaterial
          color={registerColors[index]}
          metalness={0.5}
          roughness={0.4}
          emissive={registerColors[index]}
          emissiveIntensity={0.05}
          transparent
          opacity={highlighted ? 0.95 : 0.88}
        />
      </mesh>

      <Html position={[0, 0.58, 0]} center distanceFactor={10} className="pointer-events-none">
        <div
          className={`bg-bg-elevated/95 backdrop-blur border px-2 py-0.5 rounded text-[11px] font-mono whitespace-nowrap shadow-md ${
            highlighted ? 'border-accent text-accent' : 'border-border/50 text-fg'
          }`}
        >
          {name}: 0x{value.toString(16).toUpperCase().padStart(4, '0')}
        </div>
      </Html>
    </group>
  );
};

const RegisterFileScene: React.FC<{
  values: number[];
  highlightedIndex: number | null;
  animatingIndex: number | null;
  onCellClick: (index: number) => void;
}> = ({ values, highlightedIndex, animatingIndex, onCellClick }) => {
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 15, 10]} intensity={1} castShadow />
      <hemisphereLight color="#fff8e8" groundColor="#1a1a2e" intensity={0.4} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]} receiveShadow>
        <planeGeometry args={[20, 14]} />
        <meshStandardMaterial color="#0a0a0a" metalness={0.1} roughness={0.9} />
      </mesh>
      <gridHelper args={[20, 20, '#222222', '#141414']} position={[0, -0.59, 0]} />

      <group>
        {Array.from({ length: 16 }, (_, i) => {
          const row = Math.floor(i / 4);
          const col = i % 4;
          return (
            <RegisterCell
              key={i}
              index={i}
              value={values[i]}
              highlighted={highlightedIndex === i}
              animating={animatingIndex === i}
              onClick={() => onCellClick(i)}
              position={[-3.3 + col * 2.2, 0, -2.7 + row * 1.8]}
            />
          );
        })}
      </group>

      {/* Read/Write port indicators */}
      <mesh position={[-5.4, 0, -0.8]} castShadow>
        <boxGeometry args={[0.35, 0.45, 0.35]} />
        <meshStandardMaterial color="#4ec9b0" emissive="#4ec9b0" emissiveIntensity={0.3} />
      </mesh>
      <Html position={[-5.4, 0.65, -0.8]} center distanceFactor={10} className="pointer-events-none">
        <div className="bg-bg-elevated/95 border border-border/50 text-fg px-2 py-0.5 rounded text-[11px] font-mono whitespace-nowrap">
          Read Port A
        </div>
      </Html>

      <mesh position={[-5.4, 0, 1.0]} castShadow>
        <boxGeometry args={[0.35, 0.45, 0.35]} />
        <meshStandardMaterial color="#4ec9b0" emissive="#4ec9b0" emissiveIntensity={0.3} />
      </mesh>
      <Html position={[-5.4, 0.65, 1.0]} center distanceFactor={10} className="pointer-events-none">
        <div className="bg-bg-elevated/95 border border-border/50 text-fg px-2 py-0.5 rounded text-[11px] font-mono whitespace-nowrap">
          Read Port B
        </div>
      </Html>

      <mesh position={[5.4, 0, 0]} castShadow>
        <boxGeometry args={[0.35, 0.45, 0.35]} />
        <meshStandardMaterial color="#d4a843" emissive="#d4a843" emissiveIntensity={0.3} />
      </mesh>
      <Html position={[5.4, 0.65, 0]} center distanceFactor={10} className="pointer-events-none">
        <div className="bg-bg-elevated/95 border border-border/50 text-accent px-2 py-0.5 rounded text-[11px] font-mono whitespace-nowrap">
          Sync Write Port
        </div>
      </Html>
    </>
  );
};

const DEMO_VALUES: number[][] = [
  [0, 5, 3, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 32, 4],
  [0, 10, 20, 30, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x7FF0, 2],
  [0, 0xFFFF, 0x8000, 0x7FFF, 0xAAAA, 0x5555, 0, 0, 0, 0, 0, 0, 0, 0, 100, 200],
  new Array(16).fill(0).map((_, i) => i * 256),
];

export const Registers: React.FC = () => {
  const [values, setValues] = useState<number[]>([0, 5, 3, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 32, 4]);
  const [highlightedIndex, setHighlightedIndex] = useState<number | null>(null);
  const [animatingIndex, setAnimatingIndex] = useState<number | null>(null);
  const [showBinary, setShowBinary] = useState(false);
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    if (!demoMode) return;
    let idx = 0;
    const interval = setInterval(() => {
      setValues(DEMO_VALUES[idx]);
      idx = (idx + 1) % DEMO_VALUES.length;
    }, 2000);
    return () => clearInterval(interval);
  }, [demoMode]);

  const handleCellClick = (index: number) => {
    setHighlightedIndex(highlightedIndex === index ? null : index);
    setAnimatingIndex(index);
    setTimeout(() => setAnimatingIndex(null), 300);

    setValues((prev) => {
      const next = [...prev];
      next[index] = Math.floor(Math.random() * 65536);
      return next;
    });
  };

  return (
    <section id="registers" className="py-20 lg:py-32 bg-bg">
      <Container size="xl">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="mb-12"
        >
          <Heading level={2} className="mb-4">Interactive Register File</Heading>
          <Text size="lg" color="muted" className="max-w-3xl">
            Explore the 16 × 16-bit register file (<Code>rtl/registers/register_file_16bit.sv</Code>).
            All 16 registers are writable including R0. R14 (SP) and R15 (LR) are software conventions
            in the same physical register array — not separate hardware resources.
          </Text>
        </motion.div>

        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 relative rounded-2xl border border-border/60 bg-bg-elevated/30 overflow-hidden" style={{ height: '65vh', minHeight: '450px' }}>
            <CanvasWrapper>
              <Canvas
                camera={{ position: [0, 4.5, 9.5], fov: 42 }}
                gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
                shadows
              >
                <PerspectiveCamera makeDefault fov={42} position={[0, 4.5, 9.5]} />
                <OrbitControls
                  enablePan={true}
                  enableZoom={true}
                  enableRotate={true}
                  minDistance={4}
                  maxDistance={16}
                  target={[0, 0, 0]}
                />
                <RegisterFileScene
                  values={values}
                  highlightedIndex={highlightedIndex}
                  animatingIndex={animatingIndex}
                  onCellClick={handleCellClick}
                />
              </Canvas>
            </CanvasWrapper>

            <div className="absolute bottom-4 left-4 right-4 pointer-events-none">
              <div className="pointer-events-auto flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2">
                  <Button variant={demoMode ? 'primary' : 'secondary'} size="sm" onClick={() => setDemoMode(!demoMode)}>
                    <Icon name={demoMode ? 'pause' : 'play'} size={16} />
                    {demoMode ? 'Stop Demo' : 'Demo Mode'}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setValues(new Array(16).fill(0))}>
                    <Icon name="reset" size={16} />
                    Clear All
                  </Button>
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <Badge variant={values[14] !== 0 ? 'accent' : 'default'} size="sm">R14=SP</Badge>
                  <Badge variant={values[15] !== 0 ? 'accent' : 'default'} size="sm">R15=LR</Badge>
                  <Badge variant="info" size="sm">2R / 1W Ports</Badge>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <Card variant="elevated" padding="lg">
              <div className="flex items-center justify-between mb-4">
                <Heading level={3} className="text-fg">Register Inspector</Heading>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-xs text-fg-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showBinary}
                      onChange={(e) => setShowBinary(e.target.checked)}
                      className="w-4 h-4 accent-accent rounded"
                    />
                    Binary
                  </label>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setValues((prev) => prev.map(() => Math.floor(Math.random() * 65536)))}
                  >
                    <Icon name="reset" size={14} />
                    Randomize
                  </Button>
                </div>
              </div>

              <div className="space-y-2 max-h-[52vh] overflow-y-auto pr-1">
                {values.map((val, i) => (
                  <div
                    key={i}
                    className={`flex items-center gap-3 p-2.5 rounded-lg transition-all cursor-pointer ${
                      highlightedIndex === i
                        ? 'bg-accent-bg border border-accent/40'
                        : i === 14 || i === 15
                        ? 'bg-accent-bg/25 border border-accent/20'
                        : 'bg-bg border border-border hover:border-border-subtle'
                    }`}
                    onClick={() => handleCellClick(i)}
                  >
                    <div className="w-20 flex-shrink-0">
                      <span
                        className={`text-xs font-mono font-medium px-2 py-0.5 rounded ${
                          i === 14 || i === 15 ? 'bg-accent text-bg' : 'text-fg-muted bg-bg-elevated'
                        }`}
                      >
                        {i === 14 ? 'R14 (SP)' : i === 15 ? 'R15 (LR)' : `R${i}`}
                      </span>
                    </div>
                    <div className="flex-1 text-left">
                      <Mono className="text-sm font-bold text-fg">
                        {showBinary
                          ? val.toString(2).padStart(16, '0').replace(/(.{4})/g, '$1 ')
                          : `0x${val.toString(16).toUpperCase().padStart(4, '0')}`}
                      </Mono>
                    </div>
                    <Text color="subtle" size="xs" className="font-mono">
                      {val}
                    </Text>
                  </div>
                ))}
              </div>
            </Card>

            <Card variant="default" padding="lg">
              <Heading level={4} className="mb-3 text-fg">Port & Writeback Architecture</Heading>
              <div className="grid grid-cols-2 gap-3 text-xs mb-4">
                <div className="p-3 bg-bg border border-border rounded-lg">
                  <Text weight="medium" size="xs" className="mb-1">Read Port A (Async)</Text>
                  <Text color="muted" size="xs">rs1 / base / CALL target · RET reads R15</Text>
                </div>
                <div className="p-3 bg-bg border border-border rounded-lg">
                  <Text weight="medium" size="xs" className="mb-1">Read Port B (Async)</Text>
                  <Text color="muted" size="xs">rs2 / STORE data (rd field)</Text>
                </div>
                <div className="p-3 bg-bg border border-border rounded-lg">
                  <Text weight="medium" size="xs" className="mb-1">Write Port (Sync ↑)</Text>
                  <Text color="muted" size="xs">rd field (CALL writes R15)</Text>
                </div>
                <div className="p-3 bg-bg border border-border rounded-lg">
                  <Text weight="medium" size="xs" className="mb-1">Write Data Mux</Text>
                  <Text color="muted" size="xs">00=ALU, 01=Imm, 10=Mem, 11=PC+1</Text>
                </div>
              </div>
              <ul className="space-y-1 text-fg-muted text-xs">
                <li>• All 16 registers writable — R0 is <span className="text-accent">not</span> hardwired zero</li>
                <li>• Read-during-write returns the old value until the rising clock edge</li>
                <li>• Synchronous reset clears all 16 registers to 0x0000</li>
              </ul>
            </Card>
          </div>
        </div>
      </Container>
    </section>
  );
};
