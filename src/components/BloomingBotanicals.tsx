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
  const colors: number[] = [];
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
      const ruffle = Math.sin(s * 7.5 + v * 3.2) * 0.014 * v * v * Math.abs(s);
      const z = cupZ - edgeCup + ruffle;

      positions.push(x, y, z);
      uvs.push(u, v);
      // Darker where the petal meets the flower's heart, lighter and thinner toward the lip.
      const tone = 0.52 + 0.48 * Math.min(1, Math.pow(v, 0.7)) + 0.14 * Math.pow(Math.abs(s), 3) * v;
      colors.push(tone, tone * 0.97, tone * 0.95);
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
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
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
  // No two petals are alike: a stable pseudo-random nudge in angle, opening and size.
  const jitter = useMemo(() => {
    const rand = (k: number) => {
      const h = Math.sin(ringAngle * 12.9898 + delay * 78.233 + scale * 37.719 + k * 4.1414) * 43758.5453;
      return h - Math.floor(h);
    };
    return { yaw: (rand(1) - 0.5) * 0.22, tilt: (rand(2) - 0.5) * 0.2, size: 0.92 + rand(3) * 0.16, twist: (rand(4) - 0.5) * 0.3 };
  }, [ringAngle, delay, scale]);

  useFrame(({ clock }) => {
    const t = THREE.MathUtils.clamp((clock.elapsedTime - delay) / 1.9, 0, 1);
    // Ease out with a tiny overshoot, like a bud that settles as it opens.
    const eased = 1 - Math.pow(1 - t, 3.2) + Math.sin(t * Math.PI) * 0.025;
    if (pivotRef.current) {
      pivotRef.current.rotation.x = THREE.MathUtils.lerp(closedTilt + jitter.tilt, openTilt + jitter.tilt - pulseBoost * 0.24, eased);
      pivotRef.current.rotation.y = jitter.twist * eased;
    }
    if (meshRef.current) {
      const s = scale * jitter.size * (0.28 + eased * 0.72) * (1 + pulseBoost * 0.08);
      meshRef.current.scale.set(s, s, s);
    }
  });

  return (
    <group rotation={[0, 0, ringAngle + jitter.yaw]}>
      <group ref={pivotRef} position={[0, radiusOffset, 0]} rotation={[closedTilt, 0, 0]}>
        <mesh ref={meshRef} geometry={cuppedPetalGeo} scale={scale * 0.28}>
          <meshStandardMaterial
            color={color}
            vertexColors
            roughness={0.62}
            metalness={0}
            emissive={color}
            emissiveIntensity={0.1}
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

const CAMERA_Z = 7.35;
const FOV = 33;

const PALETTES = {
  crimson: { outer: ['#8d3740', '#a94851', '#c1666b'], inner: ['#da8f8c', '#eab8b1', '#f3d4cc'] },
  rose: { outer: ['#b44d56', '#cf7777', '#d99691'], inner: ['#df9b97', '#ecc1b8', '#f5dcd1'] },
  blush: { outer: ['#e7cbb9', '#dbaea0', '#cf968c'], inner: ['#f8ece0', '#f1d9cb', '#e5beb1'] },
  peach: { outer: ['#d08d87', '#e3afa4', '#e8c6b7'], inner: ['#f6e5d9', '#ecc8bc', '#dca39a'] },
} as const;

/** Blossoms placed in screen space (-1…1) so the wreath frames the letter on any screen. */
const WREATH: { x: number; y: number; r: number; palette: keyof typeof PALETTES; delay: number; tilt: [number, number] }[] = [
  { x: -0.82, y: 0.7, r: 1, palette: 'crimson', delay: 0.1, tilt: [0.3, 0.18] },
  { x: 0.84, y: 0.66, r: 0.94, palette: 'blush', delay: 0.4, tilt: [0.28, -0.2] },
  { x: -0.86, y: -0.62, r: 0.9, palette: 'rose', delay: 0.7, tilt: [0.32, 0.2] },
  { x: 0.88, y: -0.66, r: 1, palette: 'crimson', delay: 0.95, tilt: [0.26, -0.18] },
  { x: -0.5, y: 0.97, r: 0.62, palette: 'peach', delay: 1.2, tilt: [0.3, 0.1] },
  { x: 0.46, y: 1.0, r: 0.66, palette: 'rose', delay: 1.4, tilt: [0.3, -0.1] },
  { x: -0.46, y: -1.0, r: 0.64, palette: 'blush', delay: 1.6, tilt: [0.3, 0.1] },
  { x: 0.5, y: -0.98, r: 0.6, palette: 'peach', delay: 1.8, tilt: [0.3, -0.12] },
  { x: -1.02, y: 0.02, r: 0.7, palette: 'blush', delay: 2.0, tilt: [0.3, 0.3] },
  { x: 1.03, y: 0.06, r: 0.72, palette: 'rose', delay: 2.15, tilt: [0.3, -0.3] },
];

function Leaf({ position, rotation, size, delay }: { position: [number, number, number]; rotation: number; size: number; delay: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = THREE.MathUtils.clamp((clock.elapsedTime - delay) / 1.4, 0, 1);
    const k = 1 - Math.pow(1 - t, 3);
    ref.current.scale.set(size * 0.34 * k, size * k, size * 0.05 * k);
    ref.current.rotation.z = rotation + Math.sin(clock.elapsedTime * 0.8 + delay * 3) * 0.05;
  });
  return (
    <mesh ref={ref} position={position} rotation={[0.3, 0.1, rotation]}>
      <sphereGeometry args={[1, 18, 14]} />
      <meshStandardMaterial color="#56704c" roughness={0.8} side={THREE.DoubleSide} />
    </mesh>
  );
}

function BotanicalScene({
  dissolving,
  onTouchBlossom,
}: {
  dissolving: boolean;
  onTouchBlossom?: (index: number) => void;
}) {
  const { camera, size } = useThree();
  const pointer = useRef({ x: 0, y: 0 });
  const [burst, setBurst] = useState(0);

  const frame = useMemo(() => {
    const height = 2 * CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const width = height * (size.width / Math.max(1, size.height));
    // Blossom size follows the smaller screen dimension so phones stay uncluttered.
    const unit = Math.min(height, width) * 0.19;
    return { halfW: width / 2, halfH: height / 2, unit };
  }, [size.width, size.height]);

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
    const progress = THREE.MathUtils.clamp(clock.elapsedTime / 2.6, 0, 1);
    // Smooth start and finish, so the camera settles instead of snapping into place.
    const eased = progress * progress * (3 - 2 * progress);
    const targetX = pointer.current.x * 0.3 * eased;
    const targetY = -pointer.current.y * 0.2 * eased;
    const baseZ = THREE.MathUtils.lerp(CAMERA_Z + 2.4, CAMERA_Z, eased);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 3.5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 3.5, dt);
    camera.position.z = dissolving ? THREE.MathUtils.damp(camera.position.z, 3.2, 2.6, dt) : baseZ;
    camera.lookAt(0, 0, 0);
    if (burst > 0) setBurst((b) => Math.max(0, b - dt));
  });

  const handleSelect = (index: number) => {
    setBurst(1);
    onTouchBlossom?.(index);
  };

  return (
    <>
      <ambientLight intensity={0.9} color="#ffe9d2" />
      <directionalLight position={[-3.5, 5, 7]} intensity={1.9} color="#ffe7c8" />
      <pointLight position={[2.5, 1.5, 4]} intensity={1.0} color="#f5c9a3" />

      <group>
        {WREATH.map((b, index) => {
          const x = b.x * frame.halfW;
          const y = b.y * frame.halfH;
          const blossomSize = frame.unit * b.r * 1.35;
          const palette = PALETTES[b.palette];
          // Leaves grow toward the screen's centre, like stems reaching in from the edge.
          const toCentre = Math.atan2(-x, y);
          return (
            <group key={index}>
              {[-0.9, 0.7].map((turn, k) => (
                <Leaf
                  key={k}
                  position={[x * 0.88 + Math.cos(toCentre + turn) * blossomSize * 0.5, y * 0.88 - Math.sin(toCentre + turn) * blossomSize * 0.5, -0.35]}
                  rotation={toCentre + turn + Math.PI / 2}
                  size={blossomSize * (0.46 + k * 0.1)}
                  delay={b.delay + 0.5 + k * 0.15}
                />
              ))}
              <Blossom
                position={[x, y, 0]}
                size={blossomSize}
                outerPalette={[...palette.outer]}
                innerPalette={[...palette.inner]}
                delay={b.delay}
                tilt={[b.tilt[0], b.tilt[1], 0]}
                interactive
                onSelect={() => handleSelect(index)}
              />
            </group>
          );
        })}
      </group>

      <FloatingMotes burst={burst} />
    </>
  );
}

export default function BloomingBotanicals({ dissolving = false, onTouchBlossom }: Props) {
  return (
    <div className="blooming-botanicals" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, CAMERA_Z + 2.4], fov: FOV, near: 0.1, far: 100 }}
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
