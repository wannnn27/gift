import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ROOM, type MomentId, type RoomVisualState } from '../../data/roomLayout';
import { useDecorTextures } from './decorTextures';
import Hotspot from './Hotspot';

type Props = {
  state: RoomVisualState;
  discovered: Set<MomentId>;
  onOpenDoor: () => void;
  onTakeKeys: () => void;
  onLookMirror: () => void;
  walking?: boolean;
};

const { x0, x1, height } = ROOM.door;
const FRONT_Z = ROOM.frontZ;
const DOOR_CENTER_X = (x0 + x1) / 2;

/** A small plaque so the doorway says out loud what the whole flat means. */
function useSignTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#5d422e';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#c9a878';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 484, 132);
    ctx.fillStyle = '#f6e8cc';
    ctx.font = 'italic 62px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('rumah kita', 256, 104);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }, []);
}

/**
 * The entry corner: the front door, a console with keys, a round mirror and the
 * coat hooks. Opening the door ends the visit with the farewell letter.
 */
export default function DoorZone({ state, discovered, onOpenDoor, onTakeKeys, onLookMirror, walking }: Props) {
  return (
    <group>
      <DoorFrame />
      <Door walking={walking} open={state.doorOpen} undiscovered={!discovered.has('door-farewell')} onOpen={onOpenDoor} />
      {!walking && <HallwayGlow on={state.doorOpen} />}
      <Console
        keysTaken={state.keysTaken}
        undiscovered={!discovered.has('door-keys')}
        onTakeKeys={onTakeKeys}
      />
      <Mirror undiscovered={!discovered.has('door-mirror')} onLook={onLookMirror} />
      <Plaque />
      <CoatHooks />
      <DoorMat />
      <Sconce />
    </group>
  );
}

function DoorFrame() {
  return (
    <group>
      {[x0 - 0.03, x1 + 0.03].map((x) => (
        <mesh key={x} position={[x, height / 2, FRONT_Z - 0.06]} castShadow>
          <boxGeometry args={[0.1, height + 0.08, 0.1]} />
          <meshStandardMaterial color="#5d422e" roughness={0.66} />
        </mesh>
      ))}
      <mesh position={[DOOR_CENTER_X, height + 0.04, FRONT_Z - 0.06]} castShadow>
        <boxGeometry args={[x1 - x0 + 0.26, 0.1, 0.1]} />
        <meshStandardMaterial color="#5d422e" roughness={0.66} />
      </mesh>
      {/* Threshold */}
      <mesh position={[DOOR_CENTER_X, 0.02, FRONT_Z - 0.05]} receiveShadow>
        <boxGeometry args={[x1 - x0 + 0.1, 0.04, 0.22]} />
        <meshStandardMaterial color="#8a6a49" roughness={0.8} />
      </mesh>
    </group>
  );
}

function Door({ open, undiscovered, onOpen, walking }: { walking?: boolean; open: boolean; undiscovered: boolean; onOpen: () => void }) {
  const doorRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!doorRef.current) return;
    doorRef.current.rotation.y = THREE.MathUtils.damp(doorRef.current.rotation.y, open ? -1.5 : 0, 3.2, delta);
  });

  return (
    <group ref={doorRef} position={[x1, 0, FRONT_Z - 0.08]}>
      <Hotspot
        label={open ? (walking ? 'Tutup pintu' : 'Melangkah ke teras malam') : 'Buka pintu menuju teras malam'}
        onActivate={onOpen}
        position={[-(x1 - x0) / 2, height / 2, 0]}
        labelOffset={[0, 0.7, 0]}
        undiscovered={undiscovered}
        beaconOffset={[-0.36, 0.14, -0.14]}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[x1 - x0 - 0.04, height - 0.04, 0.06]} />
          <meshStandardMaterial color="#8b6b4a" roughness={0.72} />
        </mesh>
        {/* Recessed panels */}
        {[
          { y: -0.52, h: 0.8 },
          { y: 0.5, h: 0.72 },
        ].map((panel) => (
          <mesh key={panel.y} position={[0, panel.y, -0.032]}>
            <boxGeometry args={[0.72, panel.h, 0.014]} />
            <meshStandardMaterial color="#7d5f41" roughness={0.78} />
          </mesh>
        ))}
        {/* Handle */}
        <mesh position={[-0.46, 0.02, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.06, 12]} />
          <meshStandardMaterial color="#b9975f" metalness={0.6} roughness={0.32} />
        </mesh>
        <mesh position={[-0.46, 0.02, -0.09]}>
          <sphereGeometry args={[0.035, 14, 12]} />
          <meshStandardMaterial color="#c9a76b" metalness={0.6} roughness={0.3} />
        </mesh>
        {/* Letter slot */}
        <mesh position={[0, 0.24, -0.032]}>
          <boxGeometry args={[0.3, 0.035, 0.01]} />
          <meshStandardMaterial color="#3a2e25" metalness={0.4} roughness={0.5} />
        </mesh>
      </Hotspot>
    </group>
  );
}

function HallwayGlow({ on }: { on: boolean }) {
  const { doorGlowTexture } = useDecorTextures();
  const lightRef = useRef<THREE.PointLight>(null);
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((_, delta) => {
    if (lightRef.current) lightRef.current.intensity = THREE.MathUtils.damp(lightRef.current.intensity, on ? 2.6 : 0, 2.2, delta);
    if (materialRef.current) materialRef.current.opacity = THREE.MathUtils.damp(materialRef.current.opacity, on ? 1 : 0.15, 2.4, delta);
  });

  return (
    <group>
      <mesh position={[DOOR_CENTER_X, height / 2, FRONT_Z + 0.2]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[x1 - x0 + 0.04, height + 0.1]} />
        <meshBasicMaterial ref={materialRef} map={doorGlowTexture} toneMapped={false} transparent opacity={0.15} />
      </mesh>
      <pointLight ref={lightRef} position={[DOOR_CENTER_X, 1.5, FRONT_Z + 0.35]} color="#ffcf92" intensity={0} distance={6} decay={2} />
    </group>
  );
}

function Console({
  keysTaken,
  undiscovered,
  onTakeKeys,
}: {
  keysTaken: boolean;
  undiscovered: boolean;
  onTakeKeys: () => void;
}) {
  const keysRef = useRef<THREE.Group>(null);
  const lift = useRef(keysTaken ? 1 : 0);
  const { walnutTexture } = useDecorTextures();

  useFrame(({ clock }, delta) => {
    if (!keysRef.current) return;
    const dt = Math.min(delta, 0.05);
    lift.current = THREE.MathUtils.damp(lift.current, keysTaken ? 1 : 0, 3.6, dt);
    // Keys rest on the console top (local y = 0) and smoothly lift + shrink away when taken
    keysRef.current.position.y = lift.current * (0.22 + Math.sin(clock.elapsedTime * 3) * 0.015);
    keysRef.current.rotation.y = lift.current * 1.6;
    const s = Math.max(0.001, 1 - Math.max(0, (lift.current - 0.35) / 0.65));
    keysRef.current.scale.setScalar(s);
    keysRef.current.visible = s > 0.01;
  });

  return (
    <group>
      {/* Console table */}
      <mesh position={[-3.78, 0.83, 7.13]} castShadow receiveShadow>
        <boxGeometry args={[0.66, 0.05, 0.48]} />
        <meshStandardMaterial map={walnutTexture} color="#b5967a" roughness={0.62} />
      </mesh>
      <mesh position={[-3.78, 0.24, 7.13]} receiveShadow>
        <boxGeometry args={[0.58, 0.035, 0.4]} />
        <meshStandardMaterial map={walnutTexture} color="#9e8268" roughness={0.72} />
      </mesh>
      {[
        [-0.28, -0.19],
        [0.28, -0.19],
        [-0.28, 0.19],
        [0.28, 0.19],
      ].map(([x, z], index) => (
        <mesh key={index} position={[-3.78 + x, 0.41, 7.13 + z]} castShadow>
          <boxGeometry args={[0.045, 0.8, 0.045]} />
          <meshStandardMaterial color="#4a3424" roughness={0.72} />
        </mesh>
      ))}
      {/* Ceramic bowl */}
      <mesh position={[-3.86, 0.9, 7.06]} castShadow>
        <cylinderGeometry args={[0.11, 0.075, 0.09, 20]} />
        <meshStandardMaterial color="#55655b" roughness={0.52} />
      </mesh>
      <mesh position={[-3.86, 0.945, 7.06]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.095, 20]} />
        <meshStandardMaterial color="#3b4741" roughness={0.78} />
      </mesh>

      {/* Keys resting on the console table beside the bowl */}
      <Hotspot
        label={keysTaken ? 'Kunci sudah diambil' : 'Ambil kunci'}
        onActivate={onTakeKeys}
        disabled={keysTaken}
        position={[-3.72, 0.862, 7.2]}
        labelOffset={[0, 0.22, 0]}
        undiscovered={undiscovered}
        beaconOffset={[0, 0.12, -0.05]}
      >
        <group ref={keysRef}>
          {[0, 1, 2].map((index) => (
            <group key={index} position={[index * 0.035, 0.006 + index * 0.008, index * 0.02]} rotation={[-Math.PI / 2, 0, index * 0.7]}>
              <mesh>
                <torusGeometry args={[0.019, 0.005, 6, 14]} />
                <meshStandardMaterial color="#c2a05f" metalness={0.72} roughness={0.26} />
              </mesh>
              <mesh position={[0, -0.038, 0]}>
                <boxGeometry args={[0.008, 0.06, 0.006]} />
                <meshStandardMaterial color="#c2a05f" metalness={0.72} roughness={0.26} />
              </mesh>
              <mesh position={[0.012, -0.062, 0]}>
                <boxGeometry args={[0.018, 0.008, 0.006]} />
                <meshStandardMaterial color="#c2a05f" metalness={0.72} roughness={0.26} />
              </mesh>
            </group>
          ))}
        </group>
      </Hotspot>

      {/* Candle + little vase */}
      <group position={[-3.97, 0.855, 7.3]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.035, 0.04, 0.02, 14]} />
          <meshStandardMaterial color="#b9975f" metalness={0.4} roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.08, 0]} castShadow>
          <cylinderGeometry args={[0.026, 0.026, 0.14, 12]} />
          <meshStandardMaterial color="#f4e3c4" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.163, 0]}>
          <coneGeometry args={[0.012, 0.04, 8]} />
          <meshBasicMaterial color="#ffe6a1" />
        </mesh>
        <pointLight position={[0, 0.19, 0]} color="#ffb45e" intensity={0.5} distance={1.2} decay={2} />
      </group>
      <group position={[-3.58, 0.855, 7.26]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.038, 0.05, 0.12, 14]} />
          <meshStandardMaterial color="#c7b8a0" roughness={0.5} />
        </mesh>
        {[0, 1, 2].map((index) => (
          <group key={index} rotation={[0, 0, (index - 1) * 0.24]}>
            <mesh position={[0, 0.16, 0]}>
              <cylinderGeometry args={[0.004, 0.004, 0.2, 5]} />
              <meshStandardMaterial color="#8f7a5c" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.27, 0]}>
              <sphereGeometry args={[0.02, 8, 8]} />
              <meshStandardMaterial color={index % 2 ? '#d8c8a8' : '#c9a2a0'} roughness={0.9} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function Mirror({ undiscovered, onLook }: { undiscovered: boolean; onLook: () => void }) {
  const { mirrorTexture } = useDecorTextures();
  return (
    <Hotspot
      label="Lihat cermin"
      onActivate={onLook}
      position={[-3.78, 2.12, FRONT_Z - 0.04]}
      labelOffset={[0, 0.36, 0]}
      undiscovered={undiscovered}
      beaconOffset={[0, 0.32, -0.08]}
    >
      <mesh castShadow>
        <torusGeometry args={[0.27, 0.025, 10, 32]} />
        <meshStandardMaterial color="#b9975f" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, -0.006]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[0.258, 40]} />
        <meshStandardMaterial color="#ffffff" map={mirrorTexture} metalness={0.62} roughness={0.14} />
      </mesh>
      <mesh position={[0, -0.34, 0]}>
        <boxGeometry args={[0.06, 0.16, 0.02]} />
        <meshStandardMaterial color="#b9975f" metalness={0.55} roughness={0.35} />
      </mesh>
    </Hotspot>
  );
}

function Plaque() {
  const signTexture = useSignTexture();
  return (
    <group position={[DOOR_CENTER_X, height + 0.3, FRONT_Z - 0.045]}>
      <mesh castShadow>
        <boxGeometry args={[0.66, 0.21, 0.03]} />
        <meshStandardMaterial color="#5d422e" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0, -0.018]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.6, 0.18]} />
        <meshStandardMaterial map={signTexture} roughness={0.76} />
      </mesh>
    </group>
  );
}

function CoatHooks() {
  return (
    <group position={[-1.72, 2.02, FRONT_Z - 0.05]}>
      <mesh castShadow>
        <boxGeometry args={[0.7, 0.12, 0.035]} />
        <meshStandardMaterial color="#5d422e" roughness={0.7} />
      </mesh>
      {[-0.22, 0, 0.22].map((x) => (
        <group key={x} position={[x, 0, -0.04]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.14, 8]} />
            <meshStandardMaterial color="#b9975f" metalness={0.55} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, -0.08]}>
            <sphereGeometry args={[0.022, 10, 8]} />
            <meshStandardMaterial color="#b9975f" metalness={0.55} roughness={0.35} />
          </mesh>
        </group>
      ))}
      {/* Tote bag and scarf */}
      <group position={[-0.16, -0.32, -0.06]}>
        <mesh castShadow>
          <boxGeometry args={[0.22, 0.3, 0.07]} />
          <meshStandardMaterial color="#cfb28c" roughness={0.94} />
        </mesh>
        <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.07, 0.008, 6, 16, Math.PI]} />
          <meshStandardMaterial color="#a98a66" roughness={0.9} />
        </mesh>
      </group>
      <mesh position={[0.2, -0.3, -0.05]} rotation={[0, 0, 0.08]} castShadow>
        <boxGeometry args={[0.11, 0.52, 0.035]} />
        <meshStandardMaterial color="#9aa98f" roughness={0.96} />
      </mesh>
    </group>
  );
}

function DoorMat() {
  return (
    <group position={[-2.85, 0, 7.16]}>
      <mesh position={[0, 0.012, 0]} receiveShadow>
        <boxGeometry args={[0.88, 0.024, 0.46]} />
        <meshStandardMaterial color="#7d6a54" roughness={0.98} />
      </mesh>
      {/* A pair of shoes waiting by the door */}
      {[
        { x: -0.22, z: 0.02, color: '#d9a6a2' },
        { x: 0.02, z: 0.06, color: '#d9a6a2' },
      ].map((shoe, index) => (
        <group key={index} position={[shoe.x, 0.04, shoe.z]} rotation={[0, index === 0 ? 0.12 : -0.16, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.13, 0.06, 0.27]} />
            <meshStandardMaterial color={shoe.color} roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.035, -0.07]} castShadow>
            <boxGeometry args={[0.13, 0.05, 0.13]} />
            <meshStandardMaterial color="#e8c9c4" roughness={0.95} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Sconce() {
  const lightRef = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (!lightRef.current) return;
    const flicker = 0.82 + Math.sin(clock.elapsedTime * 7.3) * 0.06 + Math.sin(clock.elapsedTime * 11.1) * 0.04;
    lightRef.current.intensity = 0.55 * flicker;
  });

  return (
    <group position={[-3.78, 2.63, FRONT_Z - 0.14]}>
      <mesh position={[0, 0, 0.06]}>
        <boxGeometry args={[0.05, 0.05, 0.14]} />
        <meshStandardMaterial color="#b9975f" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.07, 0]} castShadow>
        <coneGeometry args={[0.11, 0.12, 18, 1, true]} />
        <meshStandardMaterial color="#f0e3cd" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <sphereGeometry args={[0.035, 10, 8]} />
        <meshStandardMaterial color="#fff1c9" emissive="#ffc987" emissiveIntensity={2.2} roughness={0.2} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 0.0, -0.1]} color="#ffc987" intensity={0.55} distance={2.6} decay={2} />
    </group>
  );
}
