import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { ROOM, type RoomZoneId } from '../data/roomLayout';
import { BODY_RADIUS, STAND_SPOTS, isWalkable, nearestZone } from './collision';
import Character, { type CharacterRig } from './Character';
import { buddyBus, interactables, playerState, setPrompt, walkInput, type Interactable } from './walkStore';

const SPEED = 1.9;
const RUN = 1.7;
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
  doorOpen: boolean;
};

/** A small doll-like explorer with a follow camera, collisions and reach-to-interact. */
export default function Walker({ zone, resetToken, paused, fov, propDraggingRef, onZoneChange, doorOpen }: Props) {
  const { camera, gl } = useThree();
  const body = useRef<THREE.Group>(null);
  const rig = useRef<CharacterRig>(null);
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
    handledFive: buddyBus.highFive,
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
      if (key === 'shift') keys.current.add(key);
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
      if (!MOVE_KEYS[key]) return;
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
      const step = SPEED * strength * dt * (keys.current.has('shift') ? RUN : 1);
      const nx = s.x + (moveX / length) * step;
      const nz = s.z + (moveZ / length) * step;
      // Slide along furniture instead of stopping dead.
      const beforeX = s.x;
      const beforeZ = s.z;
      if (isWalkable(nx, s.z, doorOpen)) s.x = nx;
      if (isWalkable(s.x, nz, doorOpen)) s.z = nz;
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

    playerState.x = s.x;
    playerState.z = s.z;
    playerState.face = s.face - Math.PI / 2;
    playerState.active = true;
    if (buddyBus.highFive !== s.handledFive) {
      s.handledFive = buddyBus.highFive;
      s.reach = 1;
    }

    // ── Pose ──
    const moving = walked > 0.002;
    s.stride += walked * 7.5;
    const swing = moving ? Math.sin(s.stride) * 0.7 : 0;
    s.reach = Math.max(0, s.reach - dt * 2.2);
    const bob = moving ? Math.abs(Math.cos(s.stride)) * 0.025 : Math.sin(clock.elapsedTime * 1.8) * 0.006;
    rig.current?.pose(swing, s.reach, bob, clock.elapsedTime, dt);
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
      // No reaching through the front wall.
      if ((vectors.point.z > ROOM.frontZ + 0.1) !== (s.z > ROOM.frontZ)) return;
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
    const outside = s.z > ROOM.frontZ;
    const goal = vectors.goal.set(
      s.x - Math.sin(s.yaw) * distance,
      (outside ? 1.85 : 2.25) + s.pitch,
      s.z + Math.cos(s.yaw) * distance
    );
    const doorX = (ROOM.door.x0 + ROOM.door.x1) / 2;
    if (outside && s.z < 10 && forwardZ > 0.5) {
      // Just stepped out: stay back and look through the doorway.
      if (goal.z < ROOM.frontZ + 0.35) {
        goal.x = THREE.MathUtils.clamp(goal.x, doorX - 0.2, doorX + 0.2);
        goal.y = Math.min(goal.y, 1.95);
      }
    } else {
      goal.x = THREE.MathUtils.clamp(goal.x, -ROOM.halfWidth + 0.2, outside ? 1.35 : ROOM.halfWidth - 0.2);
      goal.z = outside
        ? THREE.MathUtils.clamp(goal.z, ROOM.frontZ + 0.3, 13)
        : THREE.MathUtils.clamp(goal.z, 0, ROOM.frontZ - 0.2);
      // Squeezed against a wall: rise so the character stays in view.
      const lost = distance - Math.hypot(goal.x - s.x, goal.z - s.z);
      goal.y = Math.min(3.5, goal.y + Math.max(0, lost) * (outside ? 0.25 : 0.45));
    }

    camera.position.lerp(goal, Math.min(1, dt * 6));
    vectors.look.set(s.x + Math.sin(s.yaw) * 0.55, (outside ? 1.5 : 1.08) - s.pitch * (outside ? 1.6 : 0.35), s.z - Math.cos(s.yaw) * 0.55);
    vectors.lookAt.lerp(vectors.look, vectors.lookAt.lengthSq() ? Math.min(1, dt * 10) : 1);
    camera.lookAt(vectors.lookAt);

    const perspective = camera as THREE.PerspectiveCamera;
    perspective.fov = THREE.MathUtils.damp(perspective.fov, fov, 6, dt);
    perspective.updateProjectionMatrix();
  });

  useEffect(
    () => () => {
      playerState.active = false;
    },
    []
  );

  const walkTo = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 6 || pausedRef.current) return;
    state.current.destination = {
      x: THREE.MathUtils.clamp(event.point.x, -ROOM.halfWidth + BODY_RADIUS, ROOM.halfWidth - BODY_RADIUS),
      z: Math.min(event.point.z, doorOpen ? 11.5 : ROOM.frontZ - BODY_RADIUS),
    };
  };

  return (
    <>
      <mesh position={[0, 0.02, 6]} rotation={[-Math.PI / 2, 0, 0]} onClick={walkTo}>
        <planeGeometry args={[ROOM.halfWidth * 2, 14]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <mesh ref={marker} visible={false}>
        <octahedronGeometry args={[0.055, 0]} />
        <meshBasicMaterial color="#ffd76a" />
      </mesh>

      <group ref={body}>
        <Character ref={rig} />
      </group>
    </>
  );
}
