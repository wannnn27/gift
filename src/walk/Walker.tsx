import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { ROOM, type RoomZoneId } from '../data/roomLayout';
import { BODY_RADIUS, STAND_SPOTS, isWalkable, nearestZone } from './collision';
import { interactables, setPrompt, walkInput, type Interactable } from './walkStore';

const SPEED = 1.9;
const REACH = 2.3;

const MOVE_KEYS: Record<string, [number, number]> = {
  w: [0, 1], arrowup: [0, 1],
  s: [0, -1], arrowdown: [0, -1],
  a: [-1, 0], arrowleft: [-1, 0],
  d: [1, 0], arrowright: [1, 0],
};

type Props = {
  zone: RoomZoneId;
  resetToken: number;
  paused: boolean;
  fov: number;
  propDraggingRef: MutableRefObject<boolean>;
  onZoneChange: (zone: RoomZoneId) => void;
};

/** A small doll-like explorer with a follow camera, collisions and reach-to-interact. */
export default function Walker({ zone, resetToken, paused, fov, propDraggingRef, onZoneChange }: Props) {
  const { camera, gl } = useThree();
  const body = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const legs = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const arms = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const marker = useRef<THREE.Mesh>(null);

  const state = useRef({
    x: STAND_SPOTS[zone].x,
    z: STAND_SPOTS[zone].z,
    face: STAND_SPOTS[zone].face,
    yaw: STAND_SPOTS[zone].face,
    pitch: 0,
    stride: 0,
    reach: 0,
    destination: null as { x: number; z: number } | null,
    zone,
    resetToken,
    selected: 0,
    handledInteract: walkInput.interact,
    handledCycle: walkInput.cycle,
  });
  const keys = useRef(new Set<string>());
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const vectors = useMemo(
    () => ({ goal: new THREE.Vector3(), look: new THREE.Vector3(), point: new THREE.Vector3(), lookAt: new THREE.Vector3() }),
    []
  );

  useEffect(() => {
    const s = state.current;
    if (zone === s.zone && resetToken === s.resetToken) return;
    s.resetToken = resetToken;
    // Picked from the rail, map or a number key: step straight to that corner.
    const spot = STAND_SPOTS[zone];
    Object.assign(s, { zone, x: spot.x, z: spot.z, face: spot.face, yaw: spot.face, destination: null });
  }, [zone, resetToken]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (pausedRef.current || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      const key = event.key.toLowerCase();
      if (MOVE_KEYS[key]) {
        event.preventDefault();
        keys.current.add(key);
      } else if ((key === 'e' || key === ' ') && !event.repeat) {
        event.preventDefault();
        walkInput.interact += 1;
      } else if (key === 'q') {
        walkInput.cycle += 1;
      }
    };
    const up = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase());
    const clear = () => keys.current.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);

    const element = gl.domElement;
    let drag: { id: number; x: number; y: number } | null = null;
    const start = (event: PointerEvent) => {
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const move = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId || propDraggingRef.current) return;
      state.current.yaw += (event.clientX - drag.x) * 0.005;
      state.current.pitch = THREE.MathUtils.clamp(state.current.pitch + (event.clientY - drag.y) * 0.004, -0.5, 0.9);
      drag.x = event.clientX;
      drag.y = event.clientY;
    };
    const end = () => {
      drag = null;
    };
    element.addEventListener('pointerdown', start);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);

    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      element.removeEventListener('pointerdown', start);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      setPrompt(null);
    };
  }, [gl, propDraggingRef]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = state.current;

    // ── Movement, relative to where the camera looks ──
    let inputX = walkInput.x;
    let inputY = walkInput.y;
    keys.current.forEach((key) => {
      inputX += MOVE_KEYS[key][0];
      inputY += MOVE_KEYS[key][1];
    });
    if (pausedRef.current) {
      inputX = inputY = 0;
      s.destination = null;
      keys.current.clear();
    }

    const forwardX = Math.sin(s.yaw);
    const forwardZ = -Math.cos(s.yaw);
    let moveX = forwardX * inputY - forwardZ * inputX;
    let moveZ = forwardZ * inputY + forwardX * inputX;
    let strength = Math.min(1, Math.hypot(inputX, inputY));

    if (strength > 0.05) {
      s.destination = null;
    } else if (s.destination) {
      moveX = s.destination.x - s.x;
      moveZ = s.destination.z - s.z;
      const left = Math.hypot(moveX, moveZ);
      strength = left > 0.08 ? 1 : 0;
      if (!strength) s.destination = null;
    }

    let walked = 0;
    const length = Math.hypot(moveX, moveZ);
    if (strength > 0.05 && length > 0.001) {
      const step = SPEED * strength * dt;
      const nx = s.x + (moveX / length) * step;
      const nz = s.z + (moveZ / length) * step;
      // Slide along furniture instead of stopping dead.
      const beforeX = s.x;
      const beforeZ = s.z;
      if (isWalkable(nx, s.z)) s.x = nx;
      if (isWalkable(s.x, nz)) s.z = nz;
      walked = Math.hypot(s.x - beforeX, s.z - beforeZ);
      if (walked < step * 0.1) s.destination = null;
      const targetFace = Math.atan2(moveX, -moveZ);
      s.face += Math.atan2(Math.sin(targetFace - s.face), Math.cos(targetFace - s.face)) * Math.min(1, dt * 12);

      const next = nearestZone(s.x, s.z);
      if (next !== s.zone) {
        s.zone = next;
        onZoneChange(next);
      }
    }

    // ── Pose ──
    const moving = walked > 0.002;
    s.stride += walked * 7.5;
    const swing = moving ? Math.sin(s.stride) * 0.7 : 0;
    s.reach = Math.max(0, s.reach - dt * 2.2);
    legs.forEach((leg, i) => {
      if (leg.current) leg.current.rotation.x = THREE.MathUtils.damp(leg.current.rotation.x, i ? -swing : swing, 18, dt);
    });
    arms.forEach((arm, i) => {
      if (!arm.current) return;
      const reaching = i === 1 ? Math.sin(s.reach * Math.PI) * 1.9 : 0;
      arm.current.rotation.x = THREE.MathUtils.damp(arm.current.rotation.x, (i ? swing : -swing) * 0.8 - reaching, 18, dt);
    });
    if (torso.current) {
      torso.current.position.y = moving ? Math.abs(Math.cos(s.stride)) * 0.025 : Math.sin(clock.elapsedTime * 1.8) * 0.006;
    }
    if (body.current) {
      body.current.position.set(s.x, 0, s.z);
      body.current.rotation.y = Math.PI - s.face;
    }

    // ── What is within reach? Nearest first, favouring what the character faces. ──
    const candidates: { item: Interactable; score: number; x: number; y: number; z: number }[] = [];
    interactables.forEach((item) => {
      if (item.disabled) return;
      item.node.getWorldPosition(vectors.point);
      const dx = vectors.point.x - s.x;
      const dz = vectors.point.z - s.z;
      const distance = Math.hypot(dx, dz);
      if (distance > REACH) return;
      const facing = distance > 0.001 ? (dx * Math.sin(s.face) - dz * Math.cos(s.face)) / distance : 1;
      if (facing < 0.15) return;
      candidates.push({ item, score: distance + (1 - facing) * 2.4, x: vectors.point.x, y: vectors.point.y, z: vectors.point.z });
    });
    candidates.sort((a, b) => a.score - b.score);

    if (moving) s.selected = 0;
    if (walkInput.cycle !== s.handledCycle) {
      s.handledCycle = walkInput.cycle;
      s.selected += 1;
    }
    const target = candidates.length ? candidates[s.selected % candidates.length] : null;

    if (walkInput.interact !== s.handledInteract) {
      s.handledInteract = walkInput.interact;
      if (target && !pausedRef.current) {
        s.reach = 1;
        s.destination = null;
        target.item.activate?.();
      }
    }
    setPrompt(target && !pausedRef.current ? target.item.label : null, candidates.length);
    if (marker.current) {
      marker.current.visible = Boolean(target) && !pausedRef.current;
      if (target) {
        marker.current.position.set(target.x, target.y + 0.28 + Math.sin(clock.elapsedTime * 4) * 0.025, target.z);
        marker.current.rotation.y += dt * 2;
      }
    }

    // ── Follow camera, kept inside the walls ──
    const distance = 2.5;
    const goal = vectors.goal.set(
      s.x - Math.sin(s.yaw) * distance,
      2.25 + s.pitch,
      s.z + Math.cos(s.yaw) * distance
    );
    goal.x = THREE.MathUtils.clamp(goal.x, -ROOM.halfWidth + 0.2, ROOM.halfWidth - 0.2);
    goal.z = THREE.MathUtils.clamp(goal.z, 0, ROOM.frontZ - 0.2);
    // Squeezed against a wall: rise so the character stays in view.
    const lost = distance - Math.hypot(goal.x - s.x, goal.z - s.z);
    goal.y = Math.min(3.5, goal.y + Math.max(0, lost) * 0.45);

    camera.position.lerp(goal, Math.min(1, dt * 6));
    vectors.look.set(s.x + Math.sin(s.yaw) * 0.55, 1.08 - s.pitch * 0.35, s.z - Math.cos(s.yaw) * 0.55);
    vectors.lookAt.lerp(vectors.look, vectors.lookAt.lengthSq() ? Math.min(1, dt * 10) : 1);
    camera.lookAt(vectors.lookAt);

    const perspective = camera as THREE.PerspectiveCamera;
    perspective.fov = THREE.MathUtils.damp(perspective.fov, fov, 6, dt);
    perspective.updateProjectionMatrix();
  });

  const walkTo = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 6 || pausedRef.current) return;
    state.current.destination = {
      x: THREE.MathUtils.clamp(event.point.x, -ROOM.halfWidth + BODY_RADIUS, ROOM.halfWidth - BODY_RADIUS),
      z: Math.min(event.point.z, ROOM.frontZ - BODY_RADIUS),
    };
  };

  const skin = '#eec3a0';
  const hair = '#3b2519';
  const shirt = '#4f7a5c';
  const pants = '#3d4657';
  const cloth = (color: string) => <meshPhysicalMaterial color={color} roughness={0.85} sheen={0.6} sheenColor="#ffffff" sheenRoughness={0.8} />;

  return (
    <>
      <mesh position={[0, 0.02, 4]} rotation={[-Math.PI / 2, 0, 0]} onClick={walkTo}>
        <planeGeometry args={[ROOM.halfWidth * 2, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <mesh ref={marker} visible={false}>
        <octahedronGeometry args={[0.055, 0]} />
        <meshBasicMaterial color="#ffd76a" />
      </mesh>

      {/* The model faces +z */}
      <group ref={body}>
        {[-0.095, 0.095].map((x, i) => (
          <group key={x} ref={legs[i]} position={[x, 0.55, 0]}>
            <mesh position={[0, -0.23, 0]} castShadow>
              <capsuleGeometry args={[0.07, 0.32, 8, 16]} />
              {cloth(pants)}
            </mesh>
            <mesh position={[0, -0.495, 0.035]} scale={[1, 0.65, 1.45]} castShadow>
              <sphereGeometry args={[0.082, 20, 16]} />
              <meshPhysicalMaterial color="#e9e1d4" roughness={0.45} clearcoat={0.5} />
            </mesh>
          </group>
        ))}
        <group ref={torso}>
          <mesh position={[0, 0.76, 0]} scale={[1, 1, 0.74]} castShadow>
            <capsuleGeometry args={[0.18, 0.2, 10, 24]} />
            {cloth(shirt)}
          </mesh>
          {[-0.22, 0.22].map((x, i) => (
            <group key={x} ref={arms[i]} position={[x, 0.9, 0]} rotation={[0, 0, x < 0 ? -0.12 : 0.12]}>
              <mesh position={[0, -0.14, 0]} castShadow>
                <capsuleGeometry args={[0.055, 0.22, 8, 14]} />
                {cloth(shirt)}
              </mesh>
              <mesh position={[0, -0.32, 0]} castShadow>
                <sphereGeometry args={[0.052, 16, 14]} />
                <meshStandardMaterial color={skin} roughness={0.7} />
              </mesh>
            </group>
          ))}
          <group position={[0, 1.21, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.21, 32, 28]} />
              <meshStandardMaterial color={skin} roughness={0.7} />
            </mesh>
            {/* Hair: cap tipped back, plus a soft fringe */}
            <mesh position={[0, 0.02, -0.012]} rotation={[-0.5, 0, 0]} castShadow>
              <sphereGeometry args={[0.228, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
              <meshPhysicalMaterial color={hair} roughness={0.55} sheen={1} sheenColor="#9a6a48" side={THREE.DoubleSide} />
            </mesh>
            {[-0.1, 0, 0.1].map((x) => (
              <mesh key={x} position={[x, 0.135, 0.155]} rotation={[0, 0, -x * 2]} scale={[1.25, 0.7, 0.7]}>
                <sphereGeometry args={[0.062, 18, 14]} />
                <meshStandardMaterial color={hair} roughness={0.6} />
              </mesh>
            ))}
            {[-0.075, 0.075].map((x) => (
              <group key={x}>
                <mesh position={[x, 0.01, 0.197]}>
                  <sphereGeometry args={[0.023, 16, 14]} />
                  <meshPhysicalMaterial color="#241812" roughness={0.1} clearcoat={1} />
                </mesh>
                <mesh position={[x * 1.45, -0.05, 0.178]} scale={[1, 0.6, 0.3]}>
                  <sphereGeometry args={[0.036, 14, 12]} />
                  <meshStandardMaterial color="#e5948a" roughness={0.8} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, -0.062, 0.195]} rotation={[0, 0, Math.PI]}>
              <torusGeometry args={[0.032, 0.006, 8, 18, Math.PI]} />
              <meshStandardMaterial color="#9b4a45" roughness={0.6} />
            </mesh>
          </group>
        </group>
      </group>
    </>
  );
}
