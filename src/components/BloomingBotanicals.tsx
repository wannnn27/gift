import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';

type Props = {
  dissolving?: boolean;
  onTouchBlossom?: (index: number) => void;
};

/**
 * Creates a cupped 3D petal geometry that curves naturally outward like a real rose/peony petal.
 */
function createCuppedPetalGeometry() {
  const segU = 18;
  const segV = 22;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const width = Math.sin(Math.pow(v, 0.62) * Math.PI) * 0.34;
    const length = v * 0.72;
    const cupZ = Math.sin(v * Math.PI * 0.8) * 0.11 - Math.pow(Math.max(0, v - 0.68), 2) * 0.24;

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const s = (u - 0.5) * 2;
      const x = s * width;
      const edgeCup = (1 - s * s) * 0.05 * Math.sin(v * Math.PI);
      const y = length;
      const z = cupZ - edgeCup;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const cuppedPetalGeo = createCuppedPetalGeometry();

function UnfoldingPetal({
  ringAngle,
  color,
  delay,
  scale = 1,
  closedTilt,
  openTilt,
  radiusOffset = 0.06,
  pulseBoost = 0,
}: {
  ringAngle: number;
  color: string;
  delay: number;
  scale?: number;
  closedTilt: number;
  openTilt: number;
  radiusOffset?: number;
  pulseBoost?: number;
}) {
  const pivotRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = THREE.MathUtils.clamp((clock.elapsedTime - delay) / 1.45, 0, 1);
    const eased = 1 - Math.pow(1 - t, 3.2);
    if (pivotRef.current) {
      pivotRef.current.rotation.x = THREE.MathUtils.lerp(closedTilt, openTilt - pulseBoost * 0.24, eased);
    }
    if (meshRef.current) {
      const s = scale * (0.28 + eased * 0.72) * (1 + pulseBoost * 0.08);
      meshRef.current.scale.set(s, s, s);
    }
  });

  return (
    <group rotation={[0, 0, ringAngle]}>
      <group ref={pivotRef} position={[0, radiusOffset, 0]} rotation={[closedTilt, 0, 0]}>
        <mesh ref={meshRef} geometry={cuppedPetalGeo} scale={scale * 0.28}>
          <meshStandardMaterial
            color={color}
            roughness={0.58}
            metalness={0.02}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}

function Blossom({
  position,
  size,
  outerPalette,
  innerPalette,
  delay = 0,
  tilt = [0.22, 0, 0],
  interactive = false,
  onSelect,
}: {
  position: [number, number, number];
  size: number;
  outerPalette: string[];
  innerPalette: string[];
  delay?: number;
  tilt?: [number, number, number];
  interactive?: boolean;
  onSelect?: () => void;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const stamenRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [pulse, setPulse] = useState(0);

  const outerPetals = useMemo(() => Array.from({ length: 12 }, (_, i) => i), []);
  const midPetals = useMemo(() => Array.from({ length: 9 }, (_, i) => i), []);
  const innerPetals = useMemo(() => Array.from({ length: 6 }, (_, i) => i), []);
  const stamens = useMemo(() => Array.from({ length: 14 }, (_, i) => i), []);

  useEffect(() => {
    return () => {
      if (document.body.style.cursor === 'pointer') document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (pulse > 0.001) {
      setPulse((prev) => Math.max(0, prev - dt * 1.4));
    }
    const elapsed = clock.elapsedTime;
    const t = THREE.MathUtils.clamp((elapsed - delay) / 1.6, 0, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    const hoverScale = hovered ? 1.06 : 1;
    if (rootRef.current) {
      const targetScale = size * (0.45 + eased * 0.55) * hoverScale;
      const cur = rootRef.current.scale.x;
      const next = THREE.MathUtils.damp(cur, targetScale, 8, dt);
      rootRef.current.scale.setScalar(next);
      rootRef.current.rotation.x = tilt[0] + Math.sin(elapsed * 0.7 + delay) * 0.035;
      rootRef.current.rotation.y = tilt[1] + Math.cos(elapsed * 0.55 + delay) * 0.04;
      rootRef.current.rotation.z = tilt[2];
    }
    if (stamenRef.current) {
      const st = THREE.MathUtils.clamp((elapsed - (delay + 0.55)) / 0.9, 0, 1);
      stamenRef.current.scale.setScalar(0.1 + (1 - Math.pow(1 - st, 3)) * 0.9);
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    setPulse(1);
    onSelect?.();
  };

  return (
    <group
      ref={rootRef}
      position={position}
      scale={size * 0.45}
      onClick={handleClick}
      onPointerOver={(e) => {
        if (!interactive) return;
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        if (!interactive) return;
        setHovered(false);
        if (document.body.style.cursor === 'pointer') document.body.style.cursor = 'auto';
      }}
    >
      {outerPetals.map((i) => (
        <UnfoldingPetal
          key={`out-${i}`}
          ringAngle={(i / outerPetals.length) * Math.PI * 2}
          color={outerPalette[i % outerPalette.length]}
          delay={delay + i * 0.05}
          scale={1.08}
          closedTilt={-1.15}
          openTilt={-0.38}
          radiusOffset={0.08}
          pulseBoost={pulse}
        />
      ))}

      {midPetals.map((i) => (
        <UnfoldingPetal
          key={`mid-${i}`}
          ringAngle={(i / midPetals.length) * Math.PI * 2 + 0.34}
          color={innerPalette[i % innerPalette.length]}
          delay={delay + 0.25 + i * 0.05}
          scale={0.84}
          closedTilt={-1.32}
          openTilt={-0.66}
          radiusOffset={0.055}
          pulseBoost={pulse}
        />
      ))}

      {innerPetals.map((i) => (
        <UnfoldingPetal
          key={`in-${i}`}
          ringAngle={(i / innerPetals.length) * Math.PI * 2 + 0.72}
          color={innerPalette[(i + 1) % innerPalette.length]}
          delay={delay + 0.48 + i * 0.055}
          scale={0.56}
          closedTilt={-1.45}
          openTilt={-0.98}
          radiusOffset={0.03}
          pulseBoost={pulse}
        />
      ))}

      <group ref={stamenRef} position={[0, 0, 0.06]}>
        <mesh>
          <sphereGeometry args={[0.11, 20, 16]} />
          <meshStandardMaterial color="#b47a44" roughness={0.75} />
        </mesh>
        {stamens.map((i) => {
          const a = (i / stamens.length) * Math.PI * 2;
          const r = 0.08 + (i % 2) * 0.045;
          return (
            <group
              key={i}
              position={[Math.cos(a) * r, Math.sin(a) * r, 0.07]}
              rotation={[Math.sin(a) * 0.35, -Math.cos(a) * 0.35, 0]}
            >
              <mesh position={[0, 0, 0.05]}>
                <cylinderGeometry args={[0.006, 0.008, 0.11, 6]} />
                <meshStandardMaterial color="#e5c583" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0, 0.11]}>
                <sphereGeometry args={[0.018, 8, 8]} />
                <meshStandardMaterial
                  color="#f0cf7b"
                  emissive="#d8a24a"
                  emissiveIntensity={hovered || pulse > 0 ? 0.9 : 0.28}
                  roughness={0.5}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

function Stem({
  position,
  length,
  angle = 0,
}: {
  position: [number, number, number];
  length: number;
  angle?: number;
}) {
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, -0.05),
        new THREE.Vector3(angle * 0.22, length * 0.45, -0.02),
        new THREE.Vector3(angle * 0.14, length, 0),
      ]),
    [angle, length]
  );

  return (
    <group position={position}>
      <mesh>
        <tubeGeometry args={[curve, 20, 0.024, 8, false]} />
        <meshStandardMaterial color="#4a5c44" roughness={0.86} />
      </mesh>
      <mesh position={[angle * 0.09 + 0.15, length * 0.38, -0.01]} rotation={[0.2, 0.15, 0.78]} scale={[0.14, 0.4, 0.03]}>
        <sphereGeometry args={[1, 14, 14]} />
        <meshStandardMaterial color="#5e7351" roughness={0.84} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[angle * 0.12 - 0.14, length * 0.68, -0.01]} rotation={[0.18, -0.15, -0.72]} scale={[0.12, 0.34, 0.028]}>
        <sphereGeometry args={[1, 14, 14]} />
        <meshStandardMaterial color="#6b805c" roughness={0.84} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function FloatingMotes({ burst }: { burst: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const motes = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        x: ((i * 73) % 100 - 50) * 0.085,
        y: ((i * 41) % 100 - 50) * 0.055,
        z: 0.35 + (i % 5) * 0.24,
        speed: 0.35 + (i % 5) * 0.12,
        phase: i * 1.1,
        size: 0.014 + (i % 3) * 0.008,
      })),
    []
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.elapsedTime;
    const spread = 1 + burst * 0.28;
    groupRef.current.children.forEach((child, idx) => {
      const m = motes[idx];
      child.position.y = m.y + Math.sin(t * m.speed + m.phase) * 0.2 * spread;
      child.position.x = m.x + Math.cos(t * m.speed * 0.7 + m.phase) * 0.14 * spread;
    });
  });

  return (
    <group ref={groupRef}>
      {motes.map((m, i) => (
        <mesh key={i} position={[m.x, m.y, m.z]}>
          <sphereGeometry args={[m.size, 8, 8]} />
          <meshBasicMaterial color="#f7e2bc" transparent opacity={0.48} />
        </mesh>
      ))}
    </group>
  );
}

function BotanicalScene({
  dissolving,
  onTouchBlossom,
}: {
  dissolving: boolean;
  onTouchBlossom?: (index: number) => void;
}) {
  const { camera } = useThree();
  const pointer = useRef({ x: 0, y: 0 });
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (!window.innerWidth || !window.innerHeight) return;
      pointer.current.x = (event.clientX / window.innerWidth - 0.5) * 2;
      pointer.current.y = (event.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const progress = THREE.MathUtils.clamp(clock.elapsedTime / 3.4, 0, 1);
    const eased = 1 - Math.pow(1 - progress, 3.2);
    const targetX = pointer.current.x * 0.45 * eased;
    const targetY = -pointer.current.y * 0.3 * eased;
    const baseZ = THREE.MathUtils.lerp(42, 7.35, eased);
    const goalZ = dissolving ? 1.8 : baseZ;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 3.5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 3.5, dt);
    camera.position.z = dissolving ? THREE.MathUtils.damp(camera.position.z, goalZ, 3.8, dt) : baseZ;
    camera.lookAt(0, 0, 0);
    if (burst > 0) setBurst((b) => Math.max(0, b - dt));
  });

  const handleSelect = (index: number) => {
    setBurst(1);
    onTouchBlossom?.(index);
  };

  return (
    <>
      <ambientLight intensity={1.18} color="#fff2df" />
      <directionalLight position={[-3.5, 5, 7]} intensity={1.7} color="#fff6e9" />
      <pointLight position={[2.5, 1.5, 4]} intensity={1.15} color="#f5d2b8" />

      <group>
        <Stem position={[-1.2, -2.15, -0.55]} length={2.25} angle={-0.42} />
        <Stem position={[1.05, -2.2, -0.6]} length={2.35} angle={0.4} />
        <Stem position={[0, -2.55, -0.75]} length={2.05} angle={0.12} />
        <Blossom
          position={[0, 0.05, 0.35]}
          size={1.95}
          outerPalette={['#9b3b44', '#b44d56', '#c96c71']}
          innerPalette={['#df9b97', '#ecc1b8', '#f5dcd1']}
          delay={0.05}
          tilt={[0.28, 0.08, 0]}
          interactive
          onSelect={() => handleSelect(0)}
        />
        <Blossom
          position={[-2.05, 0.45, 0.05]}
          size={1.55}
          outerPalette={['#b44d56', '#cf7777', '#d99691']}
          innerPalette={['#df9b97', '#ecc1b8', '#f5dcd1']}
          delay={0.22}
          tilt={[0.34, 0.24, 0]}
          interactive
          onSelect={() => handleSelect(1)}
        />
        <Blossom
          position={[2.15, 0.3, -0.05]}
          size={1.65}
          outerPalette={['#e7cbb9', '#dbaea0', '#cf968c']}
          innerPalette={['#f8ece0', '#f1d9cb', '#e5beb1']}
          delay={0.34}
          tilt={[0.26, -0.24, 0]}
          interactive
          onSelect={() => handleSelect(2)}
        />
        <Blossom position={[-4.1, 0.2, -0.4]} size={1.45} outerPalette={['#8d3740', '#a94851', '#c1666b']} innerPalette={['#da8f8c', '#eab8b1', '#f3d4cc']} delay={0.52} tilt={[0.3, -0.15, 0]} />
        <Blossom position={[4.15, 0.45, -0.42]} size={1.48} outerPalette={['#e6ccb9', '#d8b4a0', '#c99888']} innerPalette={['#f6e9dc', '#efd6c6', '#e4bea9']} delay={0.65} tilt={[0.32, 0.18, 0]} />
        <Blossom position={[-1.15, 2.05, -0.65]} size={1.35} outerPalette={['#d08d87', '#e3afa4', '#e8c6b7']} innerPalette={['#f6e5d9', '#ecc8bc', '#dca39a']} delay={0.78} tilt={[0.3, 0.1, 0]} />
        <Blossom position={[1.1, 2.15, -0.72]} size={1.4} outerPalette={['#a3424b', '#bd5b62', '#d58c89']} innerPalette={['#e4aca6', '#f0ccc2', '#f7e3d8']} delay={0.92} tilt={[0.25, -0.12, 0]} />
        <Blossom position={[-2.55, -1.72, -0.5]} size={1.35} outerPalette={['#e2c5ae', '#d5a48f', '#c9857c']} innerPalette={['#f6e9dc', '#efd6c6', '#e4bea9']} delay={1.05} tilt={[0.35, 0.2, 0]} />
        <Blossom position={[2.55, -1.65, -0.55]} size={1.4} outerPalette={['#963640', '#b24b54', '#c87578']} innerPalette={['#d58e8b', '#e8b5af', '#f3d8d0']} delay={1.16} tilt={[0.27, -0.22, 0]} />
        <Blossom position={[0, -2.55, -0.82]} size={1.35} outerPalette={['#e7cbb9', '#dbaea0', '#cf968c']} innerPalette={['#f8ece0', '#f1d9cb', '#e5beb1']} delay={1.28} tilt={[0.32, 0.02, 0]} />
      </group>

      <FloatingMotes burst={burst} />
    </>
  );
}

export default function BloomingBotanicals({ dissolving = false, onTouchBlossom }: Props) {
  return (
    <div className="blooming-botanicals" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 42], fov: 33, near: 0.1, far: 100 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        dpr={[1, 1.5]}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
      >
        <BotanicalScene dissolving={dissolving} onTouchBlossom={onTouchBlossom} />
      </Canvas>
    </div>
  );
}
