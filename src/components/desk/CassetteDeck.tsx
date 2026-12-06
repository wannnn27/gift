import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import giftConfig, { type MemoryCassette } from '../../data/giftConfig';
import { playSoftTick } from '../../utils/playChime';
import CassetteModel from './Cassette';
import { CASSETTE, CASSETTE_DRAG_Y, CASSETTE_HOMES, SLOT } from './layout';

export type CassettePhase = 'rest' | 'dragging' | 'returning' | 'inserting' | 'inside' | 'ejecting';

type Motion = {
  phase: CassettePhase;
  started: number;
  from: THREE.Vector3;
  fromYaw: number;
  /** Insert requested by a physical drop (the app still has to be told). */
  byDrop: boolean;
};

type Drag = { id: string; pointerId: number; startX: number; startY: number; moved: boolean; over: boolean };

const APPROACH = new THREE.Vector3(SLOT.x, SLOT.y, SLOT.z + CASSETTE.depth / 2 + 0.05);
const INSIDE = new THREE.Vector3(SLOT.x, SLOT.y, SLOT.z - CASSETTE.depth / 2 - 0.03);
const T_APPROACH = 0.5;
const T_SLIDE = 0.6;
const T_RETURN = 0.45;
const T_EJECT_SLIDE = 0.4;
const T_EJECT_HOME = 0.6;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

function shadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.filter = 'blur(12px)';
  ctx.fillStyle = '#000';
  ctx.fillRect(26, 26, 76, 76);
  return new THREE.CanvasTexture(canvas);
}

type Props = {
  cassettes: MemoryCassette[];
  activeCassette: MemoryCassette | null;
  undiscovered: boolean;
  onInsert: (cassette: MemoryCassette) => void;
  dropTargetRef: RefObject<THREE.Group>;
  onDraggingChange: (dragging: boolean) => void;
  onHoverSlotChange: (hovering: boolean) => void;
  propDraggingRef: MutableRefObject<boolean>;
};

/**
 * Owns the physical cassettes: pick up, follow the pointer, drop on the player,
 * slide into the slot, and come back out on eject.
 */
export default function CassetteDeck({
  cassettes,
  activeCassette,
  undiscovered,
  onInsert,
  dropTargetRef,
  onDraggingChange,
  onHoverSlotChange,
  propDraggingRef,
}: Props) {
  const { camera, gl } = useThree();
  const list = useMemo(() => cassettes.slice(0, CASSETTE_HOMES.length), [cassettes]);
  const groups = useRef<Record<string, THREE.Group | null>>({});
  const shadows = useRef<Record<string, THREE.Mesh | null>>({});
  const motions = useRef<Record<string, Motion>>({});
  const drag = useRef<Drag | null>(null);
  const pointerTarget = useRef(new THREE.Vector3());
  const [hovered, setHovered] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const hintTimer = useRef<number>();
  const shadow = useMemo(shadowTexture, []);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const dragPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -CASSETTE_DRAG_Y), []);

  const latest = useRef({ onInsert, onDraggingChange, onHoverSlotChange, list });
  latest.current = { onInsert, onDraggingChange, onHoverSlotChange, list };

  const motionOf = (id: string) =>
    (motions.current[id] ??= { phase: 'rest', started: 0, from: new THREE.Vector3(), fromYaw: 0, byDrop: false });

  const setPhase = useCallback((id: string, phase: CassettePhase, byDrop = false) => {
    const motion = motionOf(id);
    const object = groups.current[id];
    motion.phase = phase;
    motion.byDrop = byDrop;
    motion.started = performance.now();
    if (object) {
      motion.from.copy(object.position);
      motion.fromYaw = object.rotation.y;
    }
  }, []);

  // Keep the physical tapes in step with the app (eject button, scrapbook, keyboard).
  const activeId = activeCassette?.id ?? null;
  useEffect(() => {
    list.forEach((cassette) => {
      const { phase, byDrop } = motionOf(cassette.id);
      if (cassette.id === activeId) {
        if (phase !== 'inside' && phase !== 'inserting') setPhase(cassette.id, 'inserting');
      } else if (phase === 'inside') {
        setPhase(cassette.id, 'ejecting');
      } else if (phase === 'inserting' && !byDrop) {
        setPhase(cassette.id, 'returning');
      }
    });
  }, [activeId, list, setPhase]);

  /** True when the pointer is over the player (screen-space, generous for touch). */
  const isOverPlayer = useCallback(
    (clientX: number, clientY: number) => {
      const target = dropTargetRef.current;
      if (!target) return false;
      const rect = gl.domElement.getBoundingClientRect();
      const box = new THREE.Box3().setFromObject(target);
      const screen = new THREE.Box2();
      const v = new THREE.Vector3();
      for (let i = 0; i < 8; i++) {
        v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera);
        screen.expandByPoint(new THREE.Vector2(rect.left + ((v.x + 1) / 2) * rect.width, rect.top + ((1 - v.y) / 2) * rect.height));
      }
      screen.expandByScalar(18);
      return screen.containsPoint(new THREE.Vector2(clientX, clientY));
    },
    [camera, gl, dropTargetRef]
  );

  const followPointer = useCallback(
    (clientX: number, clientY: number) => {
      const rect = gl.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.ray.intersectPlane(dragPlane, new THREE.Vector3());
      if (!hit) return;
      hit.x = THREE.MathUtils.clamp(hit.x, -2.1, 2.1);
      hit.z = THREE.MathUtils.clamp(hit.z, -1.0, 1.4);
      pointerTarget.current.copy(hit);
    },
    [camera, gl, raycaster, dragPlane]
  );

  const showHint = (id: string) => {
    window.clearTimeout(hintTimer.current);
    setHint(id);
    hintTimer.current = window.setTimeout(() => setHint(null), 2600);
  };

  const endDrag = useCallback(
    (drop: boolean) => {
      const current = drag.current;
      if (!current) return;
      drag.current = null;
      propDraggingRef.current = false;
      document.body.style.cursor = 'auto';
      latest.current.onDraggingChange(false);
      latest.current.onHoverSlotChange(false);
      const insert = drop && current.moved && current.over;
      setPhase(current.id, insert ? 'inserting' : 'returning', insert);
      // A tap is not a drop: explain the gesture instead.
      if (drop && !current.moved) showHint(current.id);
    },
    [propDraggingRef, setPhase]
  );

  useEffect(() => {
    const move = (event: PointerEvent) => {
      const current = drag.current;
      if (!current || current.pointerId !== event.pointerId) return;
      if (!current.moved && Math.hypot(event.clientX - current.startX, event.clientY - current.startY) > 8) current.moved = true;
      if (!current.moved) return;
      followPointer(event.clientX, event.clientY);
      const over = isOverPlayer(event.clientX, event.clientY);
      if (over !== current.over) {
        current.over = over;
        latest.current.onHoverSlotChange(over);
      }
    };
    const up = (event: PointerEvent) => {
      if (drag.current?.pointerId !== event.pointerId) return;
      move(event);
      endDrag(true);
    };
    const cancel = (event: PointerEvent) => {
      if (drag.current?.pointerId === event.pointerId) endDrag(false);
    };
    const abort = () => endDrag(false);
    const key = (event: KeyboardEvent) => event.key === 'Escape' && abort();

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('blur', abort);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('blur', abort);
      window.removeEventListener('keydown', key);
    };
  }, [endDrag, followPointer, isOverPlayer]);

  useEffect(
    () => () => {
      window.clearTimeout(hintTimer.current);
      propDraggingRef.current = false;
      document.body.style.cursor = 'auto';
      shadow.dispose();
    },
    [propDraggingRef, shadow]
  );

  // Development-only probe so the drag can be tested end to end.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const screenOf = (point: THREE.Vector3) => {
      const rect = gl.domElement.getBoundingClientRect();
      const v = point.clone().project(camera);
      return [rect.left + ((v.x + 1) / 2) * rect.width, rect.top + ((1 - v.y) / 2) * rect.height];
    };
    (window as unknown as Record<string, unknown>).__deck = () => ({
      slot: screenOf(SLOT),
      tapes: latest.current.list.map((c) => ({
        id: c.id,
        phase: motionOf(c.id).phase,
        screen: groups.current[c.id] ? screenOf(groups.current[c.id]!.position) : null,
      })),
    });
  }, [camera, gl]);

  const press = (id: string) => (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    const phase = motionOf(id).phase;
    if (drag.current || (phase !== 'rest' && phase !== 'returning') || event.nativeEvent.button > 0) return;
    const { clientX, clientY } = event.nativeEvent;
    drag.current = { id, pointerId: event.pointerId, startX: clientX, startY: clientY, moved: false, over: false };
    propDraggingRef.current = true;
    pointerTarget.current.copy(groups.current[id]!.position).setY(CASSETTE_DRAG_Y);
    followPointer(clientX, clientY);
    setPhase(id, 'dragging');
    setHint(null);
    setHovered(null);
    document.body.style.cursor = 'grabbing';
    onDraggingChange(true);
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    list.forEach((cassette, index) => {
      const object = groups.current[cassette.id];
      if (!object) return;
      const motion = motionOf(cassette.id);
      const home = CASSETTE_HOMES[index];
      const t = (performance.now() - motion.started) / 1000;
      let tilt = 0;
      let yaw = home.yaw;
      object.visible = motion.phase !== 'inside';

      if (motion.phase === 'rest') {
        object.position.copy(home.position);
        if (hovered === cassette.id) object.position.y += 0.022;
      } else if (motion.phase === 'dragging') {
        const current = drag.current;
        if (current?.moved) {
          object.position.lerp(pointerTarget.current, 1 - Math.exp(-28 * dt));
          yaw = current.over ? 0 : home.yaw * 0.4;
          tilt = current.over ? 0 : 0.16;
        } else {
          object.position.y = home.position.y + 0.04;
        }
        yaw = THREE.MathUtils.damp(object.rotation.y, yaw, 14, dt);
      } else if (motion.phase === 'returning') {
        const k = ease(clamp01(t / T_RETURN));
        object.position.lerpVectors(motion.from, home.position, k);
        yaw = THREE.MathUtils.lerp(motion.fromYaw, home.yaw, k);
        if (k >= 1) motion.phase = 'rest';
      } else if (motion.phase === 'inserting') {
        yaw = 0;
        if (t < T_APPROACH) {
          const k = ease(t / T_APPROACH);
          object.position.lerpVectors(motion.from, APPROACH, k);
          object.position.y += Math.sin(k * Math.PI) * 0.09;
          yaw = THREE.MathUtils.lerp(motion.fromYaw, 0, k);
        } else {
          const k = clamp01((t - T_APPROACH) / T_SLIDE);
          object.position.lerpVectors(APPROACH, INSIDE, ease(k));
          if (k >= 1) {
            motion.phase = 'inside';
            if (giftConfig.soundEffects.synth) playSoftTick();
            if (motion.byDrop) {
              motion.byDrop = false;
              latest.current.onInsert(cassette);
            }
          }
        }
      } else if (motion.phase === 'ejecting') {
        if (t < T_EJECT_SLIDE) {
          object.position.lerpVectors(INSIDE, APPROACH, ease(t / T_EJECT_SLIDE));
          yaw = 0;
        } else {
          const k = ease(clamp01((t - T_EJECT_SLIDE) / T_EJECT_HOME));
          object.position.lerpVectors(APPROACH, home.position, k);
          object.position.y += Math.sin(k * Math.PI) * 0.14;
          yaw = home.yaw * k;
          if (k >= 1) motion.phase = 'rest';
        }
      }

      object.rotation.y = yaw;
      object.rotation.x = THREE.MathUtils.damp(object.rotation.x, tilt, 12, dt);

      const blob = shadows.current[cassette.id];
      if (blob) {
        const lift = Math.max(0, object.position.y - home.position.y);
        blob.visible = motion.phase !== 'inside' && object.position.z > SLOT.z + 0.1;
        blob.position.set(object.position.x, home.position.y - CASSETTE.height / 2 - 0.0005, object.position.z);
        blob.rotation.set(-Math.PI / 2, 0, yaw);
        blob.scale.setScalar(1 + lift * 1.4);
        (blob.material as THREE.MeshBasicMaterial).opacity = 0.42 - Math.min(0.28, lift * 1.2);
      }
    });
  });

  return (
    <group>
      {list.map((cassette, index) => (
        <group key={cassette.id}>
          <mesh ref={(node) => (shadows.current[cassette.id] = node)} renderOrder={1}>
            <planeGeometry args={[CASSETTE.width * 1.5, CASSETTE.depth * 1.6]} />
            <meshBasicMaterial map={shadow} transparent depthWrite={false} />
          </mesh>
          <group
            ref={(node) => (groups.current[cassette.id] = node)}
            onPointerDown={press(cassette.id)}
            onClick={(event) => event.stopPropagation()}
            onPointerOver={(event) => {
              event.stopPropagation();
              if (drag.current) return;
              setHovered(cassette.id);
              document.body.style.cursor = 'grab';
            }}
            onPointerOut={() => {
              setHovered((value) => (value === cassette.id ? null : value));
              if (!drag.current) document.body.style.cursor = 'auto';
            }}
          >
            <CassetteModel cassette={cassette} index={index} />
            {(hovered === cassette.id || hint === cassette.id) && (
              <Html position={[0, 0.13, 0]} center zIndexRange={[24, 0]} style={{ pointerEvents: 'none' }}>
                <div className="hotspot-label">
                  {hint === cassette.id ? 'Tahan lalu seret ke pemutar DVD' : `${cassette.title} · seret ke pemutar`}
                </div>
              </Html>
            )}
          </group>
        </group>
      ))}
      {undiscovered && (
        <mesh position={[CASSETTE_HOMES[0].position.x - 0.24, CASSETTE_HOMES[0].position.y + 0.07, CASSETTE_HOMES[0].position.z]}>
          <sphereGeometry args={[0.016, 12, 12]} />
          <meshBasicMaterial color="#ffe49e" />
        </mesh>
      )}
    </group>
  );
}
