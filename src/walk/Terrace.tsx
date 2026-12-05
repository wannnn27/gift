import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { ROOM } from '../data/roomLayout';
import Model from '../components/Model';
import Interactable from './Interactable';

const { x0, x1, height } = ROOM.door;
const Z0 = ROOM.frontZ + 0.12;
export const TERRACE = { x0: -4.1, x1: 1.5, z1: 11.8 };

/** A night terrace behind the front door: deck, railing, moon, lamps and a place to sit. */
export default function Terrace({ onStargaze }: { onStargaze: () => void }) {
  const width = TERRACE.x1 - TERRACE.x0;
  const depth = TERRACE.z1 - Z0;
  const cx = (TERRACE.x0 + TERRACE.x1) / 2;

  const stars = useMemo(() => {
    const points: number[] = [];
    for (let i = 0; i < 700; i++) {
      const a = i * 2.39996;
      const h = ((i * 97) % 700) / 700;
      const r = Math.sqrt(1 - h * h) * 19;
      points.push(cx + Math.cos(a) * r, 1 + h * 18, 9 + Math.sin(a) * r);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return geometry;
  }, [cx]);

  const wall: [number, number, number, number][] = [
    // centre x, centre y, width, height
    [(TERRACE.x0 + x0) / 2, 2.3, x0 - TERRACE.x0, 4.6],
    [(x1 + 4.1) / 2, 2.3, 4.1 - x1, 4.6],
    [(x0 + x1) / 2, (height + 4.6) / 2, x1 - x0, 4.6 - height],
  ];

  return (
    <group>
      <mesh position={[cx, 0, 9]}>
        <sphereGeometry args={[22, 32, 20]} />
        <meshBasicMaterial color="#101a36" side={THREE.BackSide} />
      </mesh>
      <points geometry={stars}>
        <pointsMaterial color="#fff4d6" size={0.14} sizeAttenuation />
      </points>
      <mesh position={[-3, 5.2, 18]}>
        <sphereGeometry args={[0.9, 32, 24]} />
        <meshBasicMaterial color="#fff1c9" toneMapped={false} />
      </mesh>

      {wall.map(([x, y, w, h]) => (
        <mesh key={`${x}-${y}`} position={[x, y, ROOM.frontZ + 0.06]} receiveShadow>
          <planeGeometry args={[w, h]} />
          <meshStandardMaterial color="#8c6f62" roughness={0.95} />
        </mesh>
      ))}

      <mesh position={[0, -0.003, 15]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[26, 14.6]} />
        <meshBasicMaterial color="#0b1020" />
      </mesh>

      {/* Deck boards */}
      {Array.from({ length: 22 }).map((_, i) => (
        <mesh key={i} position={[cx, -0.02, ROOM.frontZ + 0.1 + i * 0.194]} receiveShadow>
          <boxGeometry args={[width, 0.055, 0.182]} />
          <meshStandardMaterial color={i % 3 ? '#8a6344' : '#7a553a'} roughness={0.7} />
        </mesh>
      ))}

      {/* Railing */}
      {[
        { x: cx, z: TERRACE.z1, w: width, turn: 0 },
        { x: TERRACE.x0, z: Z0 + depth / 2, w: depth, turn: Math.PI / 2 },
        { x: TERRACE.x1, z: Z0 + depth / 2, w: depth, turn: Math.PI / 2 },
      ].map((side) => (
        <group key={`${side.x}-${side.z}`} position={[side.x, 0, side.z]} rotation={[0, side.turn, 0]}>
          <RoundedBox args={[side.w, 0.07, 0.11]} radius={0.025} position={[0, 0.9, 0]} castShadow>
            <meshStandardMaterial color="#c8a47c" roughness={0.55} />
          </RoundedBox>
          {Array.from({ length: Math.round(side.w / 0.24) + 1 }).map((_, i, all) => (
            <mesh key={i} position={[-side.w / 2 + (i * side.w) / (all.length - 1), 0.45, 0]} castShadow>
              <cylinderGeometry args={[0.022, 0.028, 0.86, 12]} />
              <meshStandardMaterial color="#e9ddc8" roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}

      {/* String lights */}
      {Array.from({ length: 19 }).map((_, i) => {
        const t = i / 18;
        return (
          <mesh key={i} position={[TERRACE.x0 + t * width, 2.45 - Math.sin(t * Math.PI * 3) ** 2 * 0.22, TERRACE.z1]}>
            <sphereGeometry args={[0.035, 12, 10]} />
            <meshBasicMaterial color="#ffd58a" toneMapped={false} />
          </mesh>
        );
      })}
      {[TERRACE.x0 + 0.05, TERRACE.x1 - 0.05].map((x) => (
        <mesh key={x} position={[x, 1.25, TERRACE.z1]} castShadow>
          <cylinderGeometry args={[0.04, 0.05, 2.5, 14]} />
          <meshStandardMaterial color="#3d2c20" roughness={0.7} />
        </mesh>
      ))}

      <Model file="GlamVelvetSofa" height={0.82} position={[0.15, 0, 11.15]} rotation={[0, Math.PI, 0]} />
      <Model file="SheenChair" height={0.88} position={[0.75, 0, 9.4]} rotation={[0, -Math.PI / 2, 0]} />
      <Model file="DiffuseTransmissionPlant" height={0.95} position={[-3.65, 0, 11.25]} />
      <Model file="DiffuseTransmissionPlant" height={0.7} position={[-3.7, 0, 8.2]} />

      {/* Round table with a candle lantern */}
      <group position={[-0.35, 0, 9.9]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.045, 36]} />
          <meshPhysicalMaterial color="#6e4a33" roughness={0.35} clearcoat={0.5} />
        </mesh>
        <mesh position={[0, 0.25, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.12, 0.5, 20]} />
          <meshStandardMaterial color="#3d2c20" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.64, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.22, 24, 1, true]} />
          <meshPhysicalMaterial color="#ffffff" transparent opacity={0.25} roughness={0.03} envMapIntensity={4} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.6, 0]}>
          <sphereGeometry args={[0.032, 14, 12]} />
          <meshBasicMaterial color="#ffc766" toneMapped={false} />
        </mesh>
        <pointLight position={[0, 0.8, 0]} color="#ffbe70" intensity={2.2} distance={5} decay={2} />
      </group>

      <pointLight position={[-2.85, 2.5, 8.2]} color="#ffd29a" intensity={3} distance={6} decay={2} />
      <directionalLight position={[-4, 6, 14]} target-position={[0, 0, 9]} color="#8fa8e8" intensity={0.35} />
      <Interactable position={[-1.6, 1.4, 11.3]} label="Pandangi bintang dan pamit" onActivate={onStargaze} />
    </group>
  );
}
