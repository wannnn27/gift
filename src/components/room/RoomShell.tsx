import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ROOM } from '../../data/roomLayout';
import { useDecorTextures, useWallpaper } from './decorTextures';

/**
 * The parts of the flat that every zone shares: the painted right wall, the front
 * wall with its doorway, baseboards, ceiling, beams, pendant lamps and the rug.
 */
export default function RoomShell() {
  const { rugTexture } = useDecorTextures();

  return (
    <group>
      <RightWall />
      <FrontWallWithDoor />
      <CornerTrims />
      <CeilingAndBeams />
      <Rug texture={rugTexture} />
      <Pendant position={[1.9, 3.35, 3.3]} cord={[3.95, 4.58]} on />
      <Pendant position={[-1.85, 3.42, 6.35]} cord={[3.95, 4.58]} on dim />
    </group>
  );
}

function RightWall() {
  const wallpaper = useWallpaper(2.4, 2.0);
  const length = ROOM.frontZ - ROOM.joinZ;
  return (
    <group>
      <mesh position={[ROOM.halfWidth, 2.35, (ROOM.joinZ + ROOM.frontZ) / 2]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[length, 4.9]} />
        <meshStandardMaterial map={wallpaper} roughness={0.94} />
      </mesh>
      <mesh position={[ROOM.halfWidth - 0.04, 0.075, (ROOM.joinZ + ROOM.frontZ) / 2]} receiveShadow>
        <boxGeometry args={[0.08, 0.16, length]} />
        <meshStandardMaterial color="#6b5039" roughness={0.74} />
      </mesh>
    </group>
  );
}

function FrontWallWithDoor() {
  const wallpaper = useWallpaper(3.4, 2.0);
  const { door } = ROOM;
  const rightWidth = ROOM.halfWidth - door.x1;
  const leftWidth = door.x0 + ROOM.halfWidth;
  const lintelHeight = ROOM.wallTop - door.height;

  return (
    <group>
      {/* Wall right of the door */}
      <mesh position={[(door.x1 + ROOM.halfWidth) / 2, 2.35, ROOM.frontZ]} rotation={[0, Math.PI, 0]} receiveShadow>
        <planeGeometry args={[rightWidth, 4.9]} />
        <meshStandardMaterial map={wallpaper} roughness={0.94} />
      </mesh>
      {/* Wall left of the door */}
      <mesh position={[(door.x0 - ROOM.halfWidth) / 2, 2.35, ROOM.frontZ]} rotation={[0, Math.PI, 0]} receiveShadow>
        <planeGeometry args={[leftWidth, 4.9]} />
        <meshStandardMaterial map={wallpaper} roughness={0.94} />
      </mesh>
      {/* Lintel above the door */}
      <mesh position={[(door.x0 + door.x1) / 2, door.height + lintelHeight / 2, ROOM.frontZ]} rotation={[0, Math.PI, 0]} receiveShadow>
        <planeGeometry args={[door.x1 - door.x0, lintelHeight]} />
        <meshStandardMaterial map={wallpaper} roughness={0.94} />
      </mesh>

      {/* Baseboards, split around the doorway */}
      <mesh position={[(door.x1 + ROOM.halfWidth) / 2, 0.075, ROOM.frontZ - 0.04]} receiveShadow>
        <boxGeometry args={[rightWidth, 0.16, 0.08]} />
        <meshStandardMaterial color="#6b5039" roughness={0.74} />
      </mesh>
      <mesh position={[(door.x0 - ROOM.halfWidth) / 2, 0.075, ROOM.frontZ - 0.04]} receiveShadow>
        <boxGeometry args={[leftWidth, 0.16, 0.08]} />
        <meshStandardMaterial color="#6b5039" roughness={0.74} />
      </mesh>
    </group>
  );
}

function CornerTrims() {
  return (
    <group>
      {[ROOM.halfWidth, -ROOM.halfWidth].map((x) => (
        <mesh key={x} position={[x * 0.995, 2.35, ROOM.joinZ + 0.02]} castShadow>
          <boxGeometry args={[0.14, 4.9, 0.14]} />
          <meshStandardMaterial color="#63482f" roughness={0.72} />
        </mesh>
      ))}
      {[ROOM.halfWidth, -ROOM.halfWidth].map((x) => (
        <mesh key={`front-${x}`} position={[x * 0.995, 2.35, ROOM.frontZ - 0.03]} castShadow>
          <boxGeometry args={[0.14, 4.9, 0.14]} />
          <meshStandardMaterial color="#63482f" roughness={0.72} />
        </mesh>
      ))}
    </group>
  );
}

function CeilingAndBeams() {
  return (
    <group>
      <mesh position={[0, ROOM.ceilingY, (ROOM.apexZ + ROOM.frontZ) / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[ROOM.halfWidth * 2 + 0.2, ROOM.frontZ - ROOM.apexZ + 0.2]} />
        <meshStandardMaterial color="#241b16" roughness={1} />
      </mesh>
      {[3.3, 6.35].map((z) => (
        <mesh key={z} position={[0, ROOM.ceilingY - 0.2, z]} castShadow>
          <boxGeometry args={[ROOM.halfWidth * 2, 0.2, 0.18]} />
          <meshStandardMaterial color="#4a3524" roughness={0.86} />
        </mesh>
      ))}
    </group>
  );
}

function Rug({ texture }: { texture: THREE.Texture }) {
  return (
    <group position={[0.1, 0.003, 4.3]}>
      <mesh receiveShadow>
        <boxGeometry args={[5.0, 0.012, 3.6]} />
        <meshStandardMaterial map={texture} roughness={0.96} />
      </mesh>
    </group>
  );
}

function Pendant({
  position,
  cord,
  on,
  dim,
}: {
  position: [number, number, number];
  cord: [number, number];
  on: boolean;
  dim?: boolean;
}) {
  const shadeRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!shadeRef.current) return;
    const target = on ? 1 : 0.92;
    shadeRef.current.scale.lerp(new THREE.Vector3(target, target, target), Math.min(1, delta * 3));
  });

  const cordLength = cord[1] - cord[0];
  return (
    <group position={position}>
      <mesh position={[0, cordLength / 2, 0]}>
        <cylinderGeometry args={[0.008, 0.008, cordLength, 6]} />
        <meshStandardMaterial color="#2b2420" roughness={0.9} />
      </mesh>
      <group ref={shadeRef}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <coneGeometry args={[0.24, 0.22, 20, 1, true]} />
          <meshStandardMaterial color="#e7ddce" roughness={0.5} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <sphereGeometry args={[0.075, 14, 12]} />
          <meshStandardMaterial
            color={on ? '#fff2cc' : '#8a8073'}
            emissive={on ? '#ffd88a' : '#000000'}
            emissiveIntensity={on ? 2.2 : 0}
            roughness={0.2}
          />
        </mesh>
      </group>
      {on && (
        <pointLight
          position={[0, -0.02, 0]}
          color="#ffd9a0"
          intensity={dim ? 1.1 : 1.8}
          distance={dim ? 4.6 : 6.4}
          decay={2}
        />
      )}
    </group>
  );
}
