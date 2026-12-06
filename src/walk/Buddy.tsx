import { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import giftConfig from '../data/giftConfig';
import type { RoomZoneId } from '../data/roomLayout';
import { isWalkable } from './collision';
import { useInteractable } from './Interactable';
import { buddyBus, playerState } from './walkStore';

const SKIN = '#f3c6a5';
const HAIR = '#2b1d17';
const HOODIE = '#e3a73b';
const SHORTS = '#3f5a73';
const SOCK = '#f7f1e6';
const SNEAKER = '#f7f1e6';
const ACCENT = '#c4503a';

/** Where Kiko hangs out in each view of the room. */
const HOME: Record<RoomZoneId, [number, number]> = {
  meja: [-1.2, 2.3],
  jendela: [-2.45, 4.95],
  rak: [2.2, 4.95],
  kasur: [-0.35, 4.75],
  pintu: [-1.9, 6.2],
};
const WANDER: [number, number][] = [
  [-1.2, 2.4], [1.4, 2.4], [0, 3.6], [-2.4, 4.9], [2.2, 5.0], [-0.4, 4.9], [-2.6, 6.2], [0.8, 3.2],
];

const SPEED = 1.15;
const WAVE_DISTANCE = 2.7;
const GREET_COOLDOWN = 30;

const rand = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const turn = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, k);

function Hair() {
  return <meshPhysicalMaterial color={HAIR} roughness={0.5} sheen={1} sheenColor="#7a5a45" sheenRoughness={0.4} />;
}
function Skin() {
  return <meshStandardMaterial color={SKIN} roughness={0.65} />;
}
function Cloth({ color }: { color: string }) {
  return <meshPhysicalMaterial color={color} roughness={0.85} sheen={0.9} sheenColor="#fff2cf" sheenRoughness={0.7} />;
}

type Props = {
  walking: boolean;
  zone: RoomZoneId;
  paused: boolean;
  doorOpen: boolean;
  onTalk: () => void;
};

/**
 * Kiko: a chubby-cheeked chibi boy in a mustard hoodie. He wanders, notices the player,
 * waves, follows when asked, and opens a chat when clicked or reached.
 */
export default function Buddy({ walking, zone, paused, doorOpen, onTalk }: Props) {
  const { camera } = useThree();
  const root = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const smile = useRef<THREE.Mesh>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const arms = useRef<(THREE.Group | null)[]>([]);
  const [bubble, setBubble] = useState<string | null>(null);
  const [hovered, setHovered] = useState(false);
  const bubbleTimer = useRef<number>();

  const start = HOME[zone];
  const s = useRef({
    x: start[0],
    z: start[1],
    face: 0,
    stride: 0,
    target: null as [number, number] | null,
    nextWander: 2,
    nextIdea: 14,
    lastGreet: -GREET_COOLDOWN,
    wave: 0,
    jump: 0,
    handledFive: buddyBus.highFive,
    handledCheer: buddyBus.cheer,
    stuck: 0,
  });

  const latest = useRef({ walking, zone, paused, doorOpen, onTalk });
  latest.current = { walking, zone, paused, doorOpen, onTalk };

  const reach = useInteractable(`Ngobrol dengan ${giftConfig.buddy.name}`, () => latest.current.onTalk());

  const say = (text: string, ms = 3600) => {
    window.clearTimeout(bubbleTimer.current);
    setBubble(text);
    bubbleTimer.current = window.setTimeout(() => setBubble(null), ms);
  };
  useEffect(() => () => window.clearTimeout(bubbleTimer.current), []);
  useEffect(() => () => void (document.body.style.cursor = 'auto'), []);

  // Hide the speech bubble while the chat window shows the same words.
  useEffect(() => {
    if (!buddyBus.chatOpen) return;
    setBubble(null);
  }, [paused]);

  const probe = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const now = clock.elapsedTime;
    const st = s.current;
    const { walking: isWalking, zone: currentZone, doorOpen: open } = latest.current;
    const chatting = buddyBus.chatOpen;

    const playerOutside = playerState.active && playerState.z > 7.6;
    const playerHere = isWalking && playerState.active && !playerOutside;
    const toPlayerX = playerState.x - st.x;
    const toPlayerZ = playerState.z - st.z;
    const playerDistance = Math.hypot(toPlayerX, toPlayerZ);

    // ── Reactions to the chat ──
    if (buddyBus.highFive !== st.handledFive) {
      st.handledFive = buddyBus.highFive;
      st.wave = 1.4;
      st.jump = 1;
    }
    if (buddyBus.cheer !== st.handledCheer) {
      st.handledCheer = buddyBus.cheer;
      st.jump = 0.6;
    }

    // ── Decide where to go ──
    let goal: [number, number] | null = null;
    let stopAt = 0.12;
    if (chatting || latest.current.paused) {
      goal = null;
    } else if (buddyBus.follow && playerHere) {
      goal = [playerState.x + Math.cos(playerState.face) * 0.85 - 0.5, playerState.z + Math.sin(playerState.face) * 0.85 + 0.85];
      stopAt = 0.45;
    } else if (!isWalking) {
      goal = HOME[currentZone];
      // On a narrow (portrait) screen the corner is much tighter: stand closer to the middle.
      if ((camera as THREE.PerspectiveCamera).aspect < 0.9) goal = [goal[0] * 0.4, goal[1] + 0.2];
    } else if (playerOutside) {
      goal = [-2.85, 6.3];
    } else if (playerHere && playerDistance < WAVE_DISTANCE && playerDistance > 1.15 && now - st.lastGreet > GREET_COOLDOWN) {
      // Walk up to say hello.
      goal = [playerState.x, playerState.z];
      stopAt = 1.1;
    } else {
      if (!st.target && now > st.nextWander) {
        const spot = rand(WANDER);
        if (Math.hypot(spot[0] - st.x, spot[1] - st.z) > 0.8) st.target = spot;
        st.nextWander = now + 4 + Math.random() * 6;
      }
      goal = st.target;
    }

    // ── Move, sliding around furniture ──
    let walked = 0;
    if (!isWalkable(st.x, st.z, false)) {
      // Never stay wedged inside furniture: drift back toward the middle of the room.
      const ux = 0 - st.x;
      const uz = 3.2 - st.z;
      const ul = Math.hypot(ux, uz) || 1;
      st.x += (ux / ul) * SPEED * dt;
      st.z += (uz / ul) * SPEED * dt;
      walked = SPEED * dt;
      goal = null;
    }
    if (goal) {
      const dx = goal[0] - st.x;
      const dz = goal[1] - st.z;
      const distance = Math.hypot(dx, dz);
      if (distance > stopAt) {
        const speed = (buddyBus.follow && playerHere ? SPEED * 1.45 : SPEED) * Math.min(1, (distance - stopAt) * 2 + 0.35);
        const step = Math.min(distance - stopAt, speed * dt);
        const nx = st.x + (dx / distance) * step;
        const nz = st.z + (dz / distance) * step;
        const bx = st.x;
        const bz = st.z;
        if (isWalkable(nx, st.z, false)) st.x = nx;
        if (isWalkable(st.x, nz, false)) st.z = nz;
        walked = Math.hypot(st.x - bx, st.z - bz);
        st.face = turn(st.face, Math.atan2(dx, -dz), dt * 10);
        st.stuck = walked < step * 0.15 ? st.stuck + dt : 0;
        if (st.stuck > 0.8) {
          st.target = null;
          st.stuck = 0;
        }
      } else {
        if (goal === st.target) st.target = null;
      }
    }
    // Do not stand inside the player.
    if (playerHere && playerDistance < 0.62 && playerDistance > 0.001) {
      const push = (0.62 - playerDistance) * 0.5;
      const px = st.x - (toPlayerX / playerDistance) * push;
      const pz = st.z - (toPlayerZ / playerDistance) * push;
      if (isWalkable(px, pz, false)) {
        st.x = px;
        st.z = pz;
      }
    }

    // ── Face the one he is talking to ──
    const idleNow = walked < 0.002;
    const social = chatting || (playerHere && playerDistance < 3.2 && idleNow);
    if (idleNow && (social || !isWalking)) {
      // Face the player when she is here, otherwise face whoever is looking at the room.
      const lookX = playerHere ? toPlayerX : camera.position.x - st.x;
      const lookZ = playerHere ? toPlayerZ : camera.position.z - st.z;
      st.face = turn(st.face, Math.atan2(lookX, -lookZ), dt * 8);
    }

    // ── Greetings and idle chatter ──
    if (!chatting && playerHere && playerDistance < WAVE_DISTANCE && now - st.lastGreet > GREET_COOLDOWN && playerDistance < 1.5) {
      st.lastGreet = now;
      st.wave = 2.2;
      say(rand(giftConfig.buddy.greetings));
    }
    if (!chatting && !latest.current.paused && now > st.nextIdea) {
      st.nextIdea = now + 16 + Math.random() * 10;
      if (!playerHere || playerDistance > 2) say(rand(giftConfig.buddy.ideas), 4200);
    }

    // ── Pose ──
    st.stride += walked * 8;
    const moving = walked > 0.002;
    const swing = moving ? Math.sin(st.stride) * 0.75 : 0;
    st.wave = Math.max(0, st.wave - dt);
    st.jump = Math.max(0, st.jump - dt * 2.4);
    const speaking = now * 1000 < buddyBus.speakUntil;
    const hop = Math.sin(st.jump * Math.PI) * 0.16 * Math.min(1, st.jump * 2);
    const bob = (moving ? Math.abs(Math.cos(st.stride)) * 0.03 : Math.sin(now * 1.9) * 0.008) + hop;

    legs.current.forEach((leg, i) => leg && (leg.rotation.x = THREE.MathUtils.damp(leg.rotation.x, i ? -swing : swing, 18, dt)));
    arms.current.forEach((arm, i) => {
      if (!arm) return;
      const waving = i === 1 && st.wave > 0;
      const rest = i ? 0.28 : -0.28;
      arm.rotation.z = THREE.MathUtils.damp(arm.rotation.z, waving ? 2.55 + Math.sin(now * 13) * 0.28 : st.jump > 0 ? rest * 3 : rest, 14, dt);
      arm.rotation.x = THREE.MathUtils.damp(arm.rotation.x, waving ? 0 : (i ? swing : -swing) * 0.8, 18, dt);
    });
    if (torso.current) torso.current.position.y = bob;
    if (head.current) {
      head.current.rotation.z = Math.sin(now * 0.8) * 0.04;
      head.current.rotation.x = THREE.MathUtils.damp(head.current.rotation.x, speaking ? Math.sin(now * 9) * 0.05 : social ? 0.06 : 0, 12, dt);
    }
    if (eyes.current) eyes.current.scale.y = now % 4.1 > 3.96 ? 0.12 : 1;
    if (smile.current && mouth.current) {
      smile.current.visible = !speaking;
      mouth.current.visible = speaking;
      mouth.current.scale.y = 0.5 + Math.abs(Math.sin(now * 11)) * 0.9;
    }
    if (root.current) {
      root.current.position.set(st.x, 0, st.z);
      root.current.rotation.y = Math.PI - st.face;
    }

    if (import.meta.env.DEV) {
      probe.set(st.x, 0.8, st.z).project(camera);
      (window as unknown as Record<string, unknown>).__buddy = { x: ((probe.x + 1) / 2) * innerWidth, y: ((1 - probe.y) / 2) * innerHeight, wx: st.x, wz: st.z };
    }
  });

  const click = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.delta > 6 || latest.current.paused) return;
    latest.current.onTalk();
  };

  return (
    <group ref={root} scale={0.96}>
      {/* Reach point for walk mode, at chest height */}
      <group ref={reach} position={[0, 0.75, 0]} />

      {/* Pointer target: a generous invisible capsule around the whole body */}
      <mesh
        position={[0, 0.7, 0]}
        onClick={click}
        onPointerOver={(event) => {
          event.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <capsuleGeometry args={[0.33, 1.0, 4, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {[-0.07, 0.07].map((x, i) => (
        <group key={x} ref={(node) => (legs.current[i] = node)} position={[x, 0.44, 0]}>
          <mesh position={[0, -0.1, 0]} castShadow>
            <capsuleGeometry args={[0.055, 0.12, 6, 14]} />
            <Cloth color={SHORTS} />
          </mesh>
          <mesh position={[0, -0.24, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.042, 0.15, 16]} />
            <Skin />
          </mesh>
          <mesh position={[0, -0.33, 0]}>
            <cylinderGeometry args={[0.046, 0.05, 0.08, 16]} />
            <Cloth color={SOCK} />
          </mesh>
          <mesh position={[0, -0.395, 0.03]} scale={[1, 0.62, 1.5]} castShadow>
            <sphereGeometry args={[0.068, 20, 14]} />
            <meshPhysicalMaterial color={SNEAKER} roughness={0.5} clearcoat={0.3} />
          </mesh>
          <mesh position={[0, -0.41, 0.075]} scale={[1, 0.55, 1]}>
            <sphereGeometry args={[0.052, 16, 12]} />
            <meshStandardMaterial color={ACCENT} roughness={0.6} />
          </mesh>
        </group>
      ))}

      <group ref={torso}>
        {/* Hoodie body */}
        <mesh position={[0, 0.62, 0]} scale={[1, 1.12, 0.86]} castShadow receiveShadow>
          <sphereGeometry args={[0.2, 30, 24]} />
          <Cloth color={HOODIE} />
        </mesh>
        <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.18, 0.02, 10, 36]} />
          <Cloth color="#c78c27" />
        </mesh>
        {/* Kangaroo pocket */}
        <mesh position={[0, 0.54, 0.158]} rotation={[-0.2, 0, 0]} scale={[1, 0.55, 0.3]}>
          <sphereGeometry args={[0.1, 18, 12]} />
          <Cloth color="#d29a31" />
        </mesh>
        {/* Hood bunched behind the neck + drawstrings */}
        <mesh position={[0, 0.8, -0.07]} rotation={[Math.PI / 2 - 0.3, 0, 0]}>
          <torusGeometry args={[0.095, 0.045, 12, 28]} />
          <Cloth color={HOODIE} />
        </mesh>
        {[-0.035, 0.035].map((x) => (
          <mesh key={x} position={[x, 0.7, 0.158]} scale={[1, 4, 1]}>
            <capsuleGeometry args={[0.006, 0.03, 4, 8]} />
            <meshStandardMaterial color="#f5ecd8" roughness={0.8} />
          </mesh>
        ))}

        {[-0.2, 0.2].map((x, i) => (
          <group key={x} ref={(node) => (arms.current[i] = node)} position={[x, 0.75, 0]} rotation={[0, 0, x < 0 ? -0.28 : 0.28]}>
            <mesh position={[0, -0.01, 0]} castShadow>
              <sphereGeometry args={[0.062, 18, 14]} />
              <Cloth color={HOODIE} />
            </mesh>
            <mesh position={[0, -0.1, 0]} castShadow>
              <capsuleGeometry args={[0.042, 0.1, 6, 12]} />
              <Cloth color={HOODIE} />
            </mesh>
            <mesh position={[0, -0.19, 0]}>
              <torusGeometry args={[0.04, 0.012, 8, 16]} />
              <Cloth color="#c78c27" />
            </mesh>
            <mesh position={[0, -0.24, 0]} castShadow>
              <sphereGeometry args={[0.04, 16, 12]} />
              <Skin />
            </mesh>
          </group>
        ))}

        <group ref={head} position={[0, 1.07, 0]}>
          <mesh scale={[1.06, 0.97, 1]} castShadow>
            <sphereGeometry args={[0.24, 40, 32]} />
            <Skin />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.245, -0.01, 0]} scale={[0.5, 1, 0.8]}>
              <sphereGeometry args={[0.048, 14, 12]} />
              <Skin />
            </mesh>
          ))}
          {/* Short messy hair */}
          <mesh position={[0, 0.03, -0.02]} rotation={[-0.45, 0, 0]} castShadow>
            <sphereGeometry args={[0.258, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
            <Hair />
          </mesh>
          {[
            [-0.15, 0.2, 0.08, 0.7, 0.05],
            [-0.06, 0.245, 0.06, 0.25, 0.06],
            [0.06, 0.25, 0.03, -0.25, 0.058],
            [0.15, 0.2, 0.06, -0.7, 0.05],
            [0.0, 0.2, 0.19, 0, 0.055],
            [-0.12, 0.17, 0.17, 0.4, 0.048],
            [0.12, 0.17, 0.17, -0.4, 0.048],
          ].map(([x, y, z, tilt, size], i) => (
            <mesh key={i} position={[x, y, z]} rotation={[0.2, 0, tilt]} scale={[0.9, 1.7, 0.9]} castShadow>
              <coneGeometry args={[size, 0.1, 12]} />
              <Hair />
            </mesh>
          ))}
          {/* The one cowlick that never lies down */}
          <mesh position={[0.02, 0.33, 0.04]} rotation={[0.3, 0, -0.5]}>
            <coneGeometry args={[0.022, 0.11, 10]} />
            <Hair />
          </mesh>
          <mesh position={[0, -0.1, -0.16]} scale={[1.1, 0.8, 0.6]}>
            <sphereGeometry args={[0.15, 20, 14]} />
            <Hair />
          </mesh>

          <group ref={eyes} position={[0, -0.01, 0]}>
            {[-0.085, 0.085].map((x) => (
              <group key={x} position={[x, 0, 0.225]}>
                <mesh scale={[0.85, 1.2, 0.45]}>
                  <sphereGeometry args={[0.036, 22, 16]} />
                  <meshPhysicalMaterial color="#1f130e" roughness={0.06} clearcoat={1} />
                </mesh>
                <mesh position={[0.011, 0.017, 0.016]}>
                  <sphereGeometry args={[0.0115, 10, 8]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
                <mesh position={[-0.01, -0.014, 0.012]}>
                  <sphereGeometry args={[0.006, 8, 6]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
              </group>
            ))}
          </group>
          {/* Round glasses */}
          {[-0.085, 0.085].map((x) => (
            <mesh key={x} position={[x, -0.01, 0.236]}>
              <torusGeometry args={[0.058, 0.0075, 10, 32]} />
              <meshStandardMaterial color="#7b3d2c" roughness={0.35} metalness={0.4} />
            </mesh>
          ))}
          <mesh position={[0, 0, 0.239]} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.005, 0.045, 4, 8]} />
            <meshStandardMaterial color="#7b3d2c" roughness={0.35} metalness={0.4} />
          </mesh>
          {/* Eyebrows */}
          {[-0.085, 0.085].map((x) => (
            <mesh key={x} position={[x, 0.07, 0.226]} rotation={[0, 0, x * -2.5]}>
              <capsuleGeometry args={[0.005, 0.04, 4, 8]} />
              <meshStandardMaterial color={HAIR} roughness={0.7} />
            </mesh>
          ))}
          {[-0.14, 0.14].map((x) => (
            <mesh key={x} position={[x, -0.075, 0.2]} rotation={[0, x * 4, 0]} scale={[1, 0.58, 0.22]}>
              <sphereGeometry args={[0.046, 18, 14]} />
              <meshStandardMaterial color="#ee8d83" transparent opacity={0.75} roughness={0.9} />
            </mesh>
          ))}
          <mesh ref={smile} position={[0, -0.085, 0.232]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.032, 0.0065, 8, 20, Math.PI]} />
            <meshStandardMaterial color="#a8433f" roughness={0.5} />
          </mesh>
          <mesh ref={mouth} position={[0, -0.09, 0.23]} scale={[1, 0.8, 0.3]} visible={false}>
            <sphereGeometry args={[0.03, 16, 12]} />
            <meshStandardMaterial color="#6e2a2a" roughness={0.6} />
          </mesh>
        </group>
      </group>

      {(bubble || hovered) && !buddyBus.chatOpen && (
        <Html position={[0, 1.62, 0]} center zIndexRange={[26, 0]} style={{ pointerEvents: 'none' }}>
          {bubble ? (
            <div className="buddy-bubble">
              <b>{giftConfig.buddy.name}</b>
              {bubble}
            </div>
          ) : (
            <div className="hotspot-label">Ngobrol dengan {giftConfig.buddy.name}</div>
          )}
        </Html>
      )}
    </group>
  );
}

