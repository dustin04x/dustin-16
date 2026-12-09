import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { Line, Text } from '@react-three/drei';

export interface HeroSceneProps {
  cameraPosition: [number, number, number];
  exploded: boolean;
  flipped: boolean;
  onComponentHover?: (component: string | null, event: ThreeEvent<PointerEvent> | null) => void;
  onComponentClick?: (component: string) => void;
  highlightedComponent: string | null;
  children?: React.ReactNode;
}

interface InteractivePartProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  exploded?: boolean;
  explosionFactor: React.MutableRefObject<number>;
  onClick?: () => void;
  onPointerOver?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: () => void;
  highlighted?: boolean;
  children?: React.ReactNode;
}

const CPUCase: React.FC<InteractivePartProps> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  onClick,
  onPointerOver,
  onPointerOut,
  exploded = false,
  explosionFactor,
  highlighted = false,
  children,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const pinsRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (!pinsRef.current) return;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 12; col++) {
        const x = -1.925 + col * 0.35;
        const z = -1.925 + row * 0.35;
        dummy.position.set(x, -0.88, z);
        dummy.updateMatrix();
        pinsRef.current.setMatrixAt(idx++, dummy.matrix);
      }
    }
    pinsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame(() => {
    const f = explosionFactor.current;
    if (groupRef.current) {
      groupRef.current.position.set(
        position[0] + (exploded ? -0.4 * f : 0),
        position[1] + (exploded ? -1.1 * f : 0),
        position[2]
      );
    }
    if (lidRef.current) {
      lidRef.current.position.y = exploded ? 2.4 * f : 0;
    }
  });

  return (
    <group
      ref={groupRef}
      rotation={rotation}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onPointerOver?.(e);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onPointerOut?.();
      }}
    >
      {/* Main ceramic/organic substrate package body */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[4.5, 0.9, 4.5]} />
        <meshStandardMaterial
          color="#171717"
          metalness={0.75}
          roughness={0.28}
          emissive={highlighted ? '#d4a843' : '#000000'}
          emissiveIntensity={highlighted ? 0.12 : 0}
        />
      </mesh>

      {/* Gold-plated package corner alignment mark */}
      <mesh position={[-1.95, 0.46, 1.95]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.12, 3]} />
        <meshStandardMaterial color="#d4a843" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Top lid + IHS (separates vertically when exploded) */}
      <group ref={lidRef}>
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.2, 0.24, 4.2]} />
          <meshStandardMaterial color="#252525" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* Integrated Heat Spreader (IHS) */}
        <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.65, 1.85, 0.16, 32]} />
          <meshStandardMaterial color="#b8b2a6" metalness={0.88} roughness={0.18} />
        </mesh>

        {/* DUSTIN-16 engraved branding */}
        <Text
          position={[0, 0.84, 0.15]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.34}
          color="#d4a843"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.08}
        >
          DUSTIN-16
        </Text>
        <Text
          position={[0, 0.84, -0.35]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.14}
          color="#6e6e68"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.1}
        >
          16-BIT RISC · ISA v0.1 · v1.0.0
        </Text>
      </group>

      {/* Pin Grid Array baseplate */}
      <mesh position={[0, -0.58, 0]} receiveShadow>
        <boxGeometry args={[4.4, 0.26, 4.4]} />
        <meshStandardMaterial color="#121212" metalness={0.5} roughness={0.5} />
      </mesh>

      {/* 12x12 = 144 Gold PGA Pins (visible during flip!) */}
      <instancedMesh ref={pinsRef} args={[undefined, undefined, 144]} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 0.34, 8]} />
        <meshStandardMaterial color="#d4a843" metalness={0.9} roughness={0.2} />
      </instancedMesh>

      {children}
    </group>
  );
};

const CPUDie: React.FC<InteractivePartProps> = ({
  position = [0, 0.45, 0],
  exploded = false,
  explosionFactor,
  onClick,
  onPointerOver,
  onPointerOut,
  highlighted = false,
  children,
}) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const f = explosionFactor.current;
    if (groupRef.current) {
      groupRef.current.position.set(
        position[0] + (exploded ? -2.6 * f : 0),
        position[1] + (exploded ? 0.9 * f : 0),
        position[2] + (exploded ? -1.6 * f : 0)
      );
    }
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onPointerOver?.(e);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onPointerOut?.();
      }}
    >
      <mesh castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.28, 2.6]} />
        <meshStandardMaterial
          color="#0d1117"
          metalness={0.3}
          roughness={0.65}
          emissive={highlighted ? '#4ec9b0' : '#000000'}
          emissiveIntensity={highlighted ? 0.2 : 0}
        />
      </mesh>

      {/* Metal interconnect layer */}
      <mesh position={[0, 0.15, 0]} castShadow>
        <boxGeometry args={[2.4, 0.02, 2.4]} />
        <meshStandardMaterial color="#3a3a3a" metalness={0.9} roughness={0.15} transparent opacity={0.75} />
      </mesh>

      {/* Die floorplan blocks */}
      <group position={[0, 0.17, 0]}>
        <mesh position={[-0.7, 0.01, 0.55]} castShadow>
          <boxGeometry args={[0.75, 0.04, 0.9]} />
          <meshStandardMaterial color="#d4a843" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0.7, 0.01, 0.55]} castShadow>
          <boxGeometry args={[0.9, 0.04, 0.9]} />
          <meshStandardMaterial color="#4ec9b0" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0.3, 0.01, -0.7]} castShadow>
          <boxGeometry args={[1.2, 0.04, 0.65]} />
          <meshStandardMaterial color="#dcdcaa" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[-0.8, 0.01, -0.7]} castShadow>
          <boxGeometry args={[0.65, 0.04, 0.55]} />
          <meshStandardMaterial color="#ce9178" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>

      {children}
    </group>
  );
};

const RegisterFile3D: React.FC<InteractivePartProps> = ({
  position = [0, 0.5, 0],
  exploded = false,
  explosionFactor,
  onClick,
  onPointerOver,
  onPointerOut,
  highlighted = false,
  children,
}) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const f = explosionFactor.current;
    if (groupRef.current) {
      groupRef.current.position.set(
        position[0] + (exploded ? -3.6 * f : 0),
        position[1] + (exploded ? 1.5 * f : 0),
        position[2] + (exploded ? 0.6 * f : 0)
      );
    }
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onPointerOver?.(e);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onPointerOut?.();
      }}
    >
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.8, 1.0, 1.8]} />
        <meshStandardMaterial
          color="#1a1a1a"
          metalness={0.35}
          roughness={0.65}
          emissive={highlighted ? '#4ec9b0' : '#000000'}
          emissiveIntensity={highlighted ? 0.2 : 0}
        />
      </mesh>

      {Array.from({ length: 16 }, (_, i) => {
        const row = Math.floor(i / 4);
        const col = i % 4;
        const isSpecial = i === 14 || i === 15;
        return (
          <mesh key={i} position={[-0.57 + col * 0.38, 0.05, -0.57 + row * 0.38]} castShadow>
            <boxGeometry args={[0.28, 0.92, 0.28]} />
            <meshStandardMaterial
              color={isSpecial ? '#d4a843' : '#2d4a45'}
              metalness={0.4}
              roughness={0.5}
              emissive={isSpecial ? '#d4a843' : '#4ec9b0'}
              emissiveIntensity={isSpecial ? 0.2 : 0.05}
            />
          </mesh>
        );
      })}

      <Text position={[0, 0.56, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.18} color="#4ec9b0" anchorX="center" anchorY="middle">
        REG FILE 16x16
      </Text>

      {children}
    </group>
  );
};

const ALU3D: React.FC<InteractivePartProps> = ({
  position = [0, 0.5, 0],
  exploded = false,
  explosionFactor,
  onClick,
  onPointerOver,
  onPointerOut,
  highlighted = false,
  children,
}) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const f = explosionFactor.current;
    if (groupRef.current) {
      groupRef.current.position.set(
        position[0] + (exploded ? 3.6 * f : 0),
        position[1] + (exploded ? 1.0 * f : 0),
        position[2] + (exploded ? 1.8 * f : 0)
      );
    }
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onPointerOver?.(e);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onPointerOut?.();
      }}
    >
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.9, 1.6]} />
        <meshStandardMaterial
          color="#1a1a1a"
          metalness={0.35}
          roughness={0.65}
          emissive={highlighted ? '#d4a843' : '#000000'}
          emissiveIntensity={highlighted ? 0.25 : 0}
        />
      </mesh>

      <mesh position={[0, 0.15, 0]} castShadow>
        <boxGeometry args={[0.85, 0.4, 0.85]} />
        <meshStandardMaterial color="#d4a843" metalness={0.7} roughness={0.3} emissive="#d4a843" emissiveIntensity={0.2} />
      </mesh>

      <mesh position={[-0.52, 0.12, -0.52]} castShadow>
        <boxGeometry args={[0.35, 0.3, 0.35]} />
        <meshStandardMaterial color="#4ec9b0" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0.52, 0.12, -0.52]} castShadow>
        <boxGeometry args={[0.35, 0.3, 0.35]} />
        <meshStandardMaterial color="#4ec9b0" metalness={0.6} roughness={0.4} />
      </mesh>

      <mesh position={[0, 0.52, 0]} castShadow>
        <boxGeometry args={[0.6, 0.12, 0.28]} />
        <meshStandardMaterial color="#ce9178" metalness={0.6} roughness={0.4} emissive="#ce9178" emissiveIntensity={0.2} />
      </mesh>

      <Text position={[0, 0.6, 0.5]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.18} color="#d4a843" anchorX="center" anchorY="middle">
        ALU + ADDER
      </Text>

      {children}
    </group>
  );
};

const Memory3D: React.FC<InteractivePartProps & { type: 'instruction' | 'data' }> = ({
  position = [0, 0.5, 0],
  type,
  exploded = false,
  explosionFactor,
  onClick,
  onPointerOver,
  onPointerOut,
  highlighted = false,
  children,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const offsetX = type === 'instruction' ? -3.6 : 3.6;

  useFrame(() => {
    const f = explosionFactor.current;
    if (groupRef.current) {
      groupRef.current.position.set(
        position[0] + (exploded ? offsetX * f : 0),
        position[1] + (exploded ? 1.5 * f : 0),
        position[2] + (exploded ? -2.2 * f : 0)
      );
    }
  });

  const palette =
    type === 'instruction'
      ? { body: '#16202c', accent: '#569cd6', label: 'INSTR MEM' }
      : { body: '#23182c', accent: '#c586c0', label: 'DATA MEM' };

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onPointerOver?.(e);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onPointerOut?.();
      }}
    >
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.8, 1.2, 1.8]} />
        <meshStandardMaterial
          color={palette.body}
          metalness={0.3}
          roughness={0.7}
          emissive={highlighted ? palette.accent : '#000000'}
          emissiveIntensity={highlighted ? 0.25 : 0}
        />
      </mesh>

      <mesh position={[-1.0, 0, 0]} castShadow>
        <boxGeometry args={[0.12, 0.85, 0.12]} />
        <meshStandardMaterial color={palette.accent} metalness={0.7} roughness={0.3} emissive={palette.accent} emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[1.0, 0, 0]} castShadow>
        <boxGeometry args={[0.12, 0.85, 0.12]} />
        <meshStandardMaterial color={palette.accent} metalness={0.7} roughness={0.3} emissive={palette.accent} emissiveIntensity={0.25} />
      </mesh>

      <Text position={[0, 0.63, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.2} color={palette.accent} anchorX="center" anchorY="middle">
        {palette.label}
      </Text>

      {children}
    </group>
  );
};

const ControlUnit3D: React.FC<InteractivePartProps> = ({
  position = [0, 0.5, 0],
  exploded = false,
  explosionFactor,
  onClick,
  onPointerOver,
  onPointerOut,
  highlighted = false,
  children,
}) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const f = explosionFactor.current;
    if (groupRef.current) {
      groupRef.current.position.set(
        position[0],
        position[1] + (exploded ? 2.4 * f : 0),
        position[2] + (exploded ? -2.4 * f : 0)
      );
    }
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onPointerOver?.(e);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onPointerOut?.();
      }}
    >
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.75, 1.4]} />
        <meshStandardMaterial
          color="#1d1d18"
          metalness={0.35}
          roughness={0.65}
          emissive={highlighted ? '#dcdcaa' : '#000000'}
          emissiveIntensity={highlighted ? 0.2 : 0}
        />
      </mesh>

      <mesh position={[-0.35, 0.15, 0]} castShadow>
        <boxGeometry args={[0.45, 0.3, 0.8]} />
        <meshStandardMaterial color="#dcdcaa" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0.35, 0.15, 0]} castShadow>
        <boxGeometry args={[0.45, 0.3, 0.8]} />
        <meshStandardMaterial color="#dcdcaa" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[0.9, 0.12, 0.45]} />
        <meshStandardMaterial color="#d4a843" metalness={0.7} roughness={0.3} emissive="#d4a843" emissiveIntensity={0.25} />
      </mesh>

      <Text position={[0, 0.54, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.16} color="#dcdcaa" anchorX="center" anchorY="middle">
        CONTROL
      </Text>

      {children}
    </group>
  );
};

interface SignalPathItemProps {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  dashed?: boolean;
  index: number;
}

const SignalPath: React.FC<SignalPathItemProps> = ({ from, to, color, dashed = false, index }) => {
  const particleRef = useRef<THREE.Mesh>(null);

  const { linePoints, curve, endQuat } = useMemo(() => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const mid = new THREE.Vector3(
      (from[0] + to[0]) / 2,
      Math.max(from[1], to[1]) + 0.6,
      (from[2] + to[2]) / 2
    );
    const c = new THREE.CatmullRomCurve3([start, mid, end]);
    const pts = c.getPoints(36);
    const tangent = c.getTangent(1).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
    return {
      linePoints: pts.map((p) => [p.x, p.y, p.z] as [number, number, number]),
      curve: c,
      endQuat: quat,
    };
  }, [from, to]);

  useFrame(({ clock }) => {
    if (particleRef.current) {
      const t = (clock.getElapsedTime() * 0.35 + index * 0.13) % 1;
      const pos = curve.getPoint(t);
      particleRef.current.position.copy(pos);
    }
  });

  return (
    <group>
      <Line
        points={linePoints}
        color={color}
        lineWidth={dashed ? 1.5 : 2.5}
        dashed={dashed}
        dashScale={dashed ? 2 : 1}
        transparent
        opacity={0.7}
      />
      <mesh ref={particleRef}>
        <sphereGeometry args={[0.07, 10, 10]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={to} quaternion={endQuat}>
        <coneGeometry args={[0.08, 0.22, 8]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
};

const SignalPaths: React.FC<{ visible: boolean }> = ({ visible }) => {
  if (!visible) return null;

  const paths: Array<{ from: [number, number, number]; to: [number, number, number]; color: string; dashed?: boolean }> = [
    { from: [-2.6, 1.35, -1.6], to: [-3.6, 2.0, -2.2], color: '#569cd6' },
    { from: [-3.6, 2.0, -2.2], to: [0, 2.9, -2.4], color: '#dcdcaa' },
    { from: [0, 2.9, -2.4], to: [-3.6, 2.0, 0.6], color: '#4ec9b0' },
    { from: [-3.6, 2.0, 0.6], to: [3.6, 1.5, 1.8], color: '#d4a843' },
    { from: [3.6, 1.5, 1.8], to: [-3.6, 2.0, 0.6], color: '#ce9178' },
    { from: [3.6, 1.5, 1.8], to: [3.6, 2.0, -2.2], color: '#c586c0' },
    { from: [0, 2.9, -2.4], to: [3.6, 1.5, 1.8], color: '#d4a843', dashed: true },
    { from: [0, 2.9, -2.4], to: [3.6, 2.0, -2.2], color: '#d4a843', dashed: true },
  ];

  return (
    <group>
      {paths.map((p, i) => (
        <SignalPath key={i} from={p.from} to={p.to} color={p.color} dashed={p.dashed} index={i} />
      ))}
    </group>
  );
};

export const HeroScene: React.FC<HeroSceneProps> = ({
  cameraPosition,
  exploded,
  flipped,
  onComponentHover,
  onComponentClick,
  highlightedComponent,
}) => {
  const { camera } = useThree();
  const rootGroupRef = useRef<THREE.Group>(null);
  const explosionFactorRef = useRef(0);
  const flipAngleRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetFactor = exploded ? 1 : 0;
    explosionFactorRef.current += (targetFactor - explosionFactorRef.current) * dt * 5;

    const targetFlip = flipped ? Math.PI : 0;
    flipAngleRef.current += (targetFlip - flipAngleRef.current) * dt * 4;

    if (rootGroupRef.current) {
      rootGroupRef.current.rotation.z = flipAngleRef.current;
    }

    camera.position.lerp(new THREE.Vector3(...cameraPosition), 0.06);
  });

  return (
    <>
      <ambientLight intensity={0.45} color="#ffffff" />
      <directionalLight
        position={[10, 15, 10]}
        intensity={2}
        color="#fff8e8"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={50}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-bias={-0.001}
      />
      <directionalLight position={[-6, 10, -6]} intensity={0.8} color="#e8f0ff" />
      <hemisphereLight color="#fff8e8" groundColor="#1a1a2e" intensity={0.5} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.0, 0]} receiveShadow>
        <planeGeometry args={[50, 50]} />
        <meshStandardMaterial color="#0a0a0a" metalness={0.1} roughness={0.9} />
      </mesh>
      <gridHelper args={[50, 50, '#222222', '#141414']} position={[0, -1.99, 0]} />

      <group ref={rootGroupRef}>
        <CPUCase
          onClick={() => onComponentClick?.('cpu')}
          onPointerOver={(e) => onComponentHover?.('cpu', e)}
          onPointerOut={() => onComponentHover?.(null, null)}
          exploded={exploded}
          explosionFactor={explosionFactorRef}
          highlighted={highlightedComponent === 'cpu'}
        />

        {exploded && (
          <>
            <CPUDie
              exploded
              explosionFactor={explosionFactorRef}
              onClick={() => onComponentClick?.('die')}
              onPointerOver={(e) => onComponentHover?.('die', e)}
              onPointerOut={() => onComponentHover?.(null, null)}
              highlighted={highlightedComponent === 'die'}
            />
            <RegisterFile3D
              exploded
              explosionFactor={explosionFactorRef}
              onClick={() => onComponentClick?.('registers')}
              onPointerOver={(e) => onComponentHover?.('registers', e)}
              onPointerOut={() => onComponentHover?.(null, null)}
              highlighted={highlightedComponent === 'registers'}
            />
            <ALU3D
              exploded
              explosionFactor={explosionFactorRef}
              onClick={() => onComponentClick?.('alu')}
              onPointerOver={(e) => onComponentHover?.('alu', e)}
              onPointerOut={() => onComponentHover?.(null, null)}
              highlighted={highlightedComponent === 'alu'}
            />
            <Memory3D
              type="instruction"
              exploded
              explosionFactor={explosionFactorRef}
              onClick={() => onComponentClick?.('imem')}
              onPointerOver={(e) => onComponentHover?.('imem', e)}
              onPointerOut={() => onComponentHover?.(null, null)}
              highlighted={highlightedComponent === 'imem'}
            />
            <Memory3D
              type="data"
              exploded
              explosionFactor={explosionFactorRef}
              onClick={() => onComponentClick?.('dmem')}
              onPointerOver={(e) => onComponentHover?.('dmem', e)}
              onPointerOut={() => onComponentHover?.(null, null)}
              highlighted={highlightedComponent === 'dmem'}
            />
            <ControlUnit3D
              exploded
              explosionFactor={explosionFactorRef}
              onClick={() => onComponentClick?.('control')}
              onPointerOver={(e) => onComponentHover?.('control', e)}
              onPointerOut={() => onComponentHover?.(null, null)}
              highlighted={highlightedComponent === 'control'}
            />
            <SignalPaths visible={exploded} />
          </>
        )}
      </group>
    </>
  );
};
