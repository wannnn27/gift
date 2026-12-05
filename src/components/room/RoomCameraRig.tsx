import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getZone, type RoomZoneId } from '../../data/roomLayout';

type DragCandidate = {
  id: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  active: boolean;
} | null;

function easeInOutQuint(t: number) {
  return t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
}

function shortestAngle(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

/**
 * Camera that walks the flat smoothly: glides with cinematic easing between zone viewpoints,
 * lets the visitor look around freely by dragging anywhere on the canvas (desktop & touch),
 * adds gentle organic breathing at rest, and supports scroll-wheel + two-finger pinch zoom.
 */
export default function RoomCameraRig({
  zone,
  resetToken,
  fovScale = 1,
  propDraggingRef,
}: {
  zone: RoomZoneId;
  resetToken: number;
  fovScale?: number;
  propDraggingRef?: MutableRefObject<boolean>;
}) {
  const { camera, gl } = useThree();

  const zoneData = getZone(zone);
  const target = useMemo(() => {
    const position = new THREE.Vector3(...zoneData.camera.position);
    const look = new THREE.Vector3(...zoneData.camera.look);
    const direction = look.clone().sub(position);
    return {
      position,
      yaw: Math.atan2(direction.x, -direction.z),
      pitch: Math.atan2(direction.y, Math.hypot(direction.x, direction.z)),
      fov: zoneData.camera.fov,
    };
  }, [zoneData]);

  const targetDragYaw = useRef(0);
  const targetDragPitch = useRef(0);
  const dragYaw = useRef(0);
  const dragPitch = useRef(0);
  const targetZoom = useRef(1);
  const zoom = useRef(1);

  const startPosition = useRef(camera.position.clone());
  const startYaw = useRef(target.yaw);
  const startPitch = useRef(target.pitch);
  const currentYaw = useRef(target.yaw);
  const currentPitch = useRef(target.pitch);
  const progress = useRef(1);
  const reducedMotionRef = useRef(false);

  const dragCandidate = useRef<DragCandidate>(null);
  const activePointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistRef = useRef<number | null>(null);
  const lookDirection = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotionRef.current = reduced;
    startPosition.current.copy(camera.position);
    startYaw.current = currentYaw.current;
    startPitch.current = currentPitch.current;
    targetDragYaw.current = 0;
    targetDragPitch.current = 0;
    dragYaw.current = 0;
    dragPitch.current = 0;
    targetZoom.current = 1;
    progress.current = reduced ? 1 : 0;
  }, [camera, zone, resetToken]);

  useEffect(() => {
    const element = gl.domElement;

    const onWheel = (event: WheelEvent) => {
      targetZoom.current = THREE.MathUtils.clamp(targetZoom.current - event.deltaY * 0.0009, 0.75, 1.42);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (propDraggingRef?.current) {
        dragCandidate.current = null;
        return;
      }

      if (activePointers.current.size === 2) {
        const pts = Array.from(activePointers.current.values());
        pinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        dragCandidate.current = null;
        return;
      }

      if (activePointers.current.size === 1) {
        dragCandidate.current = {
          id: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          lastX: event.clientX,
          lastY: event.clientY,
          active: false,
        };
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (activePointers.current.has(event.pointerId)) {
        activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      }

      if (propDraggingRef?.current) {
        dragCandidate.current = null;
        return;
      }

      if (activePointers.current.size === 2 && pinchDistRef.current !== null) {
        const pts = Array.from(activePointers.current.values());
        const nextDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const deltaDist = nextDist - pinchDistRef.current;
        pinchDistRef.current = nextDist;
        targetZoom.current = THREE.MathUtils.clamp(targetZoom.current + deltaDist * 0.003, 0.75, 1.42);
        return;
      }

      const drag = dragCandidate.current;
      if (!drag || drag.id !== event.pointerId) return;

      if (!drag.active) {
        const moved = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
        if (moved < 5) return;
        drag.active = true;
        try {
          element.setPointerCapture(event.pointerId);
        } catch {
          // Best-effort pointer capture.
        }
        document.body.style.cursor = 'grabbing';
      }

      const dx = event.clientX - drag.lastX;
      const dy = event.clientY - drag.lastY;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      targetDragYaw.current = THREE.MathUtils.clamp(targetDragYaw.current - dx * 0.0032, -1.2, 1.2);
      targetDragPitch.current = THREE.MathUtils.clamp(targetDragPitch.current + dy * 0.0026, -0.55, 0.5);
    };

    const endPointer = (event: PointerEvent) => {
      activePointers.current.delete(event.pointerId);
      if (activePointers.current.size < 2) {
        pinchDistRef.current = null;
      }
      if (dragCandidate.current?.id === event.pointerId) {
        if (dragCandidate.current.active) {
          document.body.style.cursor = 'auto';
          try {
            if (element.hasPointerCapture(event.pointerId)) {
              element.releasePointerCapture(event.pointerId);
            }
          } catch {
            // Pointer was already released.
          }
        }
        dragCandidate.current = null;
      }
    };

    element.addEventListener('wheel', onWheel, { passive: true });
    element.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);

    return () => {
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endPointer);
      window.removeEventListener('pointercancel', endPointer);
      if (document.body.style.cursor === 'grabbing') {
        document.body.style.cursor = 'auto';
      }
    };
  }, [gl, propDraggingRef]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    progress.current = Math.min(1, progress.current + dt / 1.15);
    const eased = easeInOutQuint(progress.current);

    dragYaw.current = THREE.MathUtils.damp(dragYaw.current, targetDragYaw.current, 10, dt);
    dragPitch.current = THREE.MathUtils.damp(dragPitch.current, targetDragPitch.current, 10, dt);
    zoom.current = THREE.MathUtils.damp(zoom.current, targetZoom.current, 8, dt);

    camera.position.lerpVectors(startPosition.current, target.position, eased);
    camera.position.y += Math.sin(progress.current * Math.PI) * 0.14;

    const isDragging = Boolean(dragCandidate.current?.active || propDraggingRef?.current);
    const breatheYaw = !isDragging && !reducedMotionRef.current ? Math.sin(clock.elapsedTime * 0.42) * 0.009 : 0;
    const breathePitch = !isDragging && !reducedMotionRef.current ? Math.cos(clock.elapsedTime * 0.34) * 0.005 : 0;

    const desiredYaw = target.yaw + dragYaw.current + breatheYaw;
    const desiredPitch = THREE.MathUtils.clamp(target.pitch + dragPitch.current + breathePitch, -0.92, 0.5);
    currentYaw.current = startYaw.current + shortestAngle(desiredYaw - startYaw.current) * eased;
    currentPitch.current = THREE.MathUtils.lerp(startPitch.current, desiredPitch, eased);

    const cosPitch = Math.cos(currentPitch.current);
    lookDirection.set(
      Math.sin(currentYaw.current) * cosPitch,
      Math.sin(currentPitch.current),
      -Math.cos(currentYaw.current) * cosPitch
    );
    camera.lookAt(
      camera.position.x + lookDirection.x,
      camera.position.y + lookDirection.y,
      camera.position.z + lookDirection.z
    );

    const desiredFov = (target.fov * fovScale) / zoom.current;
    const perspectiveCamera = camera as THREE.PerspectiveCamera;
    perspectiveCamera.fov = THREE.MathUtils.damp(perspectiveCamera.fov, desiredFov, 7, dt);
    perspectiveCamera.updateProjectionMatrix();
  });

  return null;
}
