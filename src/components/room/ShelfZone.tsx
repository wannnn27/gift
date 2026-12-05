import { RoundedBox } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { type MomentId, type RoomVisualState } from '../../data/roomLayout';
import { useDecorTextures } from './decorTextures';
import { fabricBump } from '../realism';
import Hotspot from './Hotspot';

type Props = {
  state: RoomVisualState;
  discovered: Set<MomentId>;
  onOpenDrawer: () => void;
  onReadLetter: () => void;
  onWindMusicBox: () => void;
  onToggleRadio: () => void;
  onSpinGlobe: () => void;
};

const WALL_X = 4.1;
const UNIT_Z0 = 2.95;
const UNIT_Z1 = 5.35;
const CABINET_TOP = 0.8;

const BOOK_COLORS = [
  '#8f5f52',
  '#5e7261',
  '#c9b07a',
  '#7b6b8a',
  '#a5b3bd',
  '#b98a6a',
  '#9a4f45',
  '#6f7f6a',
  '#d3c2a2',
  '#4f5d6b',
  '#7d8a63',
  '#b07a74',
];

function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

/**
 * The wall of stories: a tall bookshelf, a secret drawer with a folded letter,
 * a music box and the old radio that controls the soundtrack.
 */
export default function ShelfZone({
  state,
  discovered,
  onOpenDrawer,
  onReadLetter,
  onWindMusicBox,
  onToggleRadio,
  onSpinGlobe,
}: Props) {
  return (
    <group>
      <ShelfCarcass />
      <ShelfContents
        globeSpinToken={state.globeSpinToken}
        globeUndiscovered={!discovered.has('shelf-globe')}
        onSpinGlobe={onSpinGlobe}
      />
      <DrawerUnit
        open={state.drawerOpen}
        drawerUndiscovered={!discovered.has('shelf-drawer')}
        letterUndiscovered={!discovered.has('shelf-letter')}
        onOpen={onOpenDrawer}
        onReadLetter={onReadLetter}
      />
      <MusicBox
        open={state.musicBoxOpen}
        undiscovered={!discovered.has('shelf-musicbox')}
        onWind={onWindMusicBox}
      />
      <Radio
        on={state.radioOn}
        undiscovered={!discovered.has('shelf-radio')}
        onToggle={onToggleRadio}
      />
      <Pouf />
      <FloorPlant />
      <WallPrints />
      <DriedFlowers />
      <mesh position={[3.0, 2.55, 4.15]}>
        <pointLight color="#ffd9a6" intensity={0.55} distance={4.2} decay={2} />
      </mesh>
    </group>
  );
}

function ShelfCarcass() {
  return (
    <group>
      {/* Upper shelves */}
      {[UNIT_Z0 + 0.02, UNIT_Z1 - 0.02].map((z) => (
        <mesh key={z} position={[3.88, 2.05, z]} castShadow receiveShadow>
          <boxGeometry args={[0.4, 2.55, 0.04]} />
          <meshStandardMaterial color="#5d422e" roughness={0.72} />
        </mesh>
      ))}
      <mesh position={[4.06, 2.05, 4.15]} receiveShadow>
        <boxGeometry args={[0.03, 2.55, UNIT_Z1 - UNIT_Z0 - 0.06]} />
        <meshStandardMaterial color="#46604b" roughness={0.94} />
      </mesh>
      {[1.44, 2.06, 2.68].map((y) => (
        <mesh key={y} position={[3.86, y, 4.15]} castShadow receiveShadow>
          <boxGeometry args={[0.38, 0.045, UNIT_Z1 - UNIT_Z0 - 0.06]} />
          <meshStandardMaterial color="#6b4d35" roughness={0.7} />
        </mesh>
      ))}
      {/* Top board with a little cornice */}
      <mesh position={[3.86, 3.3, 4.15]} castShadow receiveShadow>
        <boxGeometry args={[0.44, 0.06, UNIT_Z1 - UNIT_Z0 + 0.08]} />
        <meshStandardMaterial color="#5d422e" roughness={0.72} />
      </mesh>
      {/* Dusty back for depth */}
      <mesh position={[4.05, 1.9, 4.15]}>
        <boxGeometry args={[0.01, 2.5, UNIT_Z1 - UNIT_Z0 - 0.08]} />
        <meshStandardMaterial color="#3b4b3f" roughness={1} />
      </mesh>
    </group>
  );
}

function BookRun({ level, startZ, endZ, seed }: { level: number; startZ: number; endZ: number; seed: number }) {
  const books = useMemo(() => {
    const random = seeded(seed);
    const result: { z: number; width: number; height: number; color: string; lean: number; depth: number }[] = [];
    let cursor = startZ;
    while (cursor < endZ - 0.05) {
      const width = 0.038 + random() * 0.038;
      const height = 0.26 + random() * 0.15;
      const depth = 0.15 + random() * 0.04;
      const lean = random() > 0.88 ? (random() - 0.5) * 0.22 : 0;
      result.push({
        z: cursor + width / 2,
        width,
        height,
        depth,
        lean,
        color: BOOK_COLORS[Math.floor(random() * BOOK_COLORS.length)],
      });
      cursor += width + 0.004;
    }
    return result;
  }, [startZ, endZ, seed]);

  return (
    <group>
      {books.map((book, index) => (
        <group key={index} position={[3.89, level + book.height / 2, book.z]} rotation={[0, 0, book.lean]}>
          <RoundedBox args={[book.depth, book.height, book.width]} radius={0.008} smoothness={2} castShadow receiveShadow>
            <meshStandardMaterial color={book.color} roughness={0.72} bumpMap={fabricBump()} bumpScale={0.35} />
          </RoundedBox>
          {/* Paper block peeking out on top, gilt bands on the spine */}
          <mesh position={[0.006, book.height / 2 + 0.0015, 0]}>
            <boxGeometry args={[book.depth - 0.024, 0.003, book.width - 0.01]} />
            <meshStandardMaterial color="#efe3c8" roughness={0.95} />
          </mesh>
          {(index % 3 === 0 ? [0.34, -0.34] : [0.3, 0.22]).map((offset) => (
            <mesh key={offset} position={[-book.depth / 2 - 0.0012, book.height * offset, 0]}>
              <boxGeometry args={[0.002, 0.008, book.width - 0.006]} />
              <meshStandardMaterial color="#d9b56a" metalness={0.8} roughness={0.32} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function BookStack({ level, z, seed }: { level: number; z: number; seed: number }) {
  const books = useMemo(() => {
    const random = seeded(seed);
    return Array.from({ length: 4 }).map((_, index) => ({
      y: level + 0.025 + index * 0.055,
      width: 0.28 - index * 0.025,
      height: 0.045 + random() * 0.012,
      color: BOOK_COLORS[(index * 3 + seed) % BOOK_COLORS.length],
      rotate: (random() - 0.5) * 0.2,
    }));
  }, [level, seed]);

  return (
    <group position={[3.86, 0, z]}>
      {books.map((book, index) => (
        <group key={index} position={[0, book.y, 0]} rotation={[0, book.rotate, 0]}>
          <RoundedBox args={[0.24, book.height, book.width]} radius={0.008} smoothness={2} castShadow>
            <meshStandardMaterial color={book.color} roughness={0.74} bumpMap={fabricBump()} bumpScale={0.35} />
          </RoundedBox>
          <mesh position={[-0.004, 0, 0]}>
            <boxGeometry args={[0.236, book.height - 0.014, book.width + 0.002]} />
            <meshStandardMaterial color="#efe3c8" roughness={0.95} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Globe({
  z,
  spinToken,
  undiscovered,
  onSpin,
}: {
  z: number;
  spinToken: number;
  undiscovered: boolean;
  onSpin: () => void;
}) {
  const globeRef = useRef<THREE.Group>(null);
  const boostRef = useRef(0);
  const lastToken = useRef(spinToken);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (spinToken !== lastToken.current) {
      lastToken.current = spinToken;
      boostRef.current = 8.5;
    }
    boostRef.current = THREE.MathUtils.damp(boostRef.current, 0, 1.8, dt);
    if (globeRef.current) globeRef.current.rotation.y += dt * (0.14 + boostRef.current);
  });

  return (
    <Hotspot
      label="Putar bola dunia"
      onActivate={onSpin}
      position={[3.86, 2.7, z]}
      labelOffset={[-0.25, 0.52, 0]}
      undiscovered={undiscovered}
      beaconOffset={[-0.22, 0.42, 0]}
    >
      <mesh castShadow>
        <cylinderGeometry args={[0.1, 0.11, 0.03, 18]} />
        <meshStandardMaterial color="#5b4331" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.11, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.2, 8]} />
        <meshStandardMaterial color="#a98d5f" metalness={0.5} roughness={0.4} />
      </mesh>
      <group ref={globeRef} position={[0, 0.27, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.15, 22, 18]} />
          <meshStandardMaterial color="#8ea9b5" roughness={0.6} />
        </mesh>
        <mesh scale={[1.004, 1.004, 1.004]}>
          <sphereGeometry args={[0.15, 16, 12]} />
          <meshStandardMaterial color="#c6ada0" roughness={0.7} wireframe transparent opacity={0.18} />
        </mesh>
      </group>
      <mesh position={[0, 0.27, 0]} rotation={[0, 0, 0.32]}>
        <torusGeometry args={[0.165, 0.008, 8, 28]} />
        <meshStandardMaterial color="#b9975f" metalness={0.55} roughness={0.35} />
      </mesh>
    </Hotspot>
  );
}

function TinyFrame({ level, z, color }: { level: number; z: number; color: string }) {
  return (
    <group position={[3.87, level + 0.12, z]} rotation={[0, -0.12, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.03, 0.24, 0.19]} />
        <meshStandardMaterial color="#6b4d35" roughness={0.68} />
      </mesh>
      <mesh position={[-0.017, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.14, 0.18]} />
        <meshStandardMaterial color="#f2e8d4" roughness={0.9} />
      </mesh>
      <mesh position={[-0.019, 0.015, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.1, 0.12]} />
        <meshStandardMaterial color={color} roughness={0.88} />
      </mesh>
    </group>
  );
}

function CeramicVase({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.055, 0.075, 0.2, 16]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.11, 0]}>
        <cylinderGeometry args={[0.032, 0.05, 0.04, 16]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
    </group>
  );
}

function ShelfContents({
  globeSpinToken,
  globeUndiscovered,
  onSpinGlobe,
}: {
  globeSpinToken: number;
  globeUndiscovered: boolean;
  onSpinGlobe: () => void;
}) {
  return (
    <group>
      <BookRun level={CABINET_TOP + 0.02} startZ={3.05} endZ={4.35} seed={11} />
      <BookRun level={CABINET_TOP + 0.02} startZ={4.72} endZ={5.24} seed={12} />
      <CeramicVase position={[3.88, CABINET_TOP + 0.13, 4.5]} color="#c7b8a0" />

      <BookRun level={1.465} startZ={3.05} endZ={5.24} seed={21} />
      <TinyFrame level={2.09} z={3.2} color="#b98a7a" />
      <BookRun level={2.065} startZ={3.42} endZ={4.28} seed={22} />

      <BookStack level={2.7} z={3.35} seed={5} />
      <Globe z={4.65} spinToken={globeSpinToken} undiscovered={globeUndiscovered} onSpin={onSpinGlobe} />

      {/* A few leaning decorations */}
      <mesh position={[3.89, CABINET_TOP + 0.06, 4.36]} rotation={[0, 0, 0.18]} castShadow>
        <boxGeometry args={[0.2, 0.12, 0.03]} />
        <meshStandardMaterial color="#7b6b8a" roughness={0.85} />
      </mesh>
      <mesh position={[3.9, 1.51, 5.18]} rotation={[0.1, 0, 0]}>
        <boxGeometry args={[0.14, 0.08, 0.05]} />
        <meshStandardMaterial color="#b9975f" metalness={0.4} roughness={0.5} />
      </mesh>
    </group>
  );
}

function DrawerUnit({
  open,
  drawerUndiscovered,
  letterUndiscovered,
  onOpen,
  onReadLetter,
}: {
  open: boolean;
  drawerUndiscovered: boolean;
  letterUndiscovered: boolean;
  onOpen: () => void;
  onReadLetter: () => void;
}) {
  const trayRef = useRef<THREE.Group>(null);
  const drawerX = useRef(0);

  useFrame((_, delta) => {
    if (!trayRef.current) return;
    drawerX.current = THREE.MathUtils.damp(drawerX.current, open ? -0.37 : 0, 4.2, delta);
    trayRef.current.position.x = drawerX.current;
  });

  return (
    <group>
      {/* Open carcass */}
      <mesh position={[3.87, 0.03, 4.15]} receiveShadow>
        <boxGeometry args={[0.42, 0.06, UNIT_Z1 - UNIT_Z0]} />
        <meshStandardMaterial color="#5d422e" roughness={0.8} />
      </mesh>
      <mesh position={[3.87, CABINET_TOP - 0.03, 4.15]} castShadow receiveShadow>
        <boxGeometry args={[0.44, 0.06, UNIT_Z1 - UNIT_Z0 + 0.04]} />
        <meshStandardMaterial color="#6b4d35" roughness={0.72} />
      </mesh>
      {[UNIT_Z0 + 0.02, UNIT_Z1 - 0.02].map((z) => (
        <mesh key={z} position={[3.87, CABINET_TOP / 2, z]} castShadow receiveShadow>
          <boxGeometry args={[0.42, CABINET_TOP, 0.04]} />
          <meshStandardMaterial color="#5d422e" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[4.06, CABINET_TOP / 2, 4.15]}>
        <boxGeometry args={[0.03, CABINET_TOP, UNIT_Z1 - UNIT_Z0 - 0.06]} />
        <meshStandardMaterial color="#2f2a24" roughness={1} />
      </mesh>

      {/* Static right drawer */}
      <mesh position={[3.655, 0.5, 4.79]} castShadow>
        <boxGeometry args={[0.035, 0.3, 1.06]} />
        <meshStandardMaterial color="#efe4d0" roughness={0.78} />
      </mesh>
      <mesh position={[3.63, 0.5, 4.79]}>
        <sphereGeometry args={[0.024, 12, 12]} />
        <meshStandardMaterial color="#b9975f" metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[3.652, 0.5, 4.79]}>
        <boxGeometry args={[0.004, 0.2, 0.94]} />
        <meshStandardMaterial color="#d9cbb2" roughness={0.9} />
      </mesh>

      {/* Sliding secret drawer */}
      <Hotspot
        position={[3.87, 0.52, 3.57]}
        onActivate={onOpen}
        label={open ? 'Tutup laci' : 'Tarik laci kecil ini'}
        labelOffset={[0, 0.42, 0]}
        undiscovered={drawerUndiscovered}
        beaconOffset={[-0.28, 0.12, 0]}
      >
        <group ref={trayRef}>
          <mesh position={[-0.215, 0, 0]} castShadow>
            <boxGeometry args={[0.035, 0.3, 1.06]} />
            <meshStandardMaterial color="#efe4d0" roughness={0.78} />
          </mesh>
          <mesh position={[-0.212, 0, 0]}>
            <boxGeometry args={[0.004, 0.2, 0.94]} />
            <meshStandardMaterial color="#d9cbb2" roughness={0.9} />
          </mesh>
          <mesh position={[-0.25, 0, 0]}>
            <sphereGeometry args={[0.024, 12, 12]} />
            <meshStandardMaterial color="#b9975f" metalness={0.55} roughness={0.35} />
          </mesh>
          {/* Tray body */}
          <mesh position={[0, -0.13, 0]}>
            <boxGeometry args={[0.4, 0.02, 0.98]} />
            <meshStandardMaterial color="#d9cbb2" roughness={0.9} />
          </mesh>
          {[-0.48, 0.48].map((z) => (
            <mesh key={z} position={[0, -0.03, z]}>
              <boxGeometry args={[0.4, 0.2, 0.02]} />
              <meshStandardMaterial color="#e4d7c1" roughness={0.9} />
            </mesh>
          ))}
          <mesh position={[0.19, -0.03, 0]}>
            <boxGeometry args={[0.02, 0.2, 0.94]} />
            <meshStandardMaterial color="#e4d7c1" roughness={0.9} />
          </mesh>

          {/* The folded letter inside */}
          <Hotspot
            label="Baca surat ini"
            onActivate={onReadLetter}
            disabled={!open}
            position={[0.02, -0.095, 0]}
            labelOffset={[0.16, 0.2, 0]}
            undiscovered={open && letterUndiscovered}
            beaconOffset={[0, 0.1, 0]}
          >
            <mesh rotation={[0, 0.16, 0]} receiveShadow>
              <boxGeometry args={[0.17, 0.016, 0.13]} />
              <meshStandardMaterial color="#f3e8d4" roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0.16]}>
              <planeGeometry args={[0.15, 0.11]} />
              <meshStandardMaterial color="#c9b6a0" roughness={1} />
            </mesh>
          </Hotspot>
        </group>
      </Hotspot>
    </group>
  );
}

function MusicBox({ open, undiscovered, onWind }: { open: boolean; undiscovered: boolean; onWind: () => void }) {
  const lidRef = useRef<THREE.Group>(null);
  const ornamentRef = useRef<THREE.Group>(null);
  const { letterPaperTexture } = useDecorTextures();

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (lidRef.current) {
      lidRef.current.rotation.z = THREE.MathUtils.damp(lidRef.current.rotation.z, open ? 1.25 : 0, 5, dt);
    }
    if (ornamentRef.current && open) {
      ornamentRef.current.rotation.y += dt * 1.4;
    }
  });

  return (
    <Hotspot
      label={open ? 'Putar nada kotak musik lagi' : 'Putar kotak musik'}
      onActivate={onWind}
      position={[3.84, CABINET_TOP, 4.92]}
      labelOffset={[0, 0.5, 0]}
      undiscovered={undiscovered}
      beaconOffset={[-0.14, 0.34, 0]}
    >
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.26, 0.12, 0.2]} />
        <meshStandardMaterial color="#6a4a33" roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.125, 0]}>
        <boxGeometry args={[0.22, 0.012, 0.16]} />
        <meshStandardMaterial color="#4a2b2b" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.132, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.17, 0.12]} />
        <meshStandardMaterial map={letterPaperTexture} roughness={0.9} />
      </mesh>
      {/* Spinning brass cylinder & tiny golden flower inside */}
      <group ref={ornamentRef} position={[0, 0.145, 0]}>
        <mesh position={[-0.04, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.016, 0.016, 0.08, 12]} />
          <meshStandardMaterial color="#d2b16e" metalness={0.65} roughness={0.28} />
        </mesh>
        <mesh position={[0.04, 0.018, 0]}>
          <octahedronGeometry args={[0.022, 0]} />
          <meshStandardMaterial color="#e5c67e" metalness={0.55} roughness={0.3} emissive="#a87c32" emissiveIntensity={open ? 0.35 : 0} />
        </mesh>
      </group>
      <group ref={lidRef} position={[-0.13, 0.14, 0]} rotation={[0, 0, 0]}>
        <mesh position={[0.13, 0, 0]} castShadow>
          <boxGeometry args={[0.26, 0.022, 0.2]} />
          <meshStandardMaterial color="#7a5739" roughness={0.56} />
        </mesh>
        <mesh position={[0.13, 0.013, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.2, 0.14]} />
          <meshStandardMaterial color="#c9a568" metalness={0.48} roughness={0.38} />
        </mesh>
      </group>
      {/* Brass feet */}
      {[
        [-0.1, 0.012, -0.08],
        [0.1, 0.012, -0.08],
        [-0.1, 0.012, 0.08],
        [0.1, 0.012, 0.08],
      ].map((position, index) => (
        <mesh key={index} position={position as [number, number, number]}>
          <sphereGeometry args={[0.014, 8, 8]} />
          <meshStandardMaterial color="#b9975f" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
    </Hotspot>
  );
}

function Radio({ on, undiscovered, onToggle }: { on: boolean; undiscovered: boolean; onToggle: () => void }) {
  const barsRef = useRef<THREE.Group>(null);
  const dialRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }, delta) => {
    if (barsRef.current) {
      barsRef.current.children.forEach((child, index) => {
        const pulse = on
          ? 0.35 + Math.abs(Math.sin(clock.elapsedTime * (2.4 + index * 0.7) + index)) * 0.65
          : 0.08;
        child.scale.y = THREE.MathUtils.damp(child.scale.y, pulse, 8, delta);
      });
    }
    if (dialRef.current) {
      dialRef.current.emissiveIntensity = THREE.MathUtils.damp(dialRef.current.emissiveIntensity, on ? 1.8 : 0.12, 4, delta);
    }
  });

  return (
    <Hotspot
      label={on ? 'Matikan radio' : 'Nyalakan radio'}
      onActivate={onToggle}
      position={[3.82, 2.07, 4.72]}
      labelOffset={[0, 0.5, 0]}
      undiscovered={undiscovered}
      beaconOffset={[-0.18, 0.32, 0]}
    >
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.24, 0.36]} />
        <meshStandardMaterial color="#d8c7a6" roughness={0.62} />
      </mesh>
      {/* Speaker grille */}
      <mesh position={[-0.125, 0.12, -0.08]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.14, 0.16]} />
        <meshStandardMaterial color="#4b4038" roughness={0.92} />
      </mesh>
      {[0, 1, 2, 3, 4].map((index) => (
        <mesh key={index} position={[-0.128, 0.05 + index * 0.032, -0.08]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[0.13, 0.008]} />
          <meshStandardMaterial color="#7a6a58" roughness={0.9} />
        </mesh>
      ))}
      {/* Tuning dial */}
      <mesh position={[-0.125, 0.12, 0.11]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.12, 0.1]} />
        <meshStandardMaterial ref={dialRef} color="#f6e8c4" emissive="#ffb765" emissiveIntensity={0.12} roughness={0.4} />
      </mesh>
      <group ref={barsRef} position={[-0.128, 0.075, 0.11]}>
        {[0, 1, 2].map((index) => (
          <mesh key={index} position={[0.002, 0, (index - 1) * 0.026]} scale={[1, 0.08, 1]}>
            <boxGeometry args={[0.008, 0.07, 0.012]} />
            <meshStandardMaterial color="#c46a4a" emissive="#e08a5a" emissiveIntensity={0.6} roughness={0.5} />
          </mesh>
        ))}
      </group>
      {/* Knobs and aerial */}
      {[
        [0.16, 0.06],
        [0.16, 0.18],
      ].map(([z, y], index) => (
        <mesh
          key={index}
          position={[-0.126, y, z]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.022, 0.022, 0.02, 12]} />
          <meshStandardMaterial color="#8c6c42" metalness={0.45} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0.05, 0.36, 0.12]} rotation={[0.35, 0, -0.3]}>
        <cylinderGeometry args={[0.004, 0.004, 0.46, 6]} />
        <meshStandardMaterial color="#9a9388" metalness={0.6} roughness={0.3} />
      </mesh>
      {on && <pointLight position={[-0.2, 0.16, 0.06]} color="#ffbd7a" intensity={0.35} distance={1.1} decay={2} />}
    </Hotspot>
  );
}

function Pouf() {
  return (
    <group position={[2.68, 0, 4.15]}>
      <mesh position={[0, 0.23, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.34, 0.36, 0.46, 24]} />
        <meshStandardMaterial color="#7d927a" roughness={0.94} />
      </mesh>
      <mesh position={[0, 0.47, 0]} receiveShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.03, 24]} />
        <meshStandardMaterial color="#8fa58b" roughness={0.94} />
      </mesh>
      {/* Open book left on the pouf */}
      <group position={[0, 0.5, 0]} rotation={[0, 0.4, 0]}>
        <mesh position={[-0.09, 0.01, 0]} rotation={[0, 0.12, 0]} castShadow>
          <boxGeometry args={[0.18, 0.02, 0.24]} />
          <meshStandardMaterial color="#efe5d2" roughness={0.9} />
        </mesh>
        <mesh position={[0.09, 0.01, 0]} rotation={[0, -0.12, 0]} castShadow>
          <boxGeometry args={[0.18, 0.02, 0.24]} />
          <meshStandardMaterial color="#efe5d2" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.02, 0.22]} />
          <meshStandardMaterial color="#d8cbb4" roughness={1} />
        </mesh>
      </group>
    </group>
  );
}

function FloorPlant() {
  const leaves = useMemo(
    () =>
      Array.from({ length: 9 }).map((_, i) => {
        const angle = (i / 9) * Math.PI * 2;
        const height = 0.55 + (i % 4) * 0.13;
        return {
          position: [Math.cos(angle) * 0.12, height, Math.sin(angle) * 0.12] as [number, number, number],
          rotation: [Math.cos(angle) * 0.7, angle, Math.sin(angle) * 0.7] as [number, number, number],
          scale: [0.13, 0.3, 0.045] as [number, number, number],
        };
      }),
    []
  );

  return (
    <group position={[3.05, 0, 2.45]}>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.21, 0.16, 0.48, 18]} />
        <meshStandardMaterial color="#b98a6a" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.47, 0]}>
        <cylinderGeometry args={[0.19, 0.19, 0.03, 16]} />
        <meshStandardMaterial color="#3a2c22" roughness={1} />
      </mesh>
      {leaves.map((leaf, index) => (
        <mesh key={index} position={leaf.position} rotation={leaf.rotation} scale={leaf.scale} castShadow>
          <sphereGeometry args={[1, 8, 8]} />
          <meshStandardMaterial color={index % 2 ? '#4f6b49' : '#64805a'} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function WallPrints() {
  return (
    <group>
      {[
        { z: 3.15, color: '#c98f86', accent: '#f0d8b6', y: 3.72 },
        { z: 4.85, color: '#8a9f95', accent: '#e8dcc0', y: 3.78 },
      ].map((print) => (
        <group key={print.z} position={[WALL_X - 0.035, print.y, print.z]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.52, 0.66, 0.03]} />
            <meshStandardMaterial color="#5d422e" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.018]}>
            <planeGeometry args={[0.42, 0.56]} />
            <meshStandardMaterial color="#efe6d5" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.04, 0.022]}>
            <planeGeometry args={[0.3, 0.34]} />
            <meshStandardMaterial color={print.color} roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.13, 0.026]}>
            <circleGeometry args={[0.06, 20]} />
            <meshStandardMaterial color={print.accent} roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function DriedFlowers() {  const stems = useMemo(
    () =>
      Array.from({ length: 7 }).map((_, i) => ({
        x: (i % 3) * 0.035 - 0.035,
        rot: (i % 5) * 0.06 - 0.12,
        height: 0.3 + (i % 4) * 0.05,
        color: ['#c9a2a0', '#d8c8a8', '#b4a38f'][i % 3],
      })),
    []
  );

  return (
    <group position={[WALL_X - 0.08, 2.35, 6.45]}>
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.01, 0.01, 0.4, 6]} />
        <meshStandardMaterial color="#b49a76" roughness={0.9} />
      </mesh>
      {stems.map((stem, index) => (
        <group key={index} rotation={[0, 0, stem.rot]}>
          <mesh position={[stem.x, -stem.height / 2 - 0.02, 0]}>
            <cylinderGeometry args={[0.004, 0.003, stem.height, 5]} />
            <meshStandardMaterial color="#8f7a5c" roughness={0.9} />
          </mesh>
          <mesh position={[stem.x, -stem.height - 0.02, 0]} castShadow>
            <sphereGeometry args={[0.026, 8, 8]} />
            <meshStandardMaterial color={stem.color} roughness={0.95} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
