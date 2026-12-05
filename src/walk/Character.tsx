import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import * as THREE from 'three';

export type CharacterRig = {
  pose: (swing: number, reach: number, bob: number, time: number, dt: number) => void;
};

const SKIN = '#f7cfb2';
const HAIR = '#4a2a1d';
const DRESS = '#d9798c';
const CREAM = '#fff3e6';
const RIBBON = '#b8374f';

function Cloth({ color }: { color: string }) {
  return <meshPhysicalMaterial color={color} roughness={0.82} sheen={0.8} sheenColor="#ffffff" sheenRoughness={0.7} side={THREE.DoubleSide} />;
}
function Hair() {
  return <meshPhysicalMaterial color={HAIR} roughness={0.45} sheen={1} sheenColor="#c98a62" sheenRoughness={0.35} side={THREE.DoubleSide} />;
}
function Skin() {
  return <meshStandardMaterial color={SKIN} roughness={0.65} />;
}

function Bow({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.052, 0, 0]} rotation={[0, 0, (side * Math.PI) / 2]} scale={[1, 1, 0.5]} castShadow>
          <coneGeometry args={[0.045, 0.09, 18]} />
          <meshPhysicalMaterial color={RIBBON} roughness={0.4} sheen={1} />
        </mesh>
      ))}
      <mesh>
        <sphereGeometry args={[0.023, 14, 12]} />
        <meshPhysicalMaterial color={RIBBON} roughness={0.4} />
      </mesh>
    </group>
  );
}

/** Chibi girl with long hair, a ribbon and a bell dress. The model faces +z. */
const Character = forwardRef<CharacterRig>(function Character(_, ref) {
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const locks = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const arms = useRef<(THREE.Group | null)[]>([]);
  const dress = useMemo(
    () =>
      new THREE.LatheGeometry(
        [[0.25, 0], [0.235, 0.05], [0.17, 0.17], [0.115, 0.27], [0.125, 0.36], [0.1, 0.43], [0.055, 0.46]].map(
          ([x, y]) => new THREE.Vector2(x, y)
        ),
        40
      ),
    []
  );

  useImperativeHandle(ref, () => ({
    pose(swing, reach, bob, time, dt) {
      legs.current.forEach((leg, i) => {
        if (leg) leg.rotation.x = THREE.MathUtils.damp(leg.rotation.x, i ? -swing : swing, 18, dt);
      });
      arms.current.forEach((arm, i) => {
        if (!arm) return;
        const lift = i === 1 ? Math.sin(reach * Math.PI) * 1.9 : 0;
        arm.rotation.x = THREE.MathUtils.damp(arm.rotation.x, (i ? swing : -swing) * 0.8 - lift, 18, dt);
      });
      if (torso.current) torso.current.position.y = bob;
      if (head.current) head.current.rotation.z = Math.sin(time * 0.9) * 0.035;
      if (locks.current) locks.current.rotation.x = THREE.MathUtils.damp(locks.current.rotation.x, Math.abs(swing) * 0.22, 6, dt);
      // A quick blink every few seconds.
      if (eyes.current) eyes.current.scale.y = time % 3.6 > 3.46 ? 0.12 : 1;
    },
  }));

  return (
    <group>
      {[-0.07, 0.07].map((x, i) => (
        <group key={x} ref={(node) => (legs.current[i] = node)} position={[x, 0.42, 0]}>
          <mesh position={[0, -0.16, 0]} castShadow>
            <capsuleGeometry args={[0.044, 0.22, 8, 16]} />
            <Skin />
          </mesh>
          <mesh position={[0, -0.3, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.047, 0.12, 20]} />
            <Cloth color={CREAM} />
          </mesh>
          <mesh position={[0, -0.375, 0.032]} scale={[1, 0.7, 1.4]} castShadow>
            <sphereGeometry args={[0.065, 22, 16]} />
            <meshPhysicalMaterial color={RIBBON} roughness={0.15} clearcoat={1} />
          </mesh>
          <mesh position={[0, -0.345, 0.045]}>
            <boxGeometry args={[0.1, 0.014, 0.018]} />
            <meshPhysicalMaterial color="#7e2236" roughness={0.2} clearcoat={1} />
          </mesh>
        </group>
      ))}

      <group ref={torso}>
        <mesh geometry={dress} position={[0, 0.36, 0]} castShadow receiveShadow>
          <Cloth color={DRESS} />
        </mesh>
        <mesh position={[0, 0.375, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.238, 0.012, 10, 48]} />
          <Cloth color={CREAM} />
        </mesh>
        <mesh position={[0, 0.808, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.068, 0.022, 10, 32]} />
          <Cloth color={CREAM} />
        </mesh>
        <Bow position={[0, 0.755, 0.115]} scale={0.8} />

        {[-0.135, 0.135].map((x, i) => (
          <group key={x} ref={(node) => (arms.current[i] = node)} position={[x, 0.75, 0]} rotation={[0, 0, x < 0 ? -0.32 : 0.32]}>
            <mesh position={[0, -0.025, 0]} castShadow>
              <sphereGeometry args={[0.064, 20, 16]} />
              <Cloth color={DRESS} />
            </mesh>
            <mesh position={[0, -0.14, 0]} castShadow>
              <capsuleGeometry args={[0.033, 0.17, 6, 14]} />
              <Skin />
            </mesh>
            <mesh position={[0, -0.27, 0]} castShadow>
              <sphereGeometry args={[0.043, 18, 14]} />
              <Skin />
            </mesh>
          </group>
        ))}

        <group ref={head} position={[0, 1.07, 0]}>
          <mesh scale={[1.05, 0.97, 0.98]} castShadow>
            <sphereGeometry args={[0.24, 40, 32]} />
            <Skin />
          </mesh>
          {/* Crown, tipped back to leave the face open */}
          <mesh position={[0, 0.016, -0.012]} rotation={[-0.52, 0, 0]} castShadow>
            <sphereGeometry args={[0.265, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <Hair />
          </mesh>
          {/* Side-swept bangs */}
          {[
            [-0.14, 0.13, 0.17, 0.5],
            [-0.06, 0.165, 0.195, 0.36],
            [0.035, 0.17, 0.196, -0.2],
            [0.125, 0.14, 0.175, -0.55],
          ].map(([x, y, z, tilt]) => (
            <mesh key={x} position={[x, y, z]} rotation={[-0.35, 0, tilt]} scale={[1.35, 0.72, 0.5]}>
              <sphereGeometry args={[0.064, 22, 16]} />
              <Hair />
            </mesh>
          ))}
          {/* Long hair at the back and two front locks */}
          <group ref={locks}>
            <mesh position={[0, -0.14, -0.13]} scale={[1.2, 1, 0.55]} castShadow>
              <capsuleGeometry args={[0.18, 0.25, 12, 30]} />
              <Hair />
            </mesh>
            {[-1, 1].map((side) => (
              <group key={side}>
                <mesh position={[side * 0.225, -0.12, 0.035]} rotation={[0, 0, side * 0.08]} scale={[0.8, 1, 0.8]} castShadow>
                  <capsuleGeometry args={[0.055, 0.25, 8, 18]} />
                  <Hair />
                </mesh>
                <mesh position={[side * 0.15, -0.35, -0.1]} castShadow>
                  <sphereGeometry args={[0.085, 22, 18]} />
                  <Hair />
                </mesh>
              </group>
            ))}
          </group>
          <Bow position={[0.17, 0.215, 0.07]} scale={1.15} />

          <group ref={eyes} position={[0, -0.005, 0]}>
            {[-0.085, 0.085].map((x) => (
              <group key={x} position={[x, 0, 0.222]}>
                <mesh scale={[0.9, 1.2, 0.45]}>
                  <sphereGeometry args={[0.036, 24, 18]} />
                  <meshPhysicalMaterial color="#2c1710" roughness={0.06} clearcoat={1} />
                </mesh>
                {[
                  [0.01, 0.016, 0.0105],
                  [-0.01, -0.014, 0.005],
                ].map(([hx, hy, r]) => (
                  <mesh key={r} position={[hx, hy, 0.017]}>
                    <sphereGeometry args={[r, 12, 10]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                ))}
                <mesh position={[0, 0.016, 0.008]} rotation={[0, 0, 0.28]}>
                  <torusGeometry args={[0.036, 0.0055, 8, 20, Math.PI * 0.82]} />
                  <meshStandardMaterial color="#26130d" />
                </mesh>
              </group>
            ))}
          </group>
          {[-0.135, 0.135].map((x) => (
            <mesh key={x} position={[x, -0.065, 0.19]} rotation={[0, x * 4, 0]} scale={[1, 0.58, 0.22]}>
              <sphereGeometry args={[0.044, 18, 14]} />
              <meshStandardMaterial color="#f08f8f" transparent opacity={0.75} roughness={0.9} />
            </mesh>
          ))}
          <mesh position={[0, -0.075, 0.226]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.027, 0.0055, 8, 20, Math.PI]} />
            <meshStandardMaterial color="#b04a52" roughness={0.5} />
          </mesh>
        </group>
      </group>
    </group>
  );
});

export default Character;
