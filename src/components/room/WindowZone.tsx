import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ROOM, type MomentId, type RoomVisualState, type SkyMode } from '../../data/roomLayout';
import { useDecorTextures, useWallpaper } from './decorTextures';
import Hotspot from './Hotspot';

type Props = {
  state: RoomVisualState;
  discovered: Set<MomentId>;
  onToggleCurtain: () => void;
  onToggleSky: () => void;
  onWaterPlant: () => void;
  onRestWindowSeat: () => void;
};

const WALL_X = -ROOM.halfWidth;
const { z0, z1, y0, y1 } = ROOM.window;
const WINDOW_CENTER_Z = (z0 + z1) / 2;
const WINDOW_CENTER_Y = (y0 + y1) / 2;

const SKY_LABELS: Record<SkyMode, string> = {
  dusk: 'Senja · Ketuk kaca untuk ke malam',
  night: 'Malam · Ketuk kaca untuk ke fajar',
  dawn: 'Fajar · Ketuk kaca untuk kembali ke senja',
};

/**
 * The window wall: a dressed window with a cycling dusk/night/dawn sky, a cozy
 * interactive window seat, curtains and a small plant that grows & blooms when watered.
 */
export default function WindowZone({
  state,
  discovered,
  onToggleCurtain,
  onToggleSky,
  onWaterPlant,
  onRestWindowSeat,
}: Props) {
  return (
    <group>
      <WindowWall />
      <WindowFrame skyMode={state.skyMode} skyDiscovered={discovered.has('window-sky')} onToggleSky={onToggleSky} />
      <Sky mode={state.skyMode} />
      <Curtains
        open={state.curtainOpen}
        undiscovered={!discovered.has('window-curtain')}
        onToggle={onToggleCurtain}
      />
      <WindowSeat undiscovered={!discovered.has('window-seat')} onRest={onRestWindowSeat} />
      <SillPlants
        watered={state.plantWatered}
        undiscovered={!discovered.has('window-plant')}
        onWater={onWaterPlant}
      />
      <HangingPlanter />
      <WindowLight open={state.curtainOpen} mode={state.skyMode} />
    </group>
  );
}

function WindowWall() {
  const wallpaperBack = useWallpaper(0.42, 2.0);
  const wallpaperFront = useWallpaper(1.0, 2.0);
  const wallpaperBelow = useWallpaper(0.92, 0.6);
  const wallpaperAbove = useWallpaper(0.92, 0.75);

  return (
    <group>
      <mesh position={[WALL_X, 2.35, (ROOM.joinZ + z0) / 2]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[z0 - ROOM.joinZ, 4.9]} />
        <meshStandardMaterial map={wallpaperBack} roughness={0.94} />
      </mesh>
      <mesh position={[WALL_X, 2.35, (z1 + ROOM.frontZ) / 2]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[ROOM.frontZ - z1, 4.9]} />
        <meshStandardMaterial map={wallpaperFront} roughness={0.94} />
      </mesh>
      <mesh position={[WALL_X, (ROOM.wallBottom + y0) / 2, WINDOW_CENTER_Z]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[z1 - z0, y0 - ROOM.wallBottom]} />
        <meshStandardMaterial map={wallpaperBelow} roughness={0.94} />
      </mesh>
      <mesh position={[WALL_X, (y1 + ROOM.wallTop) / 2, WINDOW_CENTER_Z]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[z1 - z0, ROOM.wallTop - y1]} />
        <meshStandardMaterial map={wallpaperAbove} roughness={0.94} />
      </mesh>

      <mesh position={[WALL_X + 0.04, 0.075, (ROOM.joinZ + z0) / 2]} receiveShadow>
        <boxGeometry args={[0.08, 0.16, z0 - ROOM.joinZ]} />
        <meshStandardMaterial color="#6b5039" roughness={0.74} />
      </mesh>
      <mesh position={[WALL_X + 0.04, 0.075, (z1 + ROOM.frontZ) / 2]} receiveShadow>
        <boxGeometry args={[0.08, 0.16, ROOM.frontZ - z1]} />
        <meshStandardMaterial color="#6b5039" roughness={0.74} />
      </mesh>
    </group>
  );
}

function WindowFrame({
  skyMode,
  skyDiscovered,
  onToggleSky,
}: {
  skyMode: SkyMode;
  skyDiscovered: boolean;
  onToggleSky: () => void;
}) {
  const depth = 0.22;
  const centerX = WALL_X - depth / 2 + 0.02;
  return (
    <group>
      <mesh position={[centerX, y0 - 0.02, WINDOW_CENTER_Z]} receiveShadow>
        <boxGeometry args={[depth, 0.06, z1 - z0 + 0.1]} />
        <meshStandardMaterial color="#e5dccd" roughness={0.82} />
      </mesh>
      <mesh position={[centerX, y1 + 0.02, WINDOW_CENTER_Z]}>
        <boxGeometry args={[depth, 0.06, z1 - z0 + 0.1]} />
        <meshStandardMaterial color="#e5dccd" roughness={0.82} />
      </mesh>
      <mesh position={[centerX, WINDOW_CENTER_Y, z0 - 0.02]}>
        <boxGeometry args={[depth, y1 - y0 + 0.1, 0.06]} />
        <meshStandardMaterial color="#e5dccd" roughness={0.82} />
      </mesh>
      <mesh position={[centerX, WINDOW_CENTER_Y, z1 + 0.02]}>
        <boxGeometry args={[depth, y1 - y0 + 0.1, 0.06]} />
        <meshStandardMaterial color="#e5dccd" roughness={0.82} />
      </mesh>

      {[z0 + 0.035, z1 - 0.035].map((z) => (
        <mesh key={z} position={[WALL_X + 0.035, WINDOW_CENTER_Y, z]} castShadow>
          <boxGeometry args={[0.07, y1 - y0 - 0.02, 0.07]} />
          <meshStandardMaterial color="#5f4531" roughness={0.62} />
        </mesh>
      ))}
      {[y0 + 0.035, y1 - 0.035].map((y) => (
        <mesh key={y} position={[WALL_X + 0.035, y, WINDOW_CENTER_Z]}>
          <boxGeometry args={[0.07, 0.07, z1 - z0 - 0.02]} />
          <meshStandardMaterial color="#5f4531" roughness={0.62} />
        </mesh>
      ))}
      <mesh position={[WALL_X + 0.045, WINDOW_CENTER_Y, WINDOW_CENTER_Z]}>
        <boxGeometry args={[0.045, y1 - y0 - 0.07, 0.04]} />
        <meshStandardMaterial color="#5f4531" roughness={0.62} />
      </mesh>
      <mesh position={[WALL_X + 0.045, WINDOW_CENTER_Y, WINDOW_CENTER_Z]}>
        <boxGeometry args={[0.045, 0.04, z1 - z0 - 0.07]} />
        <meshStandardMaterial color="#5f4531" roughness={0.62} />
      </mesh>

      <mesh position={[WALL_X + 0.13, y0 - 0.05, WINDOW_CENTER_Z]} castShadow receiveShadow>
        <boxGeometry args={[0.3, 0.06, z1 - z0 + 0.34]} />
        <meshStandardMaterial color="#efe7d8" roughness={0.7} />
      </mesh>
      <mesh position={[WALL_X + 0.1, y0 - 0.14, WINDOW_CENTER_Z]} castShadow>
        <boxGeometry args={[0.16, 0.12, z1 - z0 + 0.2]} />
        <meshStandardMaterial color="#d8ccb8" roughness={0.82} />
      </mesh>

      <Hotspot
        label={SKY_LABELS[skyMode]}
        position={[WALL_X + 0.04, WINDOW_CENTER_Y, WINDOW_CENTER_Z]}
        labelOffset={[0, 1.02, 0]}
        undiscovered={!skyDiscovered}
        beaconOffset={[0.12, 0.48, 0]}
        onActivate={onToggleSky}
      >
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[z1 - z0 - 0.06, y1 - y0 - 0.06]} />
          <meshStandardMaterial
            color="#d7e5e6"
            roughness={0.08}
            metalness={0.32}
            transparent
            opacity={0.1}
            depthWrite={false}
          />
        </mesh>
      </Hotspot>
    </group>
  );
}

function Sky({ mode }: { mode: SkyMode }) {
  const { skyDuskTexture, skyNightTexture, skyDawnTexture } = useDecorTextures();
  const duskRef = useRef<THREE.MeshBasicMaterial>(null);
  const nightRef = useRef<THREE.MeshBasicMaterial>(null);
  const dawnRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (duskRef.current) duskRef.current.opacity = THREE.MathUtils.damp(duskRef.current.opacity, mode === 'dusk' ? 1 : 0, 3.2, dt);
    if (nightRef.current) nightRef.current.opacity = THREE.MathUtils.damp(nightRef.current.opacity, mode === 'night' ? 1 : 0, 3.2, dt);
    if (dawnRef.current) dawnRef.current.opacity = THREE.MathUtils.damp(dawnRef.current.opacity, mode === 'dawn' ? 1 : 0, 3.2, dt);
  });

  return (
    <group>
      <mesh position={[WALL_X - 0.56, WINDOW_CENTER_Y, WINDOW_CENTER_Z]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[z1 - z0 + 2.6, y1 - y0 + 2.2]} />
        <meshBasicMaterial ref={duskRef} map={skyDuskTexture} toneMapped={false} transparent opacity={1} depthWrite={false} />
      </mesh>
      <mesh position={[WALL_X - 0.54, WINDOW_CENTER_Y, WINDOW_CENTER_Z]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[z1 - z0 + 2.6, y1 - y0 + 2.2]} />
        <meshBasicMaterial ref={nightRef} map={skyNightTexture} toneMapped={false} transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh position={[WALL_X - 0.52, WINDOW_CENTER_Y, WINDOW_CENTER_Z]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[z1 - z0 + 2.6, y1 - y0 + 2.2]} />
        <meshBasicMaterial ref={dawnRef} map={skyDawnTexture} toneMapped={false} transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Curtains({
  open,
  undiscovered,
  onToggle,
}: {
  open: boolean;
  undiscovered: boolean;
  onToggle: () => void;
}) {
  const { curtainTexture } = useDecorTextures();
  const leftRef = useRef<THREE.Mesh>(null);
  const rightRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = open ? 0.22 : 1;
    const breeze = open ? Math.sin(clock.elapsedTime * 1.15) * 0.025 : 0;
    if (leftRef.current) {
      leftRef.current.scale.x = THREE.MathUtils.damp(leftRef.current.scale.x, target, 4.5, dt);
      leftRef.current.rotation.z = THREE.MathUtils.damp(leftRef.current.rotation.z, breeze, 3, dt);
    }
    if (rightRef.current) {
      rightRef.current.scale.x = THREE.MathUtils.damp(rightRef.current.scale.x, target, 4.5, dt);
      rightRef.current.rotation.z = THREE.MathUtils.damp(rightRef.current.rotation.z, -breeze * 0.9, 3, dt);
    }
  });

  const leftGeometry = useCurtainGeometry('left');
  const rightGeometry = useCurtainGeometry('right');

  return (
    <group>
      <mesh position={[-3.86, 3.16, WINDOW_CENTER_Z]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 2.95, 10]} />
        <meshStandardMaterial color="#8d6a3f" metalness={0.55} roughness={0.34} />
      </mesh>
      {[WINDOW_CENTER_Z - 1.49, WINDOW_CENTER_Z + 1.49].map((z) => (
        <mesh key={z} position={[-3.86, 3.16, z]}>
          <sphereGeometry args={[0.045, 14, 12]} />
          <meshStandardMaterial color="#8d6a3f" metalness={0.55} roughness={0.34} />
        </mesh>
      ))}
      <Hotspot
        label={open ? 'Tutup tirai' : 'Buka tirai'}
        onActivate={onToggle}
        position={[-3.88, 2.08, z0 - 0.22]}
        labelOffset={[0, 1.2, 0]}
        undiscovered={undiscovered}
        beaconOffset={[0.12, 0.78, 0.3]}
      >
        <mesh ref={leftRef} geometry={leftGeometry} rotation={[0, Math.PI / 2, 0]} castShadow>
          <meshStandardMaterial map={curtainTexture} roughness={0.92} side={THREE.DoubleSide} color="#f6dfd0" />
        </mesh>
      </Hotspot>
      <Hotspot
        label={open ? 'Tutup tirai' : 'Buka tirai'}
        onActivate={onToggle}
        position={[-3.88, 2.08, z1 + 0.22]}
        labelOffset={[0, 1.2, 0]}
      >
        <mesh ref={rightRef} geometry={rightGeometry} rotation={[0, Math.PI / 2, 0]} castShadow>
          <meshStandardMaterial map={curtainTexture} roughness={0.92} side={THREE.DoubleSide} color="#f6dfd0" />
        </mesh>
      </Hotspot>
    </group>
  );
}

function useCurtainGeometry(side: 'left' | 'right') {
  return useMemo(() => {
    const width = 1.42;
    const height = 2.08;
    const geometry = new THREE.PlaneGeometry(width, height, 30, 2);
    geometry.translate(side === 'left' ? -width / 2 : width / 2, 0, 0);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const u = side === 'left' ? (x + width) / width : x / width;
      position.setZ(i, Math.sin(u * Math.PI * 6.5) * 0.03);
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    return geometry;
  }, [side]);
}

function WindowSeat({ undiscovered, onRest }: { undiscovered: boolean; onRest: () => void }) {
  return (
    <group>
      <Hotspot
        label="Duduk sebentar di bangku jendela"
        onActivate={onRest}
        position={[-3.6, 0.42, WINDOW_CENTER_Z]}
        labelOffset={[0.25, 0.56, 0]}
        undiscovered={undiscovered}
        beaconOffset={[0.28, 0.36, -0.35]}
      >
        <mesh position={[0, -0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.66, 0.4, 2.16]} />
          <meshStandardMaterial color="#6d4e37" roughness={0.8} />
        </mesh>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.09, 2.2]} />
          <meshStandardMaterial color="#d9a6a2" roughness={0.88} />
        </mesh>
        <mesh position={[-0.35, 0.28, -0.55]} rotation={[0.1, 0.2, -0.35]} castShadow>
          <boxGeometry args={[0.16, 0.42, 0.42]} />
          <meshStandardMaterial color="#e9dcc8" roughness={0.92} />
        </mesh>
        <mesh position={[-0.33, 0.3, 0.52]} rotation={[0.08, -0.18, -0.28]} castShadow>
          <boxGeometry args={[0.16, 0.44, 0.44]} />
          <meshStandardMaterial color="#b9c4ae" roughness={0.92} />
        </mesh>
        <mesh position={[0.08, 0.08, 0.92]} rotation={[0, 0.08, 0]} castShadow>
          <boxGeometry args={[0.46, 0.1, 0.62]} />
          <meshStandardMaterial color="#cf9a8f" roughness={0.95} />
        </mesh>
        <mesh position={[0.08, 0.14, 0.92]} rotation={[0, 0.08, 0]}>
          <boxGeometry args={[0.4, 0.04, 0.5]} />
          <meshStandardMaterial color="#e8ddc9" roughness={0.95} />
        </mesh>
        <mesh position={[0.1, 0.1, -0.38]} castShadow>
          <cylinderGeometry args={[0.055, 0.048, 0.11, 16]} />
          <meshStandardMaterial color="#efe8dc" roughness={0.42} />
        </mesh>
      </Hotspot>

      <group position={[-3.15, 0.2, 2.86]} rotation={[0, -0.4, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.19, 0.16, 0.36, 18]} />
          <meshStandardMaterial color="#c9a878" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.18, 0]}>
          <torusGeometry args={[0.19, 0.018, 8, 20]} />
          <meshStandardMaterial color="#b08f5f" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[0.2, 0.08, 0.2]} />
          <meshStandardMaterial color="#d9c2a0" roughness={0.95} />
        </mesh>
      </group>
    </group>
  );
}

function SillPlants({
  watered,
  undiscovered,
  onWater,
}: {
  watered: boolean;
  undiscovered: boolean;
  onWater: () => void;
}) {
  const plantRef = useRef<THREE.Group>(null);
  const flowerRef = useRef<THREE.Group>(null);
  const canRef = useRef<THREE.Group>(null);
  const dropsRef = useRef<THREE.Group>(null);
  const growth = useRef(watered ? 1 : 0.56);
  const pourTimer = useRef(0);
  const wasWatered = useRef(watered);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (watered && !wasWatered.current) {
      pourTimer.current = 1.9;
    }
    wasWatered.current = watered;

    if (pourTimer.current > 0) {
      pourTimer.current = Math.max(0, pourTimer.current - dt);
    }

    const activePour = pourTimer.current > 0.35 && pourTimer.current < 1.65;
    const isMovingToPlant = pourTimer.current > 0;

    growth.current = THREE.MathUtils.damp(growth.current, watered ? 1 : 0.56, 2.8, dt);
    if (plantRef.current) {
      plantRef.current.scale.setScalar(growth.current);
      plantRef.current.rotation.z = watered ? Math.sin(clock.elapsedTime * 1.4) * 0.035 : 0;
    }
    if (flowerRef.current) {
      const flowerTarget = watered ? 1 : 0.001;
      const next = THREE.MathUtils.damp(flowerRef.current.scale.x || 0.001, flowerTarget, 3.2, dt);
      flowerRef.current.scale.setScalar(next);
    }
    if (canRef.current) {
      const targetPos = isMovingToPlant
        ? new THREE.Vector3(-3.68, 1.66, 3.62)
        : new THREE.Vector3(-3.42, 0.545, 4.86);
      const targetRotZ = activePour ? 0.58 : 0;
      const targetRotY = isMovingToPlant ? Math.PI : 0.4;
      canRef.current.position.lerp(targetPos, Math.min(1, dt * 4.5));
      canRef.current.rotation.z = THREE.MathUtils.damp(canRef.current.rotation.z, targetRotZ, 5, dt);
      canRef.current.rotation.y = THREE.MathUtils.damp(canRef.current.rotation.y, targetRotY, 4.5, dt);
    }
    if (dropsRef.current) {
      dropsRef.current.visible = activePour;
      if (activePour) {
        dropsRef.current.children.forEach((child, idx) => {
          const cycle = (clock.elapsedTime * 2.8 + idx * 0.22) % 1;
          child.position.y = -cycle * 0.24;
          child.position.x = -0.02 - cycle * 0.08;
          const s = Math.sin(cycle * Math.PI);
          child.scale.setScalar(0.5 + s * 0.7);
        });
      }
    }
  });

  return (
    <group>
      <Hotspot
        label={watered ? 'Tanaman sudah disiram' : 'Siram tanaman'}
        onActivate={watered ? undefined : onWater}
        position={[-3.98, 1.28, 3.62]}
        labelOffset={[0, 0.6, 0]}
        disabled={watered}
        undiscovered={undiscovered}
        beaconOffset={[0.08, 0.48, 0]}
      >
        <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.085, 0.065, 0.18, 18]} />
          <meshStandardMaterial color="#b98a6a" roughness={0.84} />
        </mesh>
        <mesh position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.078, 0.078, 0.012, 16]} />
          <meshStandardMaterial color={watered ? '#291d15' : '#3a2c22'} roughness={watered ? 0.55 : 1} />
        </mesh>
        <group ref={plantRef} position={[0, 0.16, 0]}>
          {[0, 1, 2, 3, 4].map((i) => {
            const angle = (i / 5) * Math.PI * 2 + 0.4;
            const height = 0.26 + (i % 3) * 0.06;
            return (
              <group key={i} rotation={[0.12 * Math.cos(angle), angle, 0.12 * Math.sin(angle)]}>
                <mesh position={[0, height / 2, 0]} castShadow>
                  <cylinderGeometry args={[0.006, 0.008, height, 5]} />
                  <meshStandardMaterial color="#4c6b47" roughness={0.85} />
                </mesh>
                {[0, 1, 2].map((leaf) => (
                  <mesh
                    key={leaf}
                    position={[0.035 * (leaf % 2 === 0 ? 1 : -1), height * (0.42 + leaf * 0.18), 0.01]}
                    rotation={[0.5, (leaf - 1) * 0.8, 0.4]}
                    scale={[0.055, 0.016, 0.032]}
                  >
                    <sphereGeometry args={[1, 8, 8]} />
                    <meshStandardMaterial color="#5b7c53" roughness={0.8} side={THREE.DoubleSide} />
                  </mesh>
                ))}
              </group>
            );
          })}
          <group ref={flowerRef} scale={watered ? 1 : 0.001}>
            {[0, 1, 2, 3].map((i) => {
              const angle = (i / 4) * Math.PI * 2 + 0.6;
              const x = Math.cos(angle) * 0.09;
              const z = Math.sin(angle) * 0.09;
              const y = 0.3 + (i % 2) * 0.08;
              return (
                <group key={i} position={[x, y, z]}>
                  {[0, 1, 2, 3, 4].map((petal) => (
                    <mesh
                      key={petal}
                      position={[Math.cos((petal / 5) * Math.PI * 2) * 0.02, 0, Math.sin((petal / 5) * Math.PI * 2) * 0.02]}
                      scale={[0.026, 0.008, 0.016]}
                    >
                      <sphereGeometry args={[1, 8, 8]} />
                      <meshStandardMaterial color="#e08fa2" roughness={0.7} />
                    </mesh>
                  ))}
                  <mesh>
                    <sphereGeometry args={[0.012, 8, 8]} />
                    <meshStandardMaterial color="#f0c869" roughness={0.6} />
                  </mesh>
                </group>
              );
            })}
          </group>
        </group>
      </Hotspot>

      <group position={[-3.98, 1.28, 4.78]}>
        <mesh position={[0, 0.1, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.058, 0.2, 16]} />
          <meshStandardMaterial color="#d6cbb8" roughness={0.78} />
        </mesh>
        {Array.from({ length: 7 }).map((_, i) => {
          const t = i / 7;
          return (
            <mesh
              key={i}
              position={[0.02 + t * 0.06, 0.2 - t * 0.34, (i % 2 ? 0.05 : -0.05) * (1 - t * 0.4)]}
              rotation={[0.2, i, 0.5 - t * 0.4]}
              scale={[0.055, 0.014, 0.032]}
            >
              <sphereGeometry args={[1, 8, 8]} />
              <meshStandardMaterial color={i % 2 ? '#5c7d54' : '#7d9a70'} roughness={0.82} />
            </mesh>
          );
        })}
      </group>

      <group ref={canRef} position={[-3.42, 0.545, 4.86]} rotation={[0, 0.4, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.09, 0.11, 0.16, 18]} />
          <meshStandardMaterial color="#9fb3a4" roughness={0.44} metalness={0.4} />
        </mesh>
        <mesh position={[0.13, 0.03, 0]} rotation={[0, 0, -0.5]}>
          <cylinderGeometry args={[0.012, 0.02, 0.2, 10]} />
          <meshStandardMaterial color="#9fb3a4" roughness={0.44} metalness={0.4} />
        </mesh>
        <mesh position={[-0.09, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.07, 0.012, 8, 14, Math.PI]} />
          <meshStandardMaterial color="#9fb3a4" roughness={0.44} metalness={0.4} />
        </mesh>
        <group ref={dropsRef} position={[0.21, 0.09, 0]} visible={false}>
          {[0, 1, 2, 3].map((drop) => (
            <mesh key={drop}>
              <sphereGeometry args={[0.01, 6, 6]} />
              <meshStandardMaterial color="#b4dcff" transparent opacity={0.85} roughness={0.15} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

function HangingPlanter() {
  const leaves = useMemo(
    () =>
      Array.from({ length: 9 }).map((_, i) => {
        const angle = (i / 9) * Math.PI * 2;
        const radius = 0.1 + (i % 3) * 0.03;
        return {
          position: [Math.cos(angle) * radius, -0.1 - (i % 4) * 0.055, Math.sin(angle) * radius] as [number, number, number],
          rotation: [0.4, angle, 0.9] as [number, number, number],
          scale: [0.045, 0.02, 0.07] as [number, number, number],
        };
      }),
    []
  );

  return (
    <group position={[-3.35, 3.05, 5.75]}>
      <mesh position={[0, 0.87, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 1.75, 5]} />
        <meshStandardMaterial color="#b49a76" roughness={0.9} />
      </mesh>
      <mesh castShadow>
        <cylinderGeometry args={[0.14, 0.1, 0.18, 16, 1, true]} />
        <meshStandardMaterial color="#cfb18c" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {leaves.map((leaf, i) => (
        <mesh key={i} position={leaf.position} rotation={leaf.rotation} scale={leaf.scale}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshStandardMaterial color={i % 2 ? '#587a52' : '#6f8f60'} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function WindowLight({ open, mode }: { open: boolean; mode: SkyMode }) {
  const lightRef = useRef<THREE.PointLight>(null);
  const targetColor = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    if (!lightRef.current) return;
    const modeScale = mode === 'night' ? 0.55 : mode === 'dawn' ? 1.15 : 1;
    const target = (open ? 1.95 : 0.34) * modeScale;
    lightRef.current.intensity = THREE.MathUtils.damp(lightRef.current.intensity, target, 2.4, delta);
    targetColor.set(mode === 'night' ? '#9db7d8' : mode === 'dawn' ? '#ffd9b8' : '#ffb888');
    lightRef.current.color.lerp(targetColor, Math.min(1, delta * 2.4));
  });

  return (
    <>
      <pointLight
        ref={lightRef}
        position={[-3.5, 2.1, WINDOW_CENTER_Z]}
        color="#ffb888"
        intensity={0.34}
        distance={6.5}
        decay={2}
      />
      <pointLight
        position={[-3.2, 1.2, WINDOW_CENTER_Z]}
        color={mode === 'night' ? '#7f9dc4' : mode === 'dawn' ? '#ffe0c2' : '#ffd0a0'}
        intensity={0.5}
        distance={3.2}
        decay={2}
      />
    </>
  );
}
