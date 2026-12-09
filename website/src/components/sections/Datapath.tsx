import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, Line, OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { motion } from 'framer-motion';
import { Container } from '../ui/Container';
import { Heading, Text, Code, Pre, Mono } from '../ui/Typography';
import { Card, Separator } from '../ui/Card';
import { Button, Badge } from '../ui/Button';
import { Icon } from '../ui/Icons';
import { CanvasWrapper } from '../ui/CanvasWrapper';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface DatapathCompDef {
  id: string;
  name: string;
  pos: [number, number, number];
  color: string;
  shape: 'box' | 'custom';
  size: [number, number, number];
}

const datapathComponents: DatapathCompDef[] = [
  { id: 'pc', name: 'PC', pos: [0, 3.5, 0], color: '#ce9178', shape: 'box', size: [0.7, 0.5, 0.7] },
  { id: 'imem', name: 'I-Mem', pos: [-4, 3.5, -1.5], color: '#569cd6', shape: 'box', size: [1.4, 1.0, 1.4] },
  { id: 'decoder', name: 'Decode', pos: [-2, 2, 0], color: '#dcdcaa', shape: 'box', size: [1.0, 0.6, 1.0] },
  { id: 'immgen', name: 'ImmGen', pos: [-2, 0.5, 0], color: '#dcdcaa', shape: 'box', size: [0.8, 0.4, 0.8] },
  { id: 'regfile', name: 'RegFile', pos: [-4, 1.5, 2], color: '#4ec9b0', shape: 'box', size: [1.2, 1.0, 1.2] },
  { id: 'alu', name: 'ALU', pos: [3, 1.5, 1], color: '#d4a843', shape: 'custom', size: [1.0, 0.6, 1.0] },
  { id: 'branch', name: 'Branch', pos: [2, 0, 0], color: '#dcdcaa', shape: 'box', size: [0.9, 0.5, 0.9] },
  { id: 'control', name: 'Control', pos: [0, 1.5, -2], color: '#dcdcaa', shape: 'box', size: [1.2, 0.7, 1.2] },
  { id: 'status', name: 'Flags', pos: [3, 0, 1], color: '#ce9178', shape: 'box', size: [0.7, 0.4, 0.5] },
  { id: 'dmem', name: 'D-Mem', pos: [4, 1.5, -2], color: '#c586c0', shape: 'box', size: [1.4, 1.0, 1.4] },
  { id: 'nextpc', name: 'NextPC', pos: [0, 2.5, 1], color: '#ce9178', shape: 'box', size: [0.8, 0.5, 0.8] },
];

const signals: Array<{ from: string; to: string; type: 'data' | 'control'; color: string; label: string }> = [
  { from: 'pc', to: 'imem', type: 'data', color: '#569cd6', label: 'PC' },
  { from: 'imem', to: 'decoder', type: 'data', color: '#dcdcaa', label: 'Instr' },
  { from: 'decoder', to: 'regfile', type: 'data', color: '#4ec9b0', label: 'rs1/rs2' },
  { from: 'decoder', to: 'immgen', type: 'data', color: '#dcdcaa', label: 'imm/off' },
  { from: 'decoder', to: 'branch', type: 'control', color: '#dcdcaa', label: 'cond' },
  { from: 'decoder', to: 'control', type: 'control', color: '#dcdcaa', label: 'opcode' },
  { from: 'immgen', to: 'alu', type: 'data', color: '#d4a843', label: 'extended' },
  { from: 'regfile', to: 'alu', type: 'data', color: '#4ec9b0', label: 'A,B' },
  { from: 'alu', to: 'regfile', type: 'data', color: '#d4a843', label: 'result' },
  { from: 'alu', to: 'status', type: 'data', color: '#ce9178', label: 'Z,N,C,V' },
  { from: 'alu', to: 'dmem', type: 'data', color: '#c586c0', label: 'EA' },
  { from: 'dmem', to: 'regfile', type: 'data', color: '#c586c0', label: 'load data' },
  { from: 'regfile', to: 'nextpc', type: 'data', color: '#4ec9b0', label: 'R15' },
  { from: 'control', to: 'alu', type: 'control', color: '#d4a843', label: 'alu_op' },
  { from: 'control', to: 'regfile', type: 'control', color: '#4ec9b0', label: 'wr_en/addr/sel' },
  { from: 'control', to: 'dmem', type: 'control', color: '#c586c0', label: 'rd/wr_en' },
  { from: 'control', to: 'nextpc', type: 'control', color: '#ce9178', label: 'pc_sel' },
  { from: 'branch', to: 'nextpc', type: 'control', color: '#dcdcaa', label: 'taken' },
  { from: 'nextpc', to: 'pc', type: 'control', color: '#ce9178', label: 'next_pc' },
];

const ComponentNode: React.FC<{
  comp: DatapathCompDef;
  active: boolean;
}> = ({ comp, active }) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (groupRef.current) {
      const s = active ? 1.12 : 1;
      groupRef.current.scale.lerp(new THREE.Vector3(s, s, s), 0.18);
    }
  });

  return (
    <group ref={groupRef} position={comp.pos}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={comp.size} />
        <meshStandardMaterial
          color={comp.color}
          metalness={0.5}
          roughness={0.4}
          emissive={active ? comp.color : '#000000'}
          emissiveIntensity={active ? 0.45 : 0}
        />
      </mesh>

      {comp.shape === 'custom' && (
        <mesh position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.25, 0.4, 8]} />
          <meshStandardMaterial color="#dcdcaa" metalness={0.6} roughness={0.35} />
        </mesh>
      )}

      <Html position={[0, comp.size[1] * 0.5 + 0.45, 0]} center distanceFactor={10} className="pointer-events-none">
        <div
          className={`bg-bg-elevated/95 backdrop-blur border px-2 py-0.5 rounded text-[11px] font-mono whitespace-nowrap shadow-md ${
            active ? 'border-accent text-accent' : 'border-border/50 text-fg'
          }`}
        >
          {comp.name}
        </div>
      </Html>
    </group>
  );
};

const SignalArrow: React.FC<{
  fromPos: [number, number, number];
  toPos: [number, number, number];
  color: string;
  type: 'data' | 'control';
  active: boolean;
  speed: number;
}> = ({ fromPos, toPos, color, type, active, speed }) => {
  const particleRef = useRef<THREE.Mesh>(null);

  const { linePoints, curve } = useMemo(() => {
    const start = new THREE.Vector3(...fromPos);
    const end = new THREE.Vector3(...toPos);
    const mid = new THREE.Vector3(
      (fromPos[0] + toPos[0]) / 2,
      Math.max(fromPos[1], toPos[1]) + 0.4,
      (fromPos[2] + toPos[2]) / 2
    );
    const c = new THREE.CatmullRomCurve3([start, mid, end]);
    const pts = c.getPoints(28).map((p) => [p.x, p.y, p.z] as [number, number, number]);
    return { linePoints: pts, curve: c };
  }, [fromPos, toPos]);

  useFrame(({ clock }) => {
    if (particleRef.current && active) {
      const t = (clock.getElapsedTime() * 0.7 * speed) % 1;
      particleRef.current.position.copy(curve.getPoint(t));
    }
  });

  return (
    <group>
      <Line
        points={linePoints}
        color={active ? color : type === 'data' ? '#3a3a3a' : '#2a2a2a'}
        lineWidth={active ? 2.5 : 1.2}
        dashed={type === 'control'}
        dashScale={type === 'control' ? 2 : 1}
        transparent
        opacity={active ? 0.95 : 0.35}
      />
      {active && (
        <mesh ref={particleRef}>
          <sphereGeometry args={[type === 'data' ? 0.065 : 0.05, 8, 8]} />
          <meshBasicMaterial color={color} />
        </mesh>
      )}
    </group>
  );
};

const DatapathScene: React.FC<{
  activeSignal: string;
  activeComponent: string;
  signalFilter: 'all' | 'data' | 'control';
  speed: number;
}> = ({ activeSignal, activeComponent, signalFilter, speed }) => {
  const getPos = (id: string): [number, number, number] => {
    const comp = datapathComponents.find((c) => c.id === id);
    return comp ? comp.pos : [0, 0, 0];
  };

  const visibleSignals = signals.filter((s) => signalFilter === 'all' || s.type === signalFilter);

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 15, 10]} intensity={1.2} castShadow />
      <directionalLight position={[-5, 10, -5]} intensity={0.5} />
      <hemisphereLight color="#fff8e8" groundColor="#1a1a2e" intensity={0.3} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.8, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#0a0a0a" metalness={0.1} roughness={0.9} />
      </mesh>
      <gridHelper args={[30, 30, '#222222', '#141414']} position={[0, -0.79, 0]} />

      {visibleSignals.map((sig, i) => (
        <SignalArrow
          key={`${sig.from}-${sig.to}-${i}`}
          fromPos={getPos(sig.from)}
          toPos={getPos(sig.to)}
          color={sig.color}
          type={sig.type}
          active={activeSignal === `${sig.from}->${sig.to}`}
          speed={speed}
        />
      ))}

      {datapathComponents.map((comp) => (
        <ComponentNode key={comp.id} comp={comp} active={activeComponent === comp.id} />
      ))}
    </>
  );
};

const instructionPhases = [
  {
    phase: 1,
    name: 'FETCH',
    description: 'PC drives instruction memory address. I-Mem returns word 0x2312 combinationally.',
    activeComponent: 'pc',
    activeSignal: 'pc->imem',
    registers: { pc: '0x0002' },
    code: `pc = 0x0002\ninstr_addr = pc\ninstr_data = I-Mem[pc]  // 0x2312 (ADD R3, R1, R2)`,
  },
  {
    phase: 2,
    name: 'DECODE',
    description: 'Decoder extracts opcode, rd, rs1, rs2. Control unit generates datapath enables.',
    activeComponent: 'decoder',
    activeSignal: 'imem->decoder',
    registers: { pc: '0x0002', instr: '0x2312' },
    code: `opcode = 0x2 (ADD)\nrd = 3, rs1 = 1, rs2 = 2\nis_alu_op = 1, is_add = 1\ncontrol: alu_op=ADD, reg_wr=1`,
  },
  {
    phase: 3,
    name: 'READ REGS',
    description: 'Register file asynchronously reads R1=5 and R2=3 onto both read ports.',
    activeComponent: 'regfile',
    activeSignal: 'decoder->regfile',
    registers: { pc: '0x0002', r1: 5, r2: 3 },
    code: `read_addr_a = rs1 = 1\nread_addr_b = rs2 = 2\nread_data_a = R1 = 5\nread_data_b = R2 = 3`,
  },
  {
    phase: 4,
    name: 'EXECUTE',
    description: 'ALU computes ADD: 5 + 3 = 8. Flags computed: Z=0, N=0, C=0, V=0.',
    activeComponent: 'alu',
    activeSignal: 'regfile->alu',
    registers: { pc: '0x0002', r1: 5, r2: 3, alu_result: 8 },
    code: `alu_op = ADD (000)\noperand_a = 5, operand_b = 3\nresult = 8\nflags: Z=0 N=0 C=0 V=0`,
  },
  {
    phase: 5,
    name: 'WRITEBACK (CLK ↑)',
    description: 'On the rising clock edge, R3 ← 8, flags commit, and PC advances to 0x0003.',
    activeComponent: 'regfile',
    activeSignal: 'alu->regfile',
    registers: { pc: '0x0003', r3: 8, flags: 'Z=0 N=0 C=0 V=0' },
    code: `reg_write_enable = 1\nreg_write_addr = rd = 3\nreg_write_data = alu_result = 8\npc_next = pc + 1 = 0x0003\nstatus: Z=0 N=0 C=0 V=0`,
  },
];

export const Datapath: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showSignals, setShowSignals] = useState<'all' | 'data' | 'control'>('all');
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!playing) return;
    const interval = setInterval(() => {
      setCurrentStep((prev) => (prev + 1) % instructionPhases.length);
    }, (reducedMotion ? 3000 : 2500) / speed);
    return () => clearInterval(interval);
  }, [playing, speed, reducedMotion]);

  const step = useCallback((dir: number) => {
    setPlaying(false);
    setCurrentStep((prev) => (prev + dir + instructionPhases.length) % instructionPhases.length);
  }, []);

  const stepData = instructionPhases[currentStep];

  return (
    <section id="datapath" className="py-20 lg:py-32 bg-bg">
      <Container size="xl">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="mb-12"
        >
          <Heading level={2} className="mb-4">Animated Single-Cycle Datapath</Heading>
          <Text size="lg" color="muted" className="max-w-3xl">
            Watch how data and control signals propagate through the processor during a single clock cycle.
            Step through the five logical phases of <Code>ADD R3, R1, R2</Code> (<Code>0x2312</Code>) —
            no pipeline registers, one instruction per clock.
          </Text>
        </motion.div>

        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 relative rounded-2xl border border-border/60 bg-bg-elevated/30 overflow-hidden" style={{ height: '65vh', minHeight: '460px' }}>
            <CanvasWrapper>
              <Canvas
                camera={{ position: [0, 3.5, 11], fov: 45 }}
                gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
                shadows
              >
                <PerspectiveCamera makeDefault fov={45} position={[0, 3.5, 11]} />
                <OrbitControls
                  enablePan={true}
                  enableZoom={true}
                  enableRotate={true}
                  minDistance={4}
                  maxDistance={20}
                  target={[0, 1.5, 0]}
                />
                <DatapathScene
                  activeSignal={stepData.activeSignal}
                  activeComponent={stepData.activeComponent}
                  signalFilter={showSignals}
                  speed={speed}
                />
              </Canvas>
            </CanvasWrapper>

            <div className="absolute bottom-4 left-4 right-4 pointer-events-none">
              <div className="pointer-events-auto flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <Button variant={playing ? 'secondary' : 'primary'} size="sm" onClick={() => setPlaying(!playing)}>
                    <Icon name={playing ? 'pause' : 'play'} size={16} />
                    {playing ? 'Pause' : 'Play'}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => step(-1)} disabled={playing}>
                    <Icon name="chevronLeft" size={16} />
                    Back
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => step(1)} disabled={playing}>
                    Next
                    <Icon name="chevronRight" size={16} />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => { setPlaying(false); setCurrentStep(0); }}>
                    <Icon name="reset" size={16} />
                    Reset
                  </Button>
                </div>

                <div className="flex items-center gap-2 flex-wrap sm:ml-auto">
                  <select
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="bg-bg-elevated border border-border px-2 py-1 rounded text-xs font-mono"
                    aria-label="Animation speed"
                  >
                    <option value={0.5}>0.5×</option>
                    <option value={1}>1×</option>
                    <option value={2}>2×</option>
                  </select>

                  <div className="flex items-center gap-1 border-l border-border pl-2">
                    {(['all', 'data', 'control'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setShowSignals(f)}
                        className="focus:outline-none"
                      >
                        <Badge variant={showSignals === f ? 'accent' : 'default'} size="xs">
                          {f === 'all' ? 'All' : f === 'data' ? 'Data' : 'Control'}
                        </Badge>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pointer-events-auto mt-3 flex items-center justify-center gap-2">
                {instructionPhases.map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => { setPlaying(false); setCurrentStep(i); }}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      i === currentStep ? 'bg-accent w-6' : 'bg-border w-2 hover:bg-fg-subtle'
                    }`}
                    aria-label={`Phase ${i + 1}: ${s.name}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <Card variant="elevated" padding="lg">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-10 h-10 rounded-lg bg-accent-bg border border-accent/30 flex items-center justify-center">
                  <Mono className="text-accent font-bold text-lg">{currentStep + 1}</Mono>
                </div>
                <div>
                  <Heading level={3} className="text-accent">{stepData.name}</Heading>
                  <Text color="muted" size="sm">Logical Phase {stepData.phase} of 5 · Single Clock Cycle</Text>
                </div>
              </div>

              <Text color="muted" className="mb-5">{stepData.description}</Text>

              <Separator className="my-4" />

              <div className="mb-4">
                <Heading level={4} className="mb-2 text-fg">Active State</Heading>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {Object.entries(stepData.registers).map(([reg, val]) => (
                    <div key={reg} className="flex items-center justify-between bg-bg border border-border p-2 rounded">
                      <Code className="text-accent text-xs">{reg.toUpperCase()}</Code>
                      <Mono className="text-xs">{typeof val === 'number' ? `0x${val.toString(16).toUpperCase().padStart(4, '0')}` : val}</Mono>
                    </div>
                  ))}
                </div>
              </div>

              <Separator className="my-4" />

              <div>
                <Heading level={4} className="mb-2 text-fg">RTL Signal Behavior</Heading>
                <Pre className="text-xs max-h-44 overflow-y-auto">{stepData.code}</Pre>
              </div>
            </Card>

            <Card variant="default" padding="md">
              <Heading level={4} className="mb-3">Signal Legend</Heading>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-1 rounded bg-gradient-to-r from-[#d4a843] to-[#4ec9b0]" />
                  <Text color="muted" size="xs">Data path — operands, results, addresses</Text>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-0 border-b-2 border-dashed border-[#d4a843]" />
                  <Text color="muted" size="xs">Control path — enables, ALU op, PC mux select</Text>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </Container>
    </section>
  );
};
