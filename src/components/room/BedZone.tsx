import { useMemo, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ROOM, type MomentId, type RoomVisualState } from '../../data/roomLayout';
import { useDecorTextures } from './decorTextures';
import Hotspot from './Hotspot';
import { fabricBump, usePillowGeometry, useQuiltGeometry } from '../realism';

type Props = {
  state: RoomVisualState;
  discovered: Set<MomentId>;
  onToggleBedLamp: () => void;
  onOpenGift: () => void;
  onTouchBunny: () => void;
};

const BED_X = 0.6;
const FRONT_Z = ROOM.frontZ;

/**
 * The bed side of the room: quilted bed, nightstand lamp, plush bunny and a small
 * gift box that opens when you touch it.
 */
export default function BedZone({ state, discovered, onToggleBedLamp, onOpenGift, onTouchBunny }: Props) {
  return (
    <group>
      <BedFrame />
      <Headboard />
      <Bedding />
      <Nightstand
        lampOn={state.bedLampOn}
        undiscovered={!discovered.has('bed-lamp')}
        onToggleLamp={onToggleBedLamp}
      />
      <GiftBox
        open={state.giftOpen}
        undiscovered={!discovered.has('bed-gift')}
        onOpen={onOpenGift}
      />
      <PlushBunny
        hopToken={state.bunnyHopToken}
        undiscovered={!discovered.has('bed-bunny')}
        onTouch={onTouchBunny}
      />
      <FairyLights />
      <PaperStars />
      <WallPrintsAboveBed />
      <Slippers />
      <BedLampLight on={state.bedLampOn} />
    </group>
  );
}

function BedFrame() {
  const { walnutTexture } = useDecorTextures();
  return (
    <group position={[BED_X, 0, 6.52]}>
      {/* Base */}
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.0, 0.3, 2.12]} />
        <meshStandardMaterial map={walnutTexture} color="#9e8268" roughness={0.68} />
      </mesh>
      {/* Upholstered footboard lip */}
      <mesh position={[0, 0.38, -1.02]} castShadow>
        <boxGeometry args={[3.0, 0.24, 0.1]} />
        <meshStandardMaterial color="#7d5a45" roughness={0.8} />
      </mesh>
      {/* Legs */}
      {[
        [-1.4, -0.95],
        [1.4, -0.95],
        [-1.4, 0.95],
        [1.4, 0.95],
      ].map(([x, z], index) => (
        <mesh key={index} position={[x, 0.05, z]} castShadow>
          <boxGeometry args={[0.12, 0.1, 0.12]} />
          <meshStandardMaterial color="#4a3424" roughness={0.7} />
        </mesh>
      ))}
      {/* Mattress */}
      <mesh position={[0, 0.44, -0.02]} castShadow receiveShadow>
        <boxGeometry args={[2.92, 0.28, 2.0]} />
        <meshStandardMaterial color="#f1e9da" roughness={0.94} />
      </mesh>
    </group>
  );
}

function Headboard() {
  return (
    <group position={[BED_X, 0, FRONT_Z - 0.09]}>
      <RoundedBox args={[3.0, 1.0, 0.08]} radius={0.035} position={[0, 0.95, 0.02]} castShadow receiveShadow>
        <meshStandardMaterial color="#8d5a55" roughness={0.95} bumpMap={fabricBump()} bumpScale={0.6} />
      </RoundedBox>
      {/* Padded velvet channels */}
      {Array.from({ length: 11 }).map((_, index) => (
        <mesh key={index} position={[-1.3 + index * 0.26, 1.02, -0.02]} scale={[1, 1, 0.6]} castShadow receiveShadow>
          <capsuleGeometry args={[0.128, 0.62, 8, 20]} />
          <meshPhysicalMaterial color="#a9645f" roughness={0.86} sheen={1} sheenColor="#e9aca2" sheenRoughness={0.45} />
        </mesh>
      ))}
      {/* Wooden posts */}
      {[-1.5, 1.5].map((x) => (
        <group key={x} position={[x, 0, 0.02]}>
          <mesh position={[0, 0.8, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.07, 1.6, 20]} />
            <meshPhysicalMaterial color="#5b4130" roughness={0.5} clearcoat={0.4} />
          </mesh>
          <mesh position={[0, 1.65, 0]} castShadow>
            <sphereGeometry args={[0.085, 24, 18]} />
            <meshPhysicalMaterial color="#7a5739" roughness={0.38} clearcoat={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function SoftPillow({ size, color, position, rotation }: {
  size: [number, number, number];
  color: string;
  position: [number, number, number];
  rotation: [number, number, number];
}) {
  const geometry = usePillowGeometry(...size);
  return (
    <mesh geometry={geometry} position={position} rotation={rotation} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.96} bumpMap={fabricBump()} bumpScale={0.5} />
    </mesh>
  );
}

function Bedding() {
  const { quiltTexture } = useDecorTextures();
  const quilt = useQuiltGeometry(2.94, 1.72);
  return (
    <group>
      <mesh geometry={quilt} position={[BED_X, 0.65, 6.46]} castShadow receiveShadow>
        <meshStandardMaterial map={quiltTexture} roughness={0.97} bumpMap={fabricBump()} bumpScale={0.5} side={THREE.DoubleSide} />
      </mesh>
      {/* Folded blanket */}
      <SoftPillow size={[2.5, 0.17, 0.62]} color="#c79c69" position={[BED_X - 0.1, 0.75, 5.92]} rotation={[0, 0.02, 0]} />
      <SoftPillow size={[2.42, 0.07, 0.3]} color="#e9ddc4" position={[BED_X - 0.1, 0.83, 6.02]} rotation={[0, 0.02, 0]} />
      <SoftPillow size={[0.84, 0.25, 0.52]} color="#f6f0e3" position={[BED_X - 0.72, 0.84, 7.18]} rotation={[0.42, 0.05, 0.03]} />
      <SoftPillow size={[0.84, 0.25, 0.52]} color="#ecdfc8" position={[BED_X + 0.16, 0.84, 7.19]} rotation={[0.46, -0.03, -0.02]} />
      <SoftPillow size={[0.56, 0.22, 0.44]} color="#c99a93" position={[BED_X + 1.0, 0.83, 7.08]} rotation={[0.4, 0.18, 0.12]} />
    </group>
  );
}

function Nightstand({
  lampOn,
  undiscovered,
  onToggleLamp,
}: {
  lampOn: boolean;
  undiscovered: boolean;
  onToggleLamp: () => void;
}) {
  const shadeRef = useRef<THREE.MeshStandardMaterial>(null);
  const { clockFaceTexture, walnutTexture } = useDecorTextures();

  useFrame((_, delta) => {
    if (!shadeRef.current) return;
    shadeRef.current.emissiveIntensity = THREE.MathUtils.damp(shadeRef.current.emissiveIntensity, lampOn ? 1.6 : 0, 4, delta);
  });

  return (
    <group position={[-1.48, 0, 7.22]}>
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.54, 0.05, 0.52]} />
        <meshStandardMaterial map={walnutTexture} color="#b5967a" roughness={0.64} />
      </mesh>
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.46, 0.46]} />
        <meshStandardMaterial map={walnutTexture} color="#9e8268" roughness={0.72} />
      </mesh>
      <mesh position={[-0.245, 0.38, 0]} castShadow>
        <boxGeometry args={[0.02, 0.22, 0.4]} />
        <meshStandardMaterial color="#e7dac4" roughness={0.82} />
      </mesh>
      <mesh position={[-0.26, 0.38, 0]}>
        <sphereGeometry args={[0.018, 10, 10]} />
        <meshStandardMaterial color="#b9975f" metalness={0.55} roughness={0.35} />
      </mesh>
      {[
        [-0.2, -0.2],
        [0.2, -0.2],
        [-0.2, 0.2],
        [0.2, 0.2],
      ].map(([x, z], index) => (
        <mesh key={index} position={[x, 0.035, z]}>
          <boxGeometry args={[0.05, 0.07, 0.05]} />
          <meshStandardMaterial color="#4a3424" roughness={0.7} />
        </mesh>
      ))}

      {/* Bedside lamp */}
      <Hotspot
        label={lampOn ? 'Matikan lampu tidur' : 'Nyalakan lampu tidur'}
        onActivate={onToggleLamp}
        position={[0.05, 0.575, 0.06]}
        labelOffset={[0, 0.5, 0]}
        undiscovered={undiscovered}
        beaconOffset={[0, 0.42, -0.08]}
      >
        <mesh position={[0, 0.02, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.09, 0.04, 18]} />
          <meshStandardMaterial color="#b9975f" metalness={0.4} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.2, 8]} />
          <meshStandardMaterial color="#a98d5f" metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.27, 0]} castShadow>
          <coneGeometry args={[0.13, 0.17, 22, 1, true]} />
          <meshStandardMaterial
            ref={shadeRef}
            color="#f4e4c6"
            emissive="#ffcc82"
            emissiveIntensity={0}
            roughness={0.78}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0.235, 0]}>
          <sphereGeometry args={[0.035, 12, 10]} />
          <meshBasicMaterial color={lampOn ? '#fff0c4' : '#6d6357'} />
        </mesh>
        {lampOn && <pointLight position={[0, 0.3, 0]} color="#ffc47a" intensity={2.2} distance={4.2} decay={2} />}
      </Hotspot>

      {/* Mug and a small clock */}
      <mesh position={[0.17, 0.62, -0.14]} castShadow>
        <cylinderGeometry args={[0.045, 0.04, 0.09, 14]} />
        <meshStandardMaterial color="#e8dfd0" roughness={0.5} />
      </mesh>
      <mesh position={[0.17, 0.62, -0.11]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.028, 0.008, 6, 12, Math.PI]} />
        <meshStandardMaterial color="#e8dfd0" roughness={0.5} />
      </mesh>
      <mesh position={[-0.17, 0.63, 0.14]} rotation={[0, 0.4, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 0.03, 18]} />
        <meshStandardMaterial color="#7d927a" roughness={0.7} />
      </mesh>
      <mesh position={[-0.17, 0.646, 0.14]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.052, 24]} />
        <meshStandardMaterial map={clockFaceTexture} roughness={0.65} />
      </mesh>
    </group>
  );
}

function GiftBox({
  open,
  undiscovered,
  onOpen,
}: {
  open: boolean;
  undiscovered: boolean;
  onOpen: () => void;
}) {
  const lidRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!lidRef.current) return;
    const targetY = open ? 0.26 : 0;
    const targetRot = open ? -0.5 : 0;
    lidRef.current.position.y = THREE.MathUtils.damp(lidRef.current.position.y, targetY, 4.5, delta);
    lidRef.current.rotation.z = THREE.MathUtils.damp(lidRef.current.rotation.z, targetRot, 4, delta);
  });

  return (
    <group position={[1.52, 0.695, 6.42]}>
      <Hotspot
        label={open ? 'Lihat isi kotak hadiah' : 'Buka kotak hadiah'}
        onActivate={onOpen}
        position={[0, 0.11, 0]}
        labelOffset={[0, 0.42, 0]}
        undiscovered={undiscovered}
        beaconOffset={[0, 0.3, -0.08]}
      >
        <RoundedBox args={[0.32, 0.22, 0.28]} radius={0.018} castShadow receiveShadow>
          <meshStandardMaterial color="#efe1ca" roughness={0.82} />
        </RoundedBox>
        {/* Ribbons */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.34, 0.225, 0.045]} />
          <meshStandardMaterial color="#b4696a" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.045, 0.225, 0.3]} />
          <meshStandardMaterial color="#b4696a" roughness={0.7} />
        </mesh>
        {/* Lid + bow */}
        <group ref={lidRef}>
          <RoundedBox args={[0.35, 0.05, 0.31]} radius={0.012} position={[0, 0.13, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#f6ead6" roughness={0.82} />
          </RoundedBox>
          <mesh position={[0, 0.13, 0]} castShadow>
            <boxGeometry args={[0.36, 0.055, 0.05]} />
            <meshStandardMaterial color="#b4696a" roughness={0.7} />
          </mesh>
          {[-0.055, 0.055].map((x, index) => (
            <mesh key={x} position={[x, 0.19, 0]} rotation={[0, 0, index === 0 ? 0.5 : -0.5]} castShadow>
              <torusGeometry args={[0.05, 0.016, 8, 16]} />
              <meshStandardMaterial color="#c07d7d" roughness={0.65} />
            </mesh>
          ))}
        </group>
        {/* Glow inside */}
        {open && (
          <pointLight position={[0, 0.18, 0]} color="#ffd6a0" intensity={0.55} distance={1.0} decay={2} />
        )}
      </Hotspot>
      {open && <GiftMotes />}
    </group>
  );
}

function GiftMotes() {
  const groupRef = useRef<THREE.Group>(null);
  const motes = useMemo(
    () =>
      Array.from({ length: 9 }).map((_, index) => ({
        offset: index * 0.34,
        x: (index % 3) * 0.06 - 0.06,
        z: (index % 2) * 0.05 - 0.02,
        scale: 0.015 + (index % 3) * 0.004,
      })),
    []
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.children.forEach((child, index) => {
      const mote = motes[index];
      const t = (clock.elapsedTime + mote.offset) % 2.6;
      const progress = t / 2.6;
      child.position.y = 0.15 + progress * 0.62;
      child.position.x = mote.x + Math.sin(clock.elapsedTime * 2.2 + index) * 0.025;
      const material = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
      if (material) material.opacity = Math.sin(progress * Math.PI) * 0.9;
    });
  });

  return (
    <group ref={groupRef}>
      {motes.map((mote, index) => (
        <mesh key={index} position={[mote.x, 0.15, mote.z]} scale={mote.scale}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshBasicMaterial color={index % 2 ? '#ffe3a3' : '#f2c4ba'} transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function PlushBunny({
  hopToken,
  undiscovered,
  onTouch,
}: {
  hopToken: number;
  undiscovered: boolean;
  onTouch: () => void;
}) {
  const bunnyRef = useRef<THREE.Group>(null);
  const hopTimer = useRef(0);
  const lastToken = useRef(hopToken);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (hopToken !== lastToken.current) {
      lastToken.current = hopToken;
      hopTimer.current = 0.75;
    }
    if (hopTimer.current > 0) {
      hopTimer.current = Math.max(0, hopTimer.current - dt);
    }
    if (bunnyRef.current) {
      const p = hopTimer.current > 0 ? Math.sin((1 - hopTimer.current / 0.75) * Math.PI) : 0;
      bunnyRef.current.position.y = p * 0.1;
      bunnyRef.current.scale.set(1 + p * 0.06, 1 - p * 0.05, 1 + p * 0.06);
    }
  });

  return (
    <Hotspot
      label="Sapa kelinci penjaga kasur"
      onActivate={onTouch}
      position={[-0.32, 0.7, 6.98]}
      rotation={[0, Math.PI + 0.4, 0]}
      labelOffset={[0, 0.62, 0]}
      undiscovered={undiscovered}
      beaconOffset={[0, 0.56, 0]}
    >
      <group ref={bunnyRef}>
        {(
          [
            // position, scale, colour
            [[0, 0.11, 0], [0.13, 0.145, 0.115], '#e9dcc8'],
            [[0, 0.105, 0.07], [0.08, 0.095, 0.058], '#f8f0e2'],
            [[0, 0.3, 0.01], [0.108, 0.1, 0.098], '#efe4d2'],
            [[-0.035, 0.272, 0.09], [0.044, 0.034, 0.032], '#f8f0e2'],
            [[0.035, 0.272, 0.09], [0.044, 0.034, 0.032], '#f8f0e2'],
            [[-0.12, 0.13, 0.04], [0.038, 0.082, 0.042], '#e9dcc8'],
            [[0.12, 0.13, 0.04], [0.038, 0.082, 0.042], '#e9dcc8'],
            [[-0.085, 0.025, 0.1], [0.055, 0.036, 0.085], '#efe4d2'],
            [[0.085, 0.025, 0.1], [0.055, 0.036, 0.085], '#efe4d2'],
            [[0, 0.09, -0.115], [0.048, 0.048, 0.048], '#fbf6ec'],
          ] as [[number, number, number], [number, number, number], string][]
        ).map(([position, scale, color], index) => (
          <mesh key={index} position={position} scale={scale} castShadow receiveShadow>
            <sphereGeometry args={[1, 28, 22]} />
            <meshPhysicalMaterial color={color} roughness={1} sheen={1} sheenColor="#fff6e6" sheenRoughness={0.7} bumpMap={fabricBump()} bumpScale={1.4} />
          </mesh>
        ))}
        {[-0.052, 0.052].map((x) => (
          <group key={x} position={[x, 0.45, -0.01]} rotation={[0, 0, x < 0 ? 0.16 : -0.24]}>
            <mesh scale={[1, 1, 0.55]} castShadow>
              <capsuleGeometry args={[0.032, 0.12, 8, 18]} />
              <meshPhysicalMaterial color="#efe4d2" roughness={1} sheen={1} sheenColor="#fff6e6" />
            </mesh>
            <mesh position={[0, 0, 0.015]} scale={[1, 1, 0.3]}>
              <capsuleGeometry args={[0.017, 0.105, 6, 14]} />
              <meshStandardMaterial color="#e3aca6" roughness={0.9} />
            </mesh>
          </group>
        ))}
        {[-0.038, 0.038].map((x) => (
          <mesh key={x} position={[x, 0.32, 0.098]}>
            <sphereGeometry args={[0.013, 16, 14]} />
            <meshPhysicalMaterial color="#241a14" roughness={0.08} clearcoat={1} />
          </mesh>
        ))}
        <mesh position={[0, 0.288, 0.124]}>
          <sphereGeometry args={[0.012, 14, 12]} />
          <meshStandardMaterial color="#c98f86" roughness={0.45} />
        </mesh>
        {/* Neck ribbon */}
        <mesh position={[0, 0.213, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.075, 0.011, 10, 36]} />
          <meshPhysicalMaterial color="#a8474f" roughness={0.5} sheen={0.8} />
        </mesh>
        {[-0.028, 0.028].map((x) => (
          <mesh key={x} position={[x, 0.208, 0.094]} rotation={[0, 0, x < 0 ? -Math.PI / 2 : Math.PI / 2]}>
            <coneGeometry args={[0.025, 0.05, 14]} />
            <meshPhysicalMaterial color="#a8474f" roughness={0.5} sheen={0.8} />
          </mesh>
        ))}
      </group>
    </Hotspot>
  );
}

function FairyLights() {
  const bulbs = useMemo(() => {
    const result: [number, number, number][] = [];
    const total = 18;
    for (let index = 0; index <= total; index++) {
      const t = index / total;
      const x = -1.5 + t * 4.0;
      const y = 3.02 - Math.sin(t * Math.PI) * 0.22;
      result.push([x, y, FRONT_Z - 0.06]);
    }
    return result;
  }, []);

  const curve = useMemo(() => new THREE.CatmullRomCurve3(bulbs.map((p) => new THREE.Vector3(...p))), [bulbs]);

  return (
    <group>
      <mesh>
        <tubeGeometry args={[curve, 60, 0.006, 5, false]} />
        <meshStandardMaterial color="#2b2420" roughness={0.9} />
      </mesh>
      {bulbs.map((p, index) => (
        <group key={index} position={p}>
          <mesh>
            <sphereGeometry args={[0.028, 10, 8]} />
            <meshStandardMaterial
              color="#fff0c8"
              emissive="#ffcb7a"
              emissiveIntensity={2.1}
              roughness={0.2}
              transparent
              opacity={0.94}
            />
          </mesh>
          {index % 5 === 0 && <pointLight color="#ffd79a" intensity={0.5} distance={1.8} decay={2.4} />}
        </group>
      ))}
    </group>
  );
}

function PaperStars() {
  return (
    <group>
      {[
        [-1.45, 3.42, 7.4],
        [-0.75, 3.62, 7.42],
        [2.35, 3.5, 7.4],
      ].map((position, index) => (
        <group key={index} position={position as [number, number, number]}>
          <mesh position={[0, 0.26, 0]}>
            <cylinderGeometry args={[0.004, 0.004, 0.5, 5]} />
            <meshStandardMaterial color="#b49a76" roughness={0.9} />
          </mesh>
          <mesh castShadow>
            <octahedronGeometry args={[0.13, 0]} />
            <meshStandardMaterial
              color="#f8e9c8"
              emissive="#ffdc9a"
              emissiveIntensity={0.55}
              roughness={0.85}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function WallPrintsAboveBed() {
  return (
    <group>
      {[
        { x: 0.1, y: 2.42, w: 0.5, h: 0.62, color: '#c9a2a0', accent: '#e8dcc4' },
        { x: 0.92, y: 2.35, w: 0.42, h: 0.52, color: '#93a48c', accent: '#f0e3c8' },
      ].map((print) => (
        <group key={print.x} position={[print.x, print.y, FRONT_Z - 0.035]}>
          <mesh castShadow>
            <boxGeometry args={[print.w, print.h, 0.03]} />
            <meshStandardMaterial color="#5d422e" roughness={0.68} />
          </mesh>
          <mesh position={[0, 0, -0.018]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[print.w - 0.09, print.h - 0.09]} />
            <meshStandardMaterial color="#efe6d5" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.03, -0.021]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[print.w - 0.18, print.h - 0.22]} />
            <meshStandardMaterial color={print.color} roughness={0.9} />
          </mesh>
          <mesh position={[0, -print.h / 2 + 0.14, -0.024]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[0.05, 18]} />
            <meshStandardMaterial color={print.accent} roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Slippers() {
  return (
    <group position={[2.45, 0, 6.86]}>
      {[-0.09, 0.09].map((offset, index) => (
        <group key={offset} position={[offset, 0.03, index * 0.05]} rotation={[0, index === 0 ? 0.2 : -0.15, 0]}>
          <RoundedBox args={[0.13, 0.055, 0.27]} radius={0.027} castShadow>
            <meshStandardMaterial color={index === 0 ? '#d9a6a2' : '#b9c4ae'} roughness={0.95} />
          </RoundedBox>
          <mesh position={[0, 0.026, -0.055]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.1, 0.6]} castShadow>
            <capsuleGeometry args={[0.065, 0.03, 8, 20]} />
            <meshStandardMaterial color={index === 0 ? '#e8c9c4' : '#c9d2bf'} roughness={0.95} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function BedLampLight({ on }: { on: boolean }) {
  const lightRef = useRef<THREE.PointLight>(null);
  useFrame((_, delta) => {
    if (!lightRef.current) return;
    lightRef.current.intensity = THREE.MathUtils.damp(lightRef.current.intensity, on ? 1.4 : 0, 3, delta);
  });
  return <pointLight ref={lightRef} position={[-1.4, 1.15, 7.0]} color="#ffbd7a" intensity={0} distance={4.5} decay={2} />;
}
