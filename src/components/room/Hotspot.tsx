import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useInteractable } from '../../walk/Interactable';

type Props = {
  label: string;
  onActivate?: () => void;
  children: ReactNode;
  position?: [number, number, number];
  rotation?: [number, number, number];
  labelOffset?: [number, number, number];
  disabled?: boolean;
  undiscovered?: boolean;
  beaconOffset?: [number, number, number];
};

/**
 * Wraps a 3D prop in click/hover behaviour with subtle physical scale/lift feedback,
 * an optional warm beacon dot for undiscovered moments, and an in-world label.
 */
export default function Hotspot({
  label,
  onActivate,
  children,
  position,
  rotation,
  labelOffset = [0, 0.55, 0],
  disabled = false,
  undiscovered = false,
  beaconOffset,
}: Props) {
  const [hovered, setHovered] = useState(false);
  const downPos = useRef<{ x: number; y: number } | null>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const reachRef = useInteractable(label, onActivate, disabled);

  useEffect(() => {
    if (disabled && hovered) {
      setHovered(false);
      if (document.body.style.cursor === 'pointer') {
        document.body.style.cursor = 'auto';
      }
    }
  }, [disabled, hovered]);

  useEffect(
    () => () => {
      if (document.body.style.cursor === 'pointer') {
        document.body.style.cursor = 'auto';
      }
    },
    []
  );

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (bodyRef.current) {
      const targetScale = hovered && !disabled ? 1.032 : 1;
      const s = THREE.MathUtils.damp(bodyRef.current.scale.x, targetScale, 12, dt);
      bodyRef.current.scale.setScalar(s);
    }
    if (beaconRef.current && undiscovered && !disabled) {
      const pulse = 0.85 + Math.sin(clock.elapsedTime * 2.8) * 0.25;
      beaconRef.current.scale.setScalar(hovered ? pulse * 1.35 : pulse);
    }
  });

  const activate = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (disabled) return;
    if (downPos.current) {
      const dist = Math.hypot(
        event.nativeEvent.clientX - downPos.current.x,
        event.nativeEvent.clientY - downPos.current.y
      );
      downPos.current = null;
      if (dist > 8) return;
    }
    onActivate?.();
  };

  const beaconPos: [number, number, number] = beaconOffset ?? [
    labelOffset[0],
    Math.max(0.16, labelOffset[1] * 0.62),
    labelOffset[2],
  ];

  return (
    <group
      ref={reachRef}
      position={position}
      rotation={rotation}
      onPointerDown={(event) => {
        if (disabled) return;
        downPos.current = { x: event.nativeEvent.clientX, y: event.nativeEvent.clientY };
      }}
      onClick={activate}
      onPointerOver={(event) => {
        if (disabled) return;
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        if (document.body.style.cursor === 'pointer') {
          document.body.style.cursor = 'auto';
        }
      }}
    >
      <group ref={bodyRef}>{children}</group>

      {undiscovered && !disabled && (
        <mesh ref={beaconRef} position={beaconPos}>
          <sphereGeometry args={[0.024, 10, 10]} />
          <meshBasicMaterial color="#ffe49e" transparent opacity={hovered ? 0.95 : 0.72} />
        </mesh>
      )}

      {hovered && !disabled && (
        <Html position={labelOffset} center zIndexRange={[24, 0]} style={{ pointerEvents: 'none' }}>
          <div className="hotspot-label">{label}</div>
        </Html>
      )}
    </group>
  );
}
