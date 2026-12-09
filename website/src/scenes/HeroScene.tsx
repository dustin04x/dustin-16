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

const createProceduralTexture = (
  width: number,
  height: number,
  generator: (x: number, y: number) => THREE.Color
): THREE.DataTexture => {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const color = generator(x / width, y / height);
      const idx = (y * width + x) * 4;
      data[idx] = Math.floor(color.r * 255);
      data[idx + 1] = Math.floor(color.g * 255);
      data[idx + 2] = Math.floor(color.b * 255);
      data[idx + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.needsUpdate = true;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

const CeramicTexture: React.FC<{ scale?: number }> = ({ scale = 1 }) => {
  const textureRef = useRef<THREE.DataTexture>();
  useEffect(() => {
    const tex = createProceduralTexture(512, 512, (x, y) => {
      const noise = (Math.sin(x * 80) * Math.cos(y * 60) + Math.sin(x * 120 + y * 100)) * 0.5;
      const grain = (Math.random() - 0.5) * 0.02;
      const base = 0.08 + noise * 0.03 + grain;
      return new THREE.Color(base, base * 0.98, base * 0.95);
    });
    tex.repeat.set(scale, scale);
    textureRef.current = tex;
  }, [scale]);
  return null;
};

const SiliconTexture: React.FC<{ scale?: number }> = ({ scale = 1 }) => {
  const textureRef = useRef<THREE.DataTexture>();
  useEffect(() => {
    const tex = createProceduralTexture(512, 512, (x, y) => {
      const gridX = Math.floor(x * 16);
      const gridY = Math.floor(y * 16);
      const isGridLine = (gridX % 4 === 0) || (gridY % 4 === 0);
      const noise = (Math.sin(x * 200) * Math.cos(y * 180) + Math.sin(x * 300 + y * 250)) * 0.3;
      const base = isGridLine ? 0.05 : 0.12;
      const variation = noise * 0.04;
      return new THREE.Color(base + variation, base * 0.9 + variation, base * 0.8 + variation);
    });
    tex.repeat.set(scale, scale);
    textureRef.current = tex;
  }, [scale]);
  return null;
};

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
  const pinMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const bodyMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const lidMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const ihsMatRef = useRef<THREE.MeshPhysicalMaterial>(null);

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
    pinsRef.current.count = 144;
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
    if (bodyMatRef.current) {
      const targetEmissive = highlighted ? 0.35 : 0;
      bodyMatRef.current.emissiveIntensity += (targetEmissive - bodyMatRef.current.emissiveIntensity) * 0.1;
    }
    if (lidMatRef.current) {
      const targetEmissive = highlighted ? 0.25 : 0;
      lidMatRef.current.emissiveIntensity += (targetEmissive - lidMatRef.current.emissiveIntensity) * 0.1;
    }
    if (ihsMatRef.current) {
      const targetEmissive = highlighted ? 0.2 : 0;
      ihsMatRef.current.emissiveIntensity += (targetEmissive - ihsMatRef.current.emissiveIntensity) * 0.1;
    }
    if (pinMatRef.current) {
      const targetEmissive = highlighted ? 0.4 : 0;
      pinMatRef.current.emissiveIntensity += (targetEmissive - pinMatRef.current.emissiveIntensity) * 0.1;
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
      <CeramicTexture scale={2} />
      {/* Main ceramic/organic substrate package body */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[4.5, 0.9, 4.5]} />
        <meshPhysicalMaterial
          ref={bodyMatRef}
          color="#0f0f0f"
          metalness={0.15}
          roughness={0.85}
          clearcoat={0.3}
          clearcoatRoughness={0.2}
          emissive="#d4a843"
          emissiveIntensity={0}
          transmission={0}
          thickness={0.5}
        />
      </mesh>

      {/* Gold-plated package corner alignment mark */}
      <mesh position={[-1.95, 0.46, 1.95]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.12, 3]} />
        <meshPhysicalMaterial color="#d4a843" metalness={0.95} roughness={0.1} clearcoat={0.5} clearcoatRoughness={0.1} />
      </mesh>

      {/* Top lid + IHS (separates vertically when exploded) */}
      <group ref={lidRef}>
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.2, 0.24, 4.2]} />
          <meshPhysicalMaterial
            ref={lidMatRef}
            color="#1a1a1a"
            metalness={0.25}
            roughness={0.75}
            clearcoat={0.2}
            clearcoatRoughness={0.3}
            emissive="#d4a843"
            emissiveIntensity={0}
          />
        </mesh>

        {/* Integrated Heat Spreader (IHS) */}
        <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.65, 1.85, 0.16, 32]} />
          <meshPhysicalMaterial
            ref={ihsMatRef}
            color="#c8c2b8"
            metalness={0.9}
            roughness={0.12}
            clearcoat={0.8}
            clearcoatRoughness={0.05}
            emissive="#d4a843"
            emissiveIntensity={0}
          />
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
          color="#8a8a82"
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
        <meshPhysicalMaterial color="#0d0d0d" metalness={0.1} roughness={0.9} />
      </mesh>

      {/* 12x12 = 144 Gold PGA Pins (visible during flip!) */}
      <instancedMesh ref={pinsRef} args={[undefined, undefined, 144]} castShadow receiveShadow>
        <cylinderGeometry args={[0.045, 0.045, 0.34, 10]} />
        <meshPhysicalMaterial
          ref={pinMatRef}
          color="#d4a843"
          metalness={0.98}
          roughness={0.08}
          clearcoat={1.0}
          clearcoatRoughness={0.02}
          emissive="#d4a843"
          emissiveIntensity={0}
        />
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
  const dieMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const metalLayerRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const blockMatsRef = useRef<THREE.MeshPhysicalMaterial[]>([]);

  useFrame(() => {
    const f = explosionFactor.current;
    if (groupRef.current) {
      groupRef.current.position.set(
        position[0] + (exploded ? -2.6 * f : 0),
        position[1] + (exploded ? 0.9 * f : 0),
        position[2] + (exploded ? -1.6 * f : 0)
      );
    }
    if (dieMatRef.current) {
      const targetEmissive = highlighted ? 0.4 : 0;
      dieMatRef.current.emissiveIntensity += (targetEmissive - dieMatRef.current.emissiveIntensity) * 0.1;
    }
    if (metalLayerRef.current) {
      const targetEmissive = highlighted ? 0.3 : 0;
      metalLayerRef.current.emissiveIntensity += (targetEmissive - metalLayerRef.current.emissiveIntensity) * 0.1;
    }
    blockMatsRef.current.forEach((mat) => {
      if (mat) {
        const targetEmissive = highlighted ? 0.35 : 0;
        mat.emissiveIntensity += (targetEmissive - mat.emissiveIntensity) * 0.1;
      }
    });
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
      <SiliconTexture scale={3} />
      {/* Silicon substrate */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.28, 2.6]} />
        <meshPhysicalMaterial
          ref={dieMatRef}
          color="#0a0d12"
          metalness={0.05}
          roughness={0.9}
          emissive="#4ec9b0"
          emissiveIntensity={0}
          transmission={0.05}
          thickness={0.1}
          ior={1.5}
        />
      </mesh>

      {/* Metal interconnect layer - M1 */}
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 0.02, 2.4]} />
        <meshPhysicalMaterial
          ref={metalLayerRef}
          color="#4a4a4a"
          metalness={0.95}
          roughness={0.1}
          clearcoat={0.5}
          clearcoatRoughness={0.1}
          transparent
          opacity={0.85}
          emissive="#4ec9b0"
          emissiveIntensity={0}
        />
      </mesh>

      {/* Die floorplan blocks with premium materials */}
      <group position={[0, 0.17, 0]}>
        {/* ALU Block - Gold */}
        <mesh position={[-0.7, 0.01, 0.55]} castShadow receiveShadow>
          <boxGeometry args={[0.75, 0.04, 0.9]} />
          <meshPhysicalMaterial
            ref={(el) => { if (el) blockMatsRef.current[0] = el; }}
            color="#d4a843"
            metalness={0.7}
            roughness={0.3}
            clearcoat={0.4}
            clearcoatRoughness={0.2}
            emissive="#d4a843"
            emissiveIntensity={0}
          />
        </mesh>
        {/* Register File - Teal */}
        <mesh position={[0.7, 0.01, 0.55]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 0.04, 0.9]} />
          <meshPhysicalMaterial
            ref={(el) => { if (el) blockMatsRef.current[1] = el; }}
            color="#4ec9b0"
            metalness={0.65}
            roughness={0.35}
            clearcoat={0.3}
            clearcoatRoughness={0.25}
            emissive="#4ec9b0"
            emissiveIntensity={0}
          />
        </mesh>
        {/* Instruction Memory - Blue */}
        <mesh position={[0.3, 0.01, -0.7]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 0.04, 0.65]} />
          <meshPhysicalMaterial
            ref={(el) => { if (el) blockMatsRef.current[2] = el; }}
            color="#569cd6"
            metalness={0.6}
            roughness={0.4}
            clearcoat={0.3}
            clearcoatRoughness={0.25}
            emissive="#569cd6"
            emissiveIntensity={0}
          />
        </mesh>
        {/* Control Unit - Yellow */}
        <mesh position={[-0.8, 0.01, -0.7]} castShadow receiveShadow>
          <boxGeometry args={[0.65, 0.04, 0.55]} />
          <meshPhysicalMaterial
            ref={(el) => { if (el) blockMatsRef.current[3] = el; }}
            color="#dcdcaa"
            metalness={0.6}
            roughness={0.4}
            clearcoat={0.3}
            clearcoatRoughness={0.25}
            emissive="#dcdcaa"
            emissiveIntensity={0}
          />
        </mesh>
        {/* Data Memory - Purple */}
        <mesh position={[0.1, 0.01, -1.1]} castShadow receiveShadow>
          <boxGeometry args={[0.8, 0.04, 0.5]} />
          <meshPhysicalMaterial
            ref={(el) => { if (el) blockMatsRef.current[4] = el; }}
            color="#c586c0"
            metalness={0.6}
            roughness={0.4}
            clearcoat={0.3}
            clearcoatRoughness={0.25}
            emissive="#c586c0"
            emissiveIntensity={0}
          />
        </mesh>
      </group>

      {/* Micro-solder bumps on die edge */}
      <group position={[0, 0.16, 0]}>
        {Array.from({ length: 32 }, (_, i) => {
          const angle = (i / 32) * Math.PI * 2;
          const radius = 1.45;
          return (
            <mesh key={i} position={[Math.cos(angle) * radius, 0.01, Math.sin(angle) * radius]} castShadow>
              <sphereGeometry args={[0.025, 6, 6]} />
              <meshPhysicalMaterial color="#d4a843" metalness={0.95} roughness={0.1} clearcoat={1} clearcoatRoughness={0.05} />
            </mesh>
          );
        })}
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
  const bodyMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const regMatsRef = useRef<THREE.MeshPhysicalMaterial[]>([]);

  useFrame(() => {
    const f = explosionFactor.current;
    if (groupRef.current) {
      groupRef.current.position.set(
        position[0] + (exploded ? -3.6 * f : 0),
        position[1] + (exploded ? 1.5 * f : 0),
        position[2] + (exploded ? 0.6 * f : 0)
      );
    }
    if (bodyMatRef.current) {
      const targetEmissive = highlighted ? 0.35 : 0;
      bodyMatRef.current.emissiveIntensity += (targetEmissive - bodyMatRef.current.emissiveIntensity) * 0.1;
    }
    regMatsRef.current.forEach((mat) => {
      if (mat) {
        const targetEmissive = highlighted ? 0.3 : 0;
        mat.emissiveIntensity += (targetEmissive - mat.emissiveIntensity) * 0.1;
      }
    });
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
        <meshPhysicalMaterial
          ref={bodyMatRef}
          color="#121212"
          metalness={0.2}
          roughness={0.8}
          clearcoat={0.2}
          clearcoatRoughness={0.3}
          emissive="#4ec9b0"
          emissiveIntensity={0}
        />
      </mesh>

      {Array.from({ length: 16 }, (_, i) => {
        const row = Math.floor(i / 4);
        const col = i % 4;
        const isSpecial = i === 14 || i === 15;
        return (
          <mesh key={i} position={[-0.57 + col * 0.38, 0.05, -0.57 + row * 0.38]} castShadow receiveShadow>
            <boxGeometry args={[0.28, 0.92, 0.28]} />
            <meshPhysicalMaterial
              ref={(el) => { if (el) regMatsRef.current[i] = el; }}
              color={isSpecial ? '#d4a843' : '#1a3a35'}
              metalness={isSpecial ? 0.7 : 0.35}
              roughness={isSpecial ? 0.25 : 0.5}
              clearcoat={isSpecial ? 0.5 : 0.3}
              clearcoatRoughness={isSpecial ? 0.15 : 0.25}
              emissive={isSpecial ? '#d4a843' : '#4ec9b0'}
              emissiveIntensity={0}
            />
          </mesh>
        );
      })}

      <Text position={[0, 0.56, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.18} color="#4ec9b0" anchorX="center" anchorY="middle">
        REG FILE 16x16
      </Text>

      {/* Read/Write port indicators */}
      <group position={[-1.0, 0.5, 0]}>
        <mesh position={[-0.15, 0, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.15, 8]} />
          <meshPhysicalMaterial color="#569cd6" metalness={0.9} roughness={0.1} emissive="#569cd6" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0.15, 0, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.15, 8]} />
          <meshPhysicalMaterial color="#569cd6" metalness={0.9} roughness={0.1} emissive="#569cd6" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0, 0.1, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 0.12, 8]} />
          <meshPhysicalMaterial color="#d4a843" metalness={0.9} roughness={0.1} emissive="#d4a843" emissiveIntensity={0.5} />
        </mesh>
        <Text position={[0, -0.2, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.1} color="#888" anchorX="center" anchorY="middle">
          R/W PORTS
        </Text>
      </group>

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
  const bodyMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const adderMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const logicMatsRef = useRef<THREE.MeshPhysicalMaterial[]>([]);
  const flagMatRef = useRef<THREE.MeshPhysicalMaterial>(null);

  useFrame(() => {
    const f = explosionFactor.current;
    if (groupRef.current) {
      groupRef.current.position.set(
        position[0] + (exploded ? 3.6 * f : 0),
        position[1] + (exploded ? 1.0 * f : 0),
        position[2] + (exploded ? 1.8 * f : 0)
      );
    }
    if (bodyMatRef.current) {
      const targetEmissive = highlighted ? 0.35 : 0;
      bodyMatRef.current.emissiveIntensity += (targetEmissive - bodyMatRef.current.emissiveIntensity) * 0.1;
    }
    if (adderMatRef.current) {
      const targetEmissive = highlighted ? 0.4 : 0.2;
      adderMatRef.current.emissiveIntensity += (targetEmissive - adderMatRef.current.emissiveIntensity) * 0.1;
    }
    if (flagMatRef.current) {
      const targetEmissive = highlighted ? 0.35 : 0.25;
      flagMatRef.current.emissiveIntensity += (targetEmissive - flagMatRef.current.emissiveIntensity) * 0.1;
    }
    logicMatsRef.current.forEach((mat) => {
      if (mat) {
        const targetEmissive = highlighted ? 0.3 : 0;
        mat.emissiveIntensity += (targetEmissive - mat.emissiveIntensity) * 0.1;
      }
    });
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
        <meshPhysicalMaterial
          ref={bodyMatRef}
          color="#121212"
          metalness={0.2}
          roughness={0.8}
          clearcoat={0.2}
          clearcoatRoughness={0.3}
          emissive="#d4a843"
          emissiveIntensity={0}
        />
      </mesh>

      {/* Shared 16-bit Adder - the heart of the ALU */}
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.85, 0.4, 0.85]} />
        <meshPhysicalMaterial
          ref={adderMatRef}
          color="#d4a843"
          metalness={0.85}
          roughness={0.15}
          clearcoat={0.8}
          clearcoatRoughness={0.05}
          emissive="#d4a843"
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Logical Units - AND/OR/XOR/NOT */}
      <mesh position={[-0.52, 0.12, -0.52]} castShadow receiveShadow>
        <boxGeometry args={[0.35, 0.3, 0.35]} />
        <meshPhysicalMaterial
          ref={(el) => { if (el) logicMatsRef.current[0] = el; }}
          color="#4ec9b0"
          metalness={0.7}
          roughness={0.25}
          clearcoat={0.5}
          clearcoatRoughness={0.15}
          emissive="#4ec9b0"
          emissiveIntensity={0}
        />
      </mesh>
      <mesh position={[0.52, 0.12, -0.52]} castShadow receiveShadow>
        <boxGeometry args={[0.35, 0.3, 0.35]} />
        <meshPhysicalMaterial
          ref={(el) => { if (el) logicMatsRef.current[1] = el; }}
          color="#4ec9b0"
          metalness={0.7}
          roughness={0.25}
          clearcoat={0.5}
          clearcoatRoughness={0.15}
          emissive="#4ec9b0"
          emissiveIntensity={0}
        />
      </mesh>

      {/* Flag Register - Z, N, C, V */}
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.6, 0.12, 0.28]} />
        <meshPhysicalMaterial
          ref={flagMatRef}
          color="#ce9178"
          metalness={0.75}
          roughness={0.2}
          clearcoat={0.6}
          clearcoatRoughness={0.1}
          emissive="#ce9178"
          emissiveIntensity={0.25}
        />
      </mesh>

      <Text position={[0, 0.6, 0.5]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.18} color="#d4a843" anchorX="center" anchorY="middle">
        ALU + ADDER
      </Text>

      {/* Operand labels */}
      <Text position={[-0.7, 0.5, -0.7]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.08} color="#888" anchorX="center" anchorY="middle">
        OP A
      </Text>
      <Text position={[0.7, 0.5, -0.7]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.08} color="#888" anchorX="center" anchorY="middle">
        OP B
      </Text>
      <Text position={[0, 0.5, 0.7]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.08} color="#888" anchorX="center" anchorY="middle">
        RESULT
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
  const bodyMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const addrMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const dataMatRef = useRef<THREE.MeshPhysicalMaterial>(null);

  const offsetX = type === 'instruction' ? -3.6 : 3.6;
  const palette =
    type === 'instruction'
      ? { body: '#0d151e', accent: '#569cd6', label: 'INSTR MEM', glow: '#569cd6', portColor: '#569cd6' }
      : { body: '#1a0d1e', accent: '#c586c0', label: 'DATA MEM', glow: '#c586c0', portColor: '#d4a843' };

  useFrame(() => {
    const f = explosionFactor.current;
    if (groupRef.current) {
      groupRef.current.position.set(
        position[0] + (exploded ? offsetX * f : 0),
        position[1] + (exploded ? 1.5 * f : 0),
        position[2] + (exploded ? -2.2 * f : 0)
      );
    }
    if (bodyMatRef.current) {
      const targetEmissive = highlighted ? 0.35 : 0;
      bodyMatRef.current.emissiveIntensity += (targetEmissive - bodyMatRef.current.emissiveIntensity) * 0.1;
    }
    if (addrMatRef.current) {
      const targetEmissive = highlighted ? 0.4 : 0.25;
      addrMatRef.current.emissiveIntensity += (targetEmissive - addrMatRef.current.emissiveIntensity) * 0.1;
    }
    if (dataMatRef.current) {
      const targetEmissive = highlighted ? 0.4 : 0.25;
      dataMatRef.current.emissiveIntensity += (targetEmissive - dataMatRef.current.emissiveIntensity) * 0.1;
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
        <boxGeometry args={[1.8, 1.2, 1.8]} />
        <meshPhysicalMaterial
          ref={bodyMatRef}
          color={palette.body}
          metalness={0.15}
          roughness={0.85}
          clearcoat={0.2}
          clearcoatRoughness={0.3}
          emissive={palette.glow}
          emissiveIntensity={0}
        />
      </mesh>

      {/* Address decoder column */}
      <mesh position={[-1.0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.12, 0.85, 0.12]} />
        <meshPhysicalMaterial
          ref={addrMatRef}
          color={palette.accent}
          metalness={0.85}
          roughness={0.15}
          clearcoat={0.7}
          clearcoatRoughness={0.08}
          emissive={palette.accent}
          emissiveIntensity={0.25}
        />
      </mesh>

      {/* Data bus column */}
      <mesh position={[1.0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.12, 0.85, 0.12]} />
        <meshPhysicalMaterial
          ref={dataMatRef}
          color={palette.accent}
          metalness={0.85}
          roughness={0.15}
          clearcoat={0.7}
          clearcoatRoughness={0.08}
          emissive={palette.accent}
          emissiveIntensity={0.25}
        />
      </mesh>

      {/* Memory array indicator - tiny squares */}
      <group position={[0, 0, 0.7]}>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position={[-0.3 + (i % 4) * 0.2, 0.35 - Math.floor(i / 4) * 0.2, 0]} castShadow>
            <boxGeometry args={[0.15, 0.15, 0.02]} />
            <meshPhysicalMaterial color={palette.accent} metalness={0.6} roughness={0.4} emissive={palette.accent} emissiveIntensity={0.15} transparent opacity={0.7} />
          </mesh>
        ))}
      </group>

      <Text position={[0, 0.63, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.2} color={palette.accent} anchorX="center" anchorY="middle">
        {palette.label}
      </Text>

      {/* Port labels */}
      <Text position={[-1.0, 0.7, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.08} color={palette.portColor} anchorX="center" anchorY="middle">
        ADDR
      </Text>
      <Text position={[1.0, 0.7, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.08} color={palette.portColor} anchorX="center" anchorY="middle">
        DATA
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
  const bodyMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const decodeMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const branchMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const muxMatRef = useRef<THREE.MeshPhysicalMaterial>(null);

  useFrame(() => {
    const f = explosionFactor.current;
    if (groupRef.current) {
      groupRef.current.position.set(
        position[0],
        position[1] + (exploded ? 2.4 * f : 0),
        position[2] + (exploded ? -2.4 * f : 0)
      );
    }
    if (bodyMatRef.current) {
      const targetEmissive = highlighted ? 0.35 : 0;
      bodyMatRef.current.emissiveIntensity += (targetEmissive - bodyMatRef.current.emissiveIntensity) * 0.1;
    }
    [decodeMatRef, branchMatRef, muxMatRef].forEach((ref) => {
      if (ref.current) {
        const targetEmissive = highlighted ? 0.3 : 0;
        ref.current.emissiveIntensity += (targetEmissive - ref.current.emissiveIntensity) * 0.1;
      }
    });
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
        <meshPhysicalMaterial
          ref={bodyMatRef}
          color="#121212"
          metalness={0.2}
          roughness={0.8}
          clearcoat={0.2}
          clearcoatRoughness={0.3}
          emissive="#dcdcaa"
          emissiveIntensity={0}
        />
      </mesh>

      {/* Instruction Decode PLA */}
      <mesh position={[-0.35, 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.45, 0.3, 0.8]} />
        <meshPhysicalMaterial
          ref={decodeMatRef}
          color="#dcdcaa"
          metalness={0.7}
          roughness={0.25}
          clearcoat={0.5}
          clearcoatRoughness={0.15}
          emissive="#dcdcaa"
          emissiveIntensity={0}
        />
      </mesh>

      {/* Branch Unit */}
      <mesh position={[0.35, 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.45, 0.3, 0.8]} />
        <meshPhysicalMaterial
          ref={branchMatRef}
          color="#dcdcaa"
          metalness={0.7}
          roughness={0.25}
          clearcoat={0.5}
          clearcoatRoughness={0.15}
          emissive="#dcdcaa"
          emissiveIntensity={0}
        />
      </mesh>

      {/* Writeback Mux */}
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.12, 0.45]} />
        <meshPhysicalMaterial
          ref={muxMatRef}
          color="#d4a843"
          metalness={0.8}
          roughness={0.18}
          clearcoat={0.7}
          clearcoatRoughness={0.08}
          emissive="#d4a843"
          emissiveIntensity={0.25}
        />
      </mesh>

      <Text position={[0, 0.54, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.16} color="#dcdcaa" anchorX="center" anchorY="middle">
        CONTROL
      </Text>

      {/* Decode / Branch labels */}
      <Text position={[-0.35, 0.4, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.08} color="#888" anchorX="center" anchorY="middle">
        DECODE
      </Text>
      <Text position={[0.35, 0.4, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.08} color="#888" anchorX="center" anchorY="middle">
        BRANCH
      </Text>
      <Text position={[0, 0.55, 0.5]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.08} color="#888" anchorX="center" anchorY="middle">
        WB MUX
      </Text>

      {children}
    </group>
  );
};

interface ParticleSystemProps {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  count?: number;
  size?: number;
  speed?: number;
}

const ParticleSignalPath: React.FC<ParticleSystemProps> = ({ from, to, color, count = 20, size = 0.06, speed = 0.5 }) => {
  const pointsRef = useRef<THREE.BufferGeometry>();
  const materialRef = useRef<THREE.PointsMaterial>();
  const particlesRef = useRef<THREE.Points>();
  const progressRef = useRef<number[]>([]);
  const offsetsRef = useRef<number[]>([]);

  useEffect(() => {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);

    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const mid = new THREE.Vector3(
      (from[0] + to[0]) / 2,
      Math.max(from[1], to[1]) + 0.8,
      (from[2] + to[2]) / 2
    );
    const curve = new THREE.CatmullRomCurve3([start, mid, end]);

    for (let i = 0; i < count; i++) {
      progressRef.current[i] = i / count;
      offsetsRef.current[i] = Math.random() * 0.1;
      const pos = curve.getPoint(progressRef.current[i]);
      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y;
      positions[i * 3 + 2] = pos.z;
      sizes[i] = size * (0.5 + Math.random() * 0.5);
      alphas[i] = 0.3 + Math.random() * 0.4;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));

    const material = new THREE.PointsMaterial({
      color: new THREE.Color(color),
      size: size,
      transparent: true,
      opacity: 1,
      vertexColors: false,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(geometry, material);
    pointsRef.current = geometry;
    materialRef.current = material;
    particlesRef.current = particles;

    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [from, to, color, count, size]);

  useFrame(({ clock }) => {
    if (!pointsRef.current || !particlesRef.current) return;

    const positions = pointsRef.current.getAttribute('position');
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const mid = new THREE.Vector3(
      (from[0] + to[0]) / 2,
      Math.max(from[1], to[1]) + 0.8,
      (from[2] + to[2]) / 2
    );
    const curve = new THREE.CatmullRomCurve3([start, mid, end]);
    const elapsed = clock.getElapsedTime() * speed;

    for (let i = 0; i < count; i++) {
      const t = (progressRef.current[i] + elapsed * 0.15 + offsetsRef.current[i]) % 1;
      const pos = curve.getPoint(t);
      positions.setXYZ(i, pos.x, pos.y, pos.z);
    }
    positions.needsUpdate = true;

    if (materialRef.current) {
      materialRef.current.size = size * (1 + Math.sin(elapsed * 3) * 0.2);
    }
  });

  if (!particlesRef.current) return null;

  return <primitive object={particlesRef.current} />;
};

const SignalPathLine: React.FC<{ from: [number, number, number]; to: [number, number, number]; color: string; dashed?: boolean }> = ({
  from,
  to,
  color,
  dashed = false,
}) => {
  const { linePoints } = useMemo(() => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const mid = new THREE.Vector3(
      (from[0] + to[0]) / 2,
      Math.max(from[1], to[1]) + 0.8,
      (from[2] + to[2]) / 2
    );
    const c = new THREE.CatmullRomCurve3([start, mid, end]);
    const pts = c.getPoints(48);
    return {
      linePoints: pts.map((p) => [p.x, p.y, p.z] as [number, number, number]),
    };
  }, [from, to]);

  return (
    <group>
      <Line
        points={linePoints}
        color={color}
        lineWidth={dashed ? 1.5 : 3}
        dashed={dashed}
        dashScale={dashed ? 3 : 1}
        dashOffset={0}
        transparent
        opacity={dashed ? 0.4 : 0.7}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
      <ParticleSignalPath from={from} to={to} color={color} count={15} size={0.08} speed={0.6} />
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
        <SignalPathLine key={i} from={p.from} to={p.to} color={p.color} dashed={p.dashed} />
      ))}
    </group>
  );
};

const AmbientParticles: React.FC<{ exploded: boolean }> = ({ exploded }) => {
  const pointsRef = useRef<THREE.BufferGeometry>();
  const materialRef = useRef<THREE.PointsMaterial>();
  const particlesRef = useRef<THREE.Points>();
  const count = 500;

  useEffect(() => {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const radius = 2 + Math.random() * 6;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) + 1;
      positions[i * 3 + 2] = radius * Math.cos(phi);
      sizes[i] = 0.01 + Math.random() * 0.02;
      alphas[i] = 0.1 + Math.random() * 0.2;
      velocities[i * 3] = (Math.random() - 0.5) * 0.0005;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.0005;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.0005;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));
    geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));

    const material = new THREE.PointsMaterial({
      color: 0xd4a843,
      size: 0.02,
      transparent: true,
      opacity: 1,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(geometry, material);
    pointsRef.current = geometry;
    materialRef.current = material;
    particlesRef.current = particles;

    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, []);

  useFrame(({ clock }) => {
    if (!pointsRef.current || !particlesRef.current) return;
    if (!exploded) return;

    const positions = pointsRef.current.getAttribute('position');
    const velocities = pointsRef.current.getAttribute('velocity');
    const elapsed = clock.getElapsedTime();

    for (let i = 0; i < count; i++) {
      positions.setX(i, positions.getX(i) + velocities.getX(i));
      positions.setY(i, positions.getY(i) + velocities.getY(i) + Math.sin(elapsed + i) * 0.0001);
      positions.setZ(i, positions.getZ(i) + velocities.getZ(i));

      const dist = Math.sqrt(positions.getX(i) ** 2 + (positions.getY(i) - 1) ** 2 + positions.getZ(i) ** 2);
      if (dist > 8) {
        const radius = 2 + Math.random() * 4;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions.setX(i, radius * Math.sin(phi) * Math.cos(theta));
        positions.setY(i, radius * Math.sin(phi) * Math.sin(theta) + 1);
        positions.setZ(i, radius * Math.cos(phi));
      }
    }
    positions.needsUpdate = true;
  });

  if (!particlesRef.current) return null;

  return <primitive object={particlesRef.current} />;
};

const StudioLights: React.FC = () => {
  return (
    <>
      {/* Key Light - Warm, main illumination */}
      <directionalLight
        position={[8, 12, 6]}
        intensity={3.5}
        color="#fff8e8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={30}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
        shadow-radius={3}
      />
      {/* Fill Light - Cool, softer */}
      <directionalLight
        position={[-6, 8, -8]}
        intensity={1.2}
        color="#e8f0ff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={30}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0003}
        shadow-radius={2}
      />
      {/* Rim Light - Edge definition */}
      <directionalLight
        position={[0, -4, -10]}
        intensity={1.8}
        color="#fffbe8"
        castShadow
      />
      {/* Top Accent - Subtle overhead */}
      <directionalLight position={[0, 15, 0]} intensity={0.6} color="#ffffff" />
      {/* Ambient hemisphere for base fill */}
      <hemisphereLight color="#fff8e8" groundColor="#1a1a2e" intensity={0.8} />
    </>
  );
};

const GroundPlane: React.FC = () => {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.9, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshPhysicalMaterial
          color="#080808"
          metalness={0.05}
          roughness={0.95}
          clearcoat={0.1}
          clearcoatRoughness={0.5}
        />
      </mesh>
      <gridHelper args={[60, 60, '#1a1a1a', '#0f0f0f']} position={[0, -1.89, 0]} />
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
  const { camera, gl } = useThree();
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

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.1;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
  }, [gl]);

  return (
    <>
      <StudioLights />
      <GroundPlane />
      <AmbientParticles exploded={exploded} />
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