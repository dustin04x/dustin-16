import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, ContactShadows, Environment, useEnvironment } from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';
import * as THREE from 'three';
import { EffectComposer, RenderPass, UnrealBloomPass } from 'three-stdlib';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Heading, Text } from '../ui/Typography';
import { Button, Badge } from '../ui/Button';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icons';
import { CanvasWrapper } from '../ui/CanvasWrapper';
import { HeroScene } from '../../scenes/HeroScene';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const componentInfo: Record<string, { title: string; description: string; details: string[] }> = {
  cpu: {
    title: 'DUSTIN-16 CPU Package',
    description: 'The complete single-cycle 16-bit processor in a unified 144-pin PGA package.',
    details: [
      '16-bit word-addressed architecture',
      'Single-cycle execution (1 instruction/cycle)',
      '24 instructions across 7 categories (+ MOV alias)',
      'Separate instruction & data memories',
      '65,536 words per memory (128 KiB)',
      'v1.0.0 — Verified end-to-end',
    ],
  },
  die: {
    title: 'Silicon Die',
    description: 'The physical silicon floorplan containing all functional blocks.',
    details: [
      'ALU region (shared 16-bit adder + logical units)',
      'Register file (16 × 16-bit)',
      'Control unit (decode, branch, control)',
      'Program counter & fetch logic',
      'Metal interconnect layers',
    ],
  },
  registers: {
    title: 'Register File (16 × 16-bit)',
    description: 'Dual asynchronous read ports, single synchronous write port.',
    details: [
      'R0–R13: General purpose (R0 is writable)',
      'R14 (SP): Stack pointer (software convention)',
      'R15 (LR): Link register (CALL/RET)',
      'Two async read ports, one sync write port',
    ],
  },
  alu: {
    title: 'Arithmetic Logic Unit',
    description: 'Shared 16-bit adder for ADD/SUB, independent logical units.',
    details: [
      'Operations: ADD, SUB, AND, OR, XOR, NOT',
      'Single adder shared by ADD & SUB (A + ~B + 1)',
      'Flags: Z (zero), N (negative), C (carry), V (overflow)',
      'Flags updated only for ALU ops and ADDI',
    ],
  },
  imem: {
    title: 'Instruction Memory',
    description: '65,536 × 16-bit word-addressable memory, combinational read.',
    details: [
      'Zero-cycle read latency',
      'Initialized from $readmemh hex images',
      'PC drives word address directly',
      'Separate from data memory',
    ],
  },
  dmem: {
    title: 'Data Memory',
    description: '65,536 × 16-bit word-addressable memory with synchronous write.',
    details: [
      'Zero-cycle combinational read when enabled',
      'One-cycle synchronous write at rising edge',
      'LOAD/STORE: EA = base + sext(offset4)',
      'Reset does not clear contents',
    ],
  },
  control: {
    title: 'Control Unit & Decoder',
    description: 'Generates all control signals combinationally from the 16-bit instruction.',
    details: [
      'ALU operation & operand B selection',
      'Register write enable & 4-input writeback mux',
      'Data memory read/write enables',
      'Next-PC select (seq / branch / jump / ret)',
      'Flag update enable (ALU & ADDI only)',
    ],
  },
};

const PostProcessing: React.FC = () => {
  const { gl, scene, camera, size } = useThree();
  const composerRef = useMemo(() => new EffectComposer(gl), [gl]);

  useEffect(() => {
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(size.width, size.height), 0.75, 0.5, 0.85);
    const outputPass = new OutputPass();

    composerRef.addPass(renderPass);
    composerRef.addPass(bloomPass);
    composerRef.addPass(outputPass);

    return () => {
      renderPass.dispose();
      bloomPass.dispose();
      outputPass.dispose();
      composerRef.dispose();
    };
  }, [composerRef, scene, camera, size.width, size.height]);

  useFrame((_, delta) => {
    composerRef.render(delta);
  }, 1);

  return null;
};

export const Hero: React.FC = () => {
  const [exploded, setExploded] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [highlightedComponent, setHighlightedComponent] = useState<string | null>(null);
  const [selectedComponent, setSelectedComponent] = useState<string | null>(null);
  const [cameraPosition, setCameraPosition] = useState<[number, number, number]>([0, 3.2, 8.5]);
  const reducedMotion = useReducedMotion();

  const handleExplode = useCallback(() => {
    setExploded((prev) => !prev);
  }, []);

  const handleFlip = useCallback(() => {
    setFlipped((prev) => !prev);
  }, []);

  const handleResetView = useCallback(() => {
    setCameraPosition([0, 3.2, 8.5]);
    setSelectedComponent(null);
    setExploded(false);
    setFlipped(false);
  }, []);

  const handleComponentClick = useCallback((component: string) => {
    setSelectedComponent(component);
    const positions: Record<string, [number, number, number]> = {
      cpu: [0, 3.2, 8.5],
      die: [-3.2, 2.2, 4.5],
      registers: [-5.0, 2.8, 4.8],
      alu: [5.0, 2.4, 5.2],
      imem: [-5.2, 3.0, 2.5],
      dmem: [5.2, 3.0, 2.5],
      control: [0, 4.2, 3.8],
    };
    if (positions[component]) {
      setCameraPosition(positions[component]);
    }
  }, []);

  const handleComponentHover = useCallback(
    (component: string | null) => {
      setHighlightedComponent(component);
    },
    []
  );

  const info = selectedComponent ? componentInfo[selectedComponent] : null;

  const envMap = useEnvironment({ preset: 'studio' });

  return (
    <section
      id="hero"
      className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-b from-bg via-bg to-bg-elevated/50 pt-16"
    >
      <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left: 3D Canvas */}
          <div className="lg:col-span-7 relative rounded-2xl border border-border/60 bg-bg-elevated/30 overflow-hidden" style={{ height: '68vh', minHeight: '460px' }}>
            <CanvasWrapper>
              <Canvas
                camera={{ position: cameraPosition, fov: 45 }}
                gl={{
                  antialias: true,
                  alpha: true,
                  preserveDrawingBuffer: true,
                  powerPreference: 'high-performance',
                }}
                shadows
                onCreated={({ gl }) => {
                  gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
                  gl.shadowMap.type = THREE.PCFSoftShadowMap;
                  gl.outputColorSpace = THREE.SRGBColorSpace;
                  gl.toneMapping = THREE.ACESFilmicToneMapping;
                  gl.toneMappingExposure = 1.1;
                }}
              >
                <Environment
                  background={false}
                  preset="studio"
                  map={envMap}
                  environmentIntensity={1.0}
                  backgroundIntensity={0}
                />
                <PerspectiveCamera makeDefault fov={45} position={[0, 3.2, 8.5]} />
                <OrbitControls
                  enablePan={true}
                  enableZoom={true}
                  enableRotate={true}
                  minDistance={3}
                  maxDistance={20}
                  minPolarAngle={0}
                  maxPolarAngle={Math.PI / 1.8}
                  autoRotate={!exploded && !flipped && !reducedMotion}
                  autoRotateSpeed={0.35}
                  target={[0, 0.4, 0]}
                  enableDamping
                  dampingFactor={0.05}
                />
                <HeroScene
                  cameraPosition={cameraPosition}
                  exploded={exploded}
                  flipped={flipped}
                  onComponentHover={handleComponentHover}
                  onComponentClick={handleComponentClick}
                  highlightedComponent={highlightedComponent}
                />
                <ContactShadows
                  position={[0, -1.8, 0]}
                  opacity={0.35}
                  scale={12}
                  blur={2}
                  far={10}
                  resolution={1024}
                  color="#000000"
                />
                {!reducedMotion && <PostProcessing />}
              </Canvas>
            </CanvasWrapper>

            {/* Canvas controls overlay */}
            <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row items-center justify-between gap-3 pointer-events-none">
              <div className="pointer-events-auto flex items-center gap-2 flex-wrap">
                <Button
                  variant={exploded ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={handleExplode}
                  className="whitespace-nowrap"
                >
                  <Icon name={exploded ? 'cpu' : 'expand'} size={16} />
                  {exploded ? 'Assemble' : 'Explode'}
                </Button>
                <Button
                  variant={flipped ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={handleFlip}
                  className="whitespace-nowrap"
                >
                  <Icon name="rotateCw" size={16} />
                  {flipped ? 'Front View' : 'Flip 180°'}
                </Button>
                <Button variant="ghost" size="sm" onClick={handleResetView}>
                  <Icon name="reset" size={16} />
                  Reset
                </Button>
              </div>

              <div className="pointer-events-auto flex items-center gap-2 sm:ml-auto">
                <div className="bg-bg-elevated/90 backdrop-blur border border-border px-3 py-1.5 rounded-lg text-xs font-mono text-fg-muted">
                  {highlightedComponent
                    ? `Inspect: ${highlightedComponent.toUpperCase()}`
                    : exploded
                    ? 'Exploded View'
                    : flipped
                    ? 'PGA Pin Side'
                    : 'Drag to Rotate · Scroll to Zoom'}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Info Panel */}
          <div className="lg:col-span-5 space-y-6">
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.15 }}
            >
              <Heading level={1} className="mb-4">
                DUSTIN-16
                <br />
                <span className="text-accent font-normal">Interactive Processor</span>
              </Heading>
              <Text size="lg" color="muted" className="mb-6 max-w-xl">
                A complete 16-bit single-cycle RISC processor built from first principles. Explore the
                3D architecture, trace instruction execution, experiment with the ALU, and inspect
                end-to-end verification.
              </Text>

              <div className="flex flex-wrap gap-2 mb-6">
                <Badge variant="accent">v1.0.0</Badge>
                <Badge variant="success">Single-Cycle</Badge>
                <Badge variant="info">24 Instructions</Badge>
                <Badge variant="default">16 Registers</Badge>
                <Badge variant="warning">65,536 Words/Mem</Badge>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  size="lg"
                  onClick={() => document.getElementById('architecture')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  <Icon name="chevronDown" size={18} />
                  Explore Architecture
                </Button>
                <a href="https://github.com/dustin04x/dustin-16" target="_blank" rel="noopener noreferrer">
                  <Button variant="secondary" size="lg">
                    <Icon name="github" size={18} />
                    View on GitHub
                  </Button>
                </a>
              </div>
            </motion.div>

            {/* Component info panel */}
            <AnimatePresence mode="wait">
              {info ? (
                <motion.div
                  key={selectedComponent}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.25 }}
                  className="bg-bg-card border border-border rounded-xl p-5"
                >
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div>
                      <Heading level={3} className="text-accent">{info.title}</Heading>
                      <Text color="muted" size="sm">{info.description}</Text>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedComponent(null);
                        setCameraPosition([0, 3.2, 8.5]);
                      }}
                    >
                      <Icon name="x" size={16} />
                    </Button>
                  </div>
                  <ul className="space-y-1.5">
                    {info.details.map((detail, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-fg-muted">
                        <Icon name="check" size={14} className="text-accent flex-shrink-0" />
                        {detail}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              ) : (
                <motion.div
                  key="default"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-bg-card border border-border rounded-xl p-5"
                >
                  <Text color="muted" size="sm" className="mb-3">
                    Click <span className="text-accent font-medium">Explode</span> to separate the CPU
                    into its functional blocks, or <span className="text-accent font-medium">Flip 180°</span> to
                    inspect the 144-pin PGA substrate. Click any block to inspect it.
                  </Text>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-[#252525] border border-[#444]" />
                      <span className="text-fg-muted">Package / IHS</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-[#d4a843]" />
                      <span className="text-fg-muted">ALU / Shared Adder</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-[#4ec9b0]" />
                      <span className="text-fg-muted">Register File</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-[#dcdcaa]" />
                      <span className="text-fg-muted">Control & Decode</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-[#569cd6]" />
                      <span className="text-fg-muted">Instr Memory</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-[#c586c0]" />
                      <span className="text-fg-muted">Data Memory</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Verified Stats from README */}
            <div className="grid grid-cols-2 gap-4">
              <Card variant="elevated" padding="md">
                <Text color="subtle" size="xs" weight="medium" as="span">DIRECTED + RANDOM</Text>
                <Heading level={3} className="text-2xl font-mono text-accent mt-1">18 + 50</Heading>
                <Text color="muted" size="xs">Full-CPU RTL vs RefModel</Text>
              </Card>
              <Card variant="elevated" padding="md">
                <Text color="subtle" size="xs" weight="medium" as="span">UNIT + ISA CHECKS</Text>
                <Heading level={3} className="text-2xl font-mono text-accent mt-1">15,072+</Heading>
                <Text color="muted" size="xs">v1.0.0 make test-all</Text>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};