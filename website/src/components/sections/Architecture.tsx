import React, { useState, useRef, useMemo, useCallback } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { motion } from 'framer-motion';
import { Container } from '../ui/Container';
import { Heading, Text, Code } from '../ui/Typography';
import { Card, Separator } from '../ui/Card';
import { Button, Badge } from '../ui/Button';
import { Icon } from '../ui/Icons';
import { CanvasWrapper } from '../ui/CanvasWrapper';

interface ArchComponentDef {
  id: string;
  name: string;
  pos: [number, number, number];
  color: string;
  desc: string;
}

const components: ArchComponentDef[] = [
  { id: 'pc', name: 'Program Counter', pos: [0, 3, 0], color: '#ce9178', desc: '16-bit PC register with sync reset. Holds current instruction address.' },
  { id: 'imem', name: 'Instruction Memory', pos: [-4, 3, -2], color: '#569cd6', desc: '64K × 16-bit combinational read. PC drives address directly.' },
  { id: 'decoder', name: 'Instruction Decoder', pos: [-2, 1, 0], color: '#dcdcaa', desc: 'Extracts opcode, register fields, immediates. Classifies format.' },
  { id: 'immgen', name: 'Immediate Generator', pos: [-2, -1, 0], color: '#dcdcaa', desc: 'Sign/zero extends immediates: imm4, imm8, offset4, offset8.' },
  { id: 'regfile', name: 'Register File', pos: [-4, 1, 2], color: '#4ec9b0', desc: '16 × 16-bit, dual async read, single sync write. R0 writable.' },
  { id: 'alu', name: 'ALU', pos: [3, 1, 1], color: '#d4a843', desc: 'Shared 16-bit adder for ADD/SUB. Logical units. Z,N,C,V flags.' },
  { id: 'branch', name: 'Branch Unit', pos: [2, -1, 0], color: '#dcdcaa', desc: '9 conditions + JMP. Reads stored flags, outputs taken decision.' },
  { id: 'control', name: 'Control Unit', pos: [0, 1, -2], color: '#dcdcaa', desc: 'Generates all control signals from decoder + branch_taken.' },
  { id: 'status', name: 'Status Register', pos: [3, -1, 1], color: '#ce9178', desc: 'Captures Z,N,C,V from ALU on flag_update_enable rising edge.' },
  { id: 'dmem', name: 'Data Memory', pos: [4, 1, -2], color: '#c586c0', desc: '64K × 16-bit. Combinational read (if enabled), sync write.' },
  { id: 'nextpc', name: 'Next-PC Logic', pos: [0, 2, 1], color: '#ce9178', desc: 'Mux: sequential, branch (PC+offset), register jump, RET (R15).' },
];

const connections: Array<{ from: string; to: string; color: string }> = [
  { from: 'pc', to: 'imem', color: '#569cd6' },
  { from: 'imem', to: 'decoder', color: '#dcdcaa' },
  { from: 'decoder', to: 'regfile', color: '#4ec9b0' },
  { from: 'decoder', to: 'immgen', color: '#dcdcaa' },
  { from: 'decoder', to: 'branch', color: '#dcdcaa' },
  { from: 'decoder', to: 'control', color: '#dcdcaa' },
  { from: 'immgen', to: 'alu', color: '#d4a843' },
  { from: 'regfile', to: 'alu', color: '#4ec9b0' },
  { from: 'alu', to: 'regfile', color: '#d4a843' },
  { from: 'alu', to: 'status', color: '#ce9178' },
  { from: 'alu', to: 'dmem', color: '#c586c0' },
  { from: 'dmem', to: 'regfile', color: '#c586c0' },
  { from: 'branch', to: 'nextpc', color: '#dcdcaa' },
  { from: 'control', to: 'nextpc', color: '#dcdcaa' },
  { from: 'control', to: 'alu', color: '#d4a843' },
  { from: 'control', to: 'regfile', color: '#4ec9b0' },
  { from: 'control', to: 'dmem', color: '#c586c0' },
  { from: 'nextpc', to: 'pc', color: '#ce9178' },
  { from: 'regfile', to: 'nextpc', color: '#4ec9b0' },
];

const Component3D: React.FC<{
  component: ArchComponentDef;
  exploded: boolean;
  explosionFactorRef: React.MutableRefObject<number>;
  highlighted: string | null;
  selected: string | null;
  onClick: (id: string) => void;
  onHover: (id: string | null) => void;
}> = ({ component, exploded, explosionFactorRef, highlighted, selected, onClick, onHover }) => {
  const groupRef = useRef<THREE.Group>(null);
  const isHighlighted = highlighted === component.id;
  const isSelected = selected === component.id;

  useFrame(() => {
    if (!groupRef.current) return;
    const f = explosionFactorRef.current;
    const targetPos = exploded
      ? new THREE.Vector3(component.pos[0] * f, component.pos[1] * f, component.pos[2] * f)
      : new THREE.Vector3(0, 0, 0);
    groupRef.current.position.lerp(targetPos, 0.12);

    const s = isHighlighted ? 1.12 : isSelected ? 1.06 : 1;
    groupRef.current.scale.lerp(new THREE.Vector3(s, s, s), 0.15);
  });

  const renderGeometry = () => {
    switch (component.id) {
      case 'pc':
      case 'nextpc':
        return <boxGeometry args={[0.8, 0.5, 0.8]} />;
      case 'imem':
      case 'dmem':
        return <boxGeometry args={[1.5, 1.2, 1.5]} />;
      case 'decoder':
        return <boxGeometry args={[1.0, 0.6, 1.0]} />;
      case 'immgen':
        return <boxGeometry args={[0.8, 0.4, 0.8]} />;
      case 'regfile':
        return <boxGeometry args={[1.2, 1.0, 1.2]} />;
      case 'branch':
        return <boxGeometry args={[0.9, 0.5, 0.9]} />;
      case 'control':
        return <boxGeometry args={[1.2, 0.7, 1.2]} />;
      case 'status':
        return <boxGeometry args={[0.7, 0.4, 0.5]} />;
      default:
        return <boxGeometry args={[1.0, 0.6, 1.0]} />;
    }
  };

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onClick(component.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(component.id);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onHover(null);
      }}
    >
      <mesh castShadow receiveShadow>
        {renderGeometry()}
        <meshStandardMaterial
          color={component.color}
          metalness={0.5}
          roughness={0.4}
          emissive={isHighlighted || isSelected ? component.color : '#000000'}
          emissiveIntensity={isHighlighted ? 0.4 : isSelected ? 0.25 : 0}
          transparent
          opacity={isHighlighted ? 0.92 : 1}
        />
      </mesh>

      {component.id === 'alu' && (
        <mesh position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.4, 8]} />
          <meshStandardMaterial color="#dcdcaa" metalness={0.6} roughness={0.35} />
        </mesh>
      )}

      {(exploded || isSelected || isHighlighted) && (
        <Html position={[0, 0.95, 0]} center distanceFactor={10} className="pointer-events-none">
          <div
            className={`bg-bg-elevated/95 backdrop-blur border px-2 py-0.5 rounded text-[11px] font-mono whitespace-nowrap shadow-md ${
              isHighlighted || isSelected ? 'border-accent text-accent' : 'border-border/60 text-fg'
            }`}
          >
            {component.name}
          </div>
        </Html>
      )}
    </group>
  );
};

const DataPathLineItem: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  highlighted: boolean;
  index: number;
}> = ({ from, to, color, highlighted, index }) => {
  const particleRef = useRef<THREE.Mesh>(null);

  const { linePoints, curve } = useMemo(() => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const mid = new THREE.Vector3(
      (from[0] + to[0]) / 2,
      Math.max(from[1], to[1]) + 0.35,
      (from[2] + to[2]) / 2
    );
    const c = new THREE.CatmullRomCurve3([start, mid, end]);
    const pts = c.getPoints(24).map((p) => [p.x, p.y, p.z] as [number, number, number]);
    return { linePoints: pts, curve: c };
  }, [from, to]);

  useFrame(({ clock }) => {
    if (particleRef.current) {
      const t = (clock.getElapsedTime() * 0.45 + index * 0.11) % 1;
      particleRef.current.position.copy(curve.getPoint(t));
    }
  });

  return (
    <group>
      <Line
        points={linePoints}
        color={color}
        lineWidth={highlighted ? 2.5 : 1.2}
        transparent
        opacity={highlighted ? 0.95 : 0.4}
      />
      <mesh ref={particleRef}>
        <sphereGeometry args={[highlighted ? 0.055 : 0.035, 6, 6]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
};

const DataPathLines: React.FC<{
  exploded: boolean;
  selectedComponent: string | null;
}> = ({ exploded, selectedComponent }) => {
  if (!exploded) return null;

  const getPos = (id: string): [number, number, number] => {
    const comp = components.find((c) => c.id === id);
    return comp ? comp.pos : [0, 0, 0];
  };

  return (
    <group>
      {connections.map((conn, i) => {
        const isRelated =
          selectedComponent !== null && (conn.from === selectedComponent || conn.to === selectedComponent);
        return (
          <DataPathLineItem
            key={i}
            from={getPos(conn.from)}
            to={getPos(conn.to)}
            color={conn.color}
            highlighted={isRelated}
            index={i}
          />
        );
      })}
    </group>
  );
};

const ArchitectureScene: React.FC<{
  exploded: boolean;
  highlightedComponent: string | null;
  selectedComponent: string | null;
  onComponentClick: (id: string) => void;
  onComponentHover: (id: string | null) => void;
  cameraPosition: [number, number, number];
}> = ({
  exploded,
  highlightedComponent,
  selectedComponent,
  onComponentClick,
  onComponentHover,
  cameraPosition,
}) => {
  const { camera } = useThree();
  const explosionFactorRef = useRef(0);

  useFrame((_, delta) => {
    const target = exploded ? 1 : 0;
    explosionFactorRef.current += (target - explosionFactorRef.current) * Math.min(delta, 0.05) * 5;
    camera.position.lerp(new THREE.Vector3(...cameraPosition), 0.05);
  });

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 15, 10]} intensity={1.5} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <directionalLight position={[-5, 10, -5]} intensity={0.6} />
      <hemisphereLight color="#fff8e8" groundColor="#1a1a2e" intensity={0.4} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#0a0a0a" metalness={0.1} roughness={0.9} />
      </mesh>
      <gridHelper args={[40, 40, '#222222', '#141414']} position={[0, -1.99, 0]} />

      <DataPathLines exploded={exploded} selectedComponent={selectedComponent} />

      {components.map((comp) => (
        <Component3D
          key={comp.id}
          component={comp}
          exploded={exploded}
          explosionFactorRef={explosionFactorRef}
          highlighted={highlightedComponent}
          selected={selectedComponent}
          onClick={onComponentClick}
          onHover={onComponentHover}
        />
      ))}
    </>
  );
};

const componentDetails: Record<
  string,
  { title: string; rtlFile: string; description: string; details: string[]; signals: { name: string; desc: string }[] }
> = {
  pc: {
    title: 'Program Counter (PC)',
    rtlFile: 'rtl/control/program_counter.sv',
    description: '16-bit register holding the word address of the currently executing instruction.',
    details: [
      'Synchronous active-high reset to 0x0000',
      'Write enable gates updates (held by HALT/illegal)',
      'Next-PC selected by control unit (4 modes)',
      'Natural 16-bit wraparound at 0xFFFF',
    ],
    signals: [
      { name: 'pc_next_sel', desc: '2-bit: 00=seq, 01=branch, 10=jump, 11=ret' },
      { name: 'branch_offset_sext', desc: 'Sign-extended 8-bit branch offset' },
      { name: 'reg_jump_target', desc: 'Register value for JMP_R/CALL' },
      { name: 'ret_target', desc: 'R15 value for RET' },
    ],
  },
  imem: {
    title: 'Instruction Memory',
    rtlFile: 'rtl/memory/instruction_memory.sv',
    description: '65,536 × 16-bit word-addressable memory with zero-cycle combinational read.',
    details: [
      'Address = PC (word index, not byte)',
      'Initialized from $readmemh hex images',
      'No write port (read-only program image)',
      'ROM/BRAM inference under SYNTHESIS macro',
    ],
    signals: [
      { name: 'addr[15:0]', desc: 'Word address from PC' },
      { name: 'data_out[15:0]', desc: 'Instruction word at addr' },
    ],
  },
  decoder: {
    title: 'Instruction Decoder',
    rtlFile: 'rtl/control/instruction_decoder.sv',
    description: 'Combinational decode of 16-bit instruction into fields and classification signals.',
    details: [
      'Extracts all format fields (R, I, I\', M, B, S)',
      'Classifies: is_alu_op, is_memory_op, is_branch_op, is_control_op',
      'Individual instruction decodes (is_add, is_load, is_call, etc.)',
      'Error detection: illegal opcode, reserved branch cond, reserved subop',
    ],
    signals: [
      { name: 'opcode[3:0]', desc: 'Primary opcode (bits 15:12)' },
      { name: 'rd/rs1/rs2[3:0]', desc: 'Register fields' },
      { name: 'imm4/imm8/offset4/offset8', desc: 'Immediate fields' },
      { name: 'branch_cond[3:0]', desc: 'Branch condition field' },
      { name: 'special_subop[3:0]', desc: 'SPECIAL sub-opcode' },
    ],
  },
  immgen: {
    title: 'Immediate Generator',
    rtlFile: 'rtl/control/immediate_generator.sv',
    description: 'Four-mode sign/zero extension for all immediate types.',
    details: [
      'sel=00: sign-extend imm4 (ADDI, range -8..+7)',
      'sel=01: zero-extend imm8 (MOVI, range 0..255)',
      'sel=10: sign-extend offset4 (LOAD/STORE, range -8..+7)',
      'sel=11: sign-extend offset8 (BRANCH, range -128..+127)',
    ],
    signals: [
      { name: 'sel[1:0]', desc: 'Extension mode select' },
      { name: 'extended[15:0]', desc: '16-bit extended immediate' },
      { name: 'is_valid', desc: 'Asserted for valid sel values' },
    ],
  },
  regfile: {
    title: 'Register File (16 × 16-bit)',
    rtlFile: 'rtl/registers/register_file_16bit.sv',
    description: 'Dual asynchronous read ports, single synchronous write port. All registers writable.',
    details: [
      'R0 writable (not hardwired zero)',
      'R14 = SP, R15 = LR by software convention',
      'Read during write returns old value (single-cycle safe)',
      'Reset clears all 16 registers to 0',
    ],
    signals: [
      { name: 'read_addr_a/b[3:0]', desc: 'Async read port addresses' },
      { name: 'read_data_a/b[15:0]', desc: 'Async read port data' },
      { name: 'write_addr[3:0]', desc: 'Sync write address (rd or R15)' },
      { name: 'write_data[15:0]', desc: 'Sync write data (ALU/imm/mem/PC+1)' },
      { name: 'write_enable', desc: 'Write qualifier' },
    ],
  },
  alu: {
    title: 'ALU (16-bit)',
    rtlFile: 'rtl/alu/alu_16bit.sv',
    description: 'Single shared 16-bit adder for ADD/SUB. Independent logical units. Four flags.',
    details: [
      'ADD/SUB share one dustin16_adder_16bit instance',
      'SUB = A + ~B + 1 (carry_in = 1)',
      'AND/OR/XOR/NOT use independent gates, no adder',
      'Flags: Z, N, C, V — reserved ops give deterministic zero',
    ],
    signals: [
      { name: 'a/b[15:0]', desc: 'Operands' },
      { name: 'alu_op[2:0]', desc: '000=ADD, 001=SUB, 010=AND, 011=OR, 100=XOR, 101=NOT' },
      { name: 'result[15:0]', desc: 'Operation result' },
      { name: 'zero/negative/carry_out/overflow', desc: 'Condition flags' },
    ],
  },
  branch: {
    title: 'Branch Unit',
    rtlFile: 'rtl/control/branch_unit.sv',
    description: 'Evaluates 9 branch conditions against stored flags. Reserved conditions never taken.',
    details: [
      'Conditions: BEQ, BNE, BMI, BPL, BCS, BCC, BVS, BVC, JMP',
      'Reserved (1001-1111): taken=0, is_valid=0',
      'Reads stored flags from status register',
      'Purely combinational',
    ],
    signals: [
      { name: 'cond[3:0]', desc: 'Condition selector' },
      { name: 'zero/negative/carry_out/overflow', desc: 'Input flags from status register' },
      { name: 'taken', desc: 'Branch decision output' },
      { name: 'is_valid', desc: 'Low for reserved conditions' },
    ],
  },
  control: {
    title: 'Control Unit',
    rtlFile: 'rtl/control/control_unit.sv',
    description: 'Combinational generation of all datapath and memory control signals.',
    details: [
      'Maps each instruction to ALU op, reg write, mem access, PC select',
      'reg_write_data_sel: 00=ALU, 01=imm, 10=mem, 11=PC+1',
      'link_write_enable asserts for CALL (writes R15)',
      'flag_update_enable for ALU/ADDI only',
    ],
    signals: [
      { name: 'reg_write_enable/addr/data_sel', desc: 'Register writeback control' },
      { name: 'alu_op/operand_b_sel', desc: 'ALU operation and operand mux' },
      { name: 'mem_read_enable/write_enable', desc: 'Data memory access' },
      { name: 'pc_next_sel[1:0]', desc: 'Next-PC source select' },
      { name: 'halt/illegal_instruction', desc: 'Terminal conditions' },
    ],
  },
  status: {
    title: 'Status Register (Z, N, C, V)',
    rtlFile: 'rtl/core/status_register.sv',
    description: 'Captures ALU flags on rising edge when flag_update_enable=1.',
    details: [
      'Updated only for: ADD, SUB, AND, OR, XOR, NOT, ADDI',
      'MOVI, LOAD, STORE, branches, control leave flags unchanged',
      'Branches read stored flags (previous instruction)',
      'Reset clears all four flags',
    ],
    signals: [
      { name: 'zero_in/negative_in/carry_in/overflow_in', desc: 'Flags from ALU' },
      { name: 'write_enable', desc: 'flag_update_enable from control' },
      { name: 'zero_out/negative_out/carry_out/overflow_out', desc: 'Stored flags to branch unit' },
    ],
  },
  dmem: {
    title: 'Data Memory',
    rtlFile: 'rtl/memory/data_memory.sv',
    description: '65,536 × 16-bit word-addressable memory. Combinational read (if enabled), sync write.',
    details: [
      'Effective address = ALU result (base + sext(offset4))',
      'LOAD: reads combo, writes rd at edge',
      'STORE: presents addr/data, commits at edge',
      'Reset does NOT clear memory contents',
    ],
    signals: [
      { name: 'read_enable', desc: 'Qualifies read_data output' },
      { name: 'write_enable', desc: 'Write request (STORE)' },
      { name: 'addr[15:0]', desc: 'Effective word address' },
      { name: 'write_data[15:0]', desc: 'STORE source register' },
      { name: 'read_data[15:0]', desc: 'Memory word at addr (or 0)' },
    ],
  },
  nextpc: {
    title: 'Next-PC Selection',
    rtlFile: 'rtl/control/next_pc.sv',
    description: 'Combinational mux selecting next PC from 4 sources. Instantiates PC incrementer internally.',
    details: [
      'PC_SEQ (00): PC + 1 (sequential)',
      'PC_BRANCH (01): PC + sext(offset8) (taken branch)',
      'PC_JUMP (10): Register value (JMP_R, CALL target)',
      'PC_RET (11): R15 value (RET)',
      'Unknown sel defaults to sequential',
    ],
    signals: [
      { name: 'current_pc[15:0]', desc: 'Current PC value' },
      { name: 'pc_next_sel[1:0]', desc: 'Selection from control unit' },
      { name: 'branch_offset_sext[15:0]', desc: 'Sign-extended branch offset' },
      { name: 'reg_jump_target[15:0]', desc: 'Register jump target' },
      { name: 'ret_target[15:0]', desc: 'R15 return target' },
      { name: 'next_pc[15:0]', desc: 'Selected next PC' },
    ],
  },
};

export const Architecture: React.FC = () => {
  const [exploded, setExploded] = useState(true);
  const [highlightedComponent, setHighlightedComponent] = useState<string | null>(null);
  const [selectedComponent, setSelectedComponent] = useState<string | null>(null);
  const [cameraPosition, setCameraPosition] = useState<[number, number, number]>([0, 3.5, 11]);

  const handleExplode = useCallback(() => {
    setExploded((prev) => !prev);
  }, []);

  const handleComponentClick = useCallback((id: string) => {
    setSelectedComponent(id);
    setExploded(true);
    const comp = components.find((c) => c.id === id);
    if (comp) {
      const [x, y, z] = comp.pos;
      setCameraPosition([x * 0.7, y * 0.7 + 2.5, z * 0.7 + 7]);
    }
  }, []);

  const handleComponentHover = useCallback((id: string | null) => {
    setHighlightedComponent(id);
  }, []);

  const handleResetView = useCallback(() => {
    setCameraPosition([0, 3.5, 11]);
    setSelectedComponent(null);
    setExploded(true);
  }, []);

  const detail = selectedComponent ? componentDetails[selectedComponent] : null;

  return (
    <section id="architecture" className="py-20 lg:py-32 bg-bg-elevated">
      <Container size="xl">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="mb-12"
        >
          <Heading level={2} className="mb-4">Architecture Explorer</Heading>
          <Text size="lg" color="muted" className="max-w-3xl">
            Explore the 11 implemented RTL blocks of DUSTIN-16 in 3D. Select any component to focus
            the camera, highlight its incoming and outgoing connections, and inspect its SystemVerilog interface.
          </Text>
        </motion.div>

        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 relative rounded-2xl border border-border/60 bg-bg/50 overflow-hidden" style={{ height: '65vh', minHeight: '460px' }}>
            <CanvasWrapper>
              <Canvas
                camera={{ position: cameraPosition, fov: 45 }}
                gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
                shadows
              >
                <PerspectiveCamera makeDefault fov={45} position={[0, 3.5, 11]} />
                <OrbitControls
                  enablePan={true}
                  enableZoom={true}
                  enableRotate={true}
                  minDistance={4}
                  maxDistance={25}
                  target={[0, 1, 0]}
                />
                <ArchitectureScene
                  exploded={exploded}
                  highlightedComponent={highlightedComponent}
                  selectedComponent={selectedComponent}
                  onComponentClick={handleComponentClick}
                  onComponentHover={handleComponentHover}
                  cameraPosition={cameraPosition}
                />
              </Canvas>
            </CanvasWrapper>

            <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row items-center justify-between gap-4 pointer-events-none">
              <div className="pointer-events-auto flex items-center gap-2 flex-wrap">
                <Button variant={exploded ? 'secondary' : 'primary'} size="sm" onClick={handleExplode}>
                  <Icon name={exploded ? 'cpu' : 'expand'} size={16} />
                  {exploded ? 'Collapse' : 'Explode'}
                </Button>
                <Button variant="ghost" size="sm" onClick={handleResetView}>
                  <Icon name="reset" size={16} />
                  Reset View
                </Button>
              </div>

              <div className="pointer-events-auto flex items-center gap-2 sm:ml-auto flex-wrap">
                <Badge variant={exploded ? 'accent' : 'default'} size="sm">
                  {exploded ? 'Exploded' : 'Collapsed'}
                </Badge>
                <Badge variant="info" size="sm">11 RTL Blocks</Badge>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <Card variant="elevated" padding="lg">
              {detail ? (
                <>
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div>
                      <Heading level={3} className="text-accent mb-1">{detail.title}</Heading>
                      <Code className="text-xs text-fg-subtle">{detail.rtlFile}</Code>
                      <Text color="muted" size="sm" className="mt-2">{detail.description}</Text>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedComponent(null);
                        setCameraPosition([0, 3.5, 11]);
                      }}
                    >
                      <Icon name="x" size={16} />
                    </Button>
                  </div>

                  <div className="mb-5">
                    <Heading level={4} className="mb-2 text-fg">Key Details</Heading>
                    <ul className="space-y-1.5">
                      {detail.details.map((d, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm text-fg-muted">
                          <Icon name="check" size={14} className="text-accent/80 flex-shrink-0" />
                          {d}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Separator className="my-4" />

                  <div>
                    <Heading level={4} className="mb-2 text-fg">Interface Signals</Heading>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {detail.signals.map((s, i) => (
                        <div key={i} className="bg-bg border border-border rounded p-2.5">
                          <Code className="text-accent text-xs">{s.name}</Code>
                          <Text color="muted" size="xs" className="mt-1">{s.desc}</Text>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <Heading level={3} className="mb-2">Select a Component</Heading>
                  <Text color="muted" size="sm" className="mb-5">
                    Click any component in the 3D view or below to inspect its RTL module, signals, and connections.
                  </Text>
                  <div className="grid grid-cols-2 gap-2">
                    {components.map((c) => (
                      <Button
                        key={c.id}
                        variant="ghost"
                        size="sm"
                        className="justify-start h-auto px-3 py-2 text-left"
                        onClick={() => handleComponentClick(c.id)}
                      >
                        <div className="w-3 h-3 rounded flex-shrink-0" style={{ background: c.color }} />
                        <span className="truncate">{c.name}</span>
                      </Button>
                    ))}
                  </div>
                </>
              )}
            </Card>
          </div>
        </div>
      </Container>
    </section>
  );
};
