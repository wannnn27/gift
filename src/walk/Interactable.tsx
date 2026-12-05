import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { interactables, type Interactable as Entry } from './walkStore';

export function useInteractable(label: string, activate?: () => void, disabled = false) {
  const ref = useRef<THREE.Group>(null);
  const latest = useRef({ label, activate, disabled });
  latest.current = { label, activate, disabled };

  useEffect(() => {
    if (!ref.current) return;
    const node = ref.current;
    const entry: Entry = {
      node,
      get label() {
        return latest.current.label;
      },
      get disabled() {
        return latest.current.disabled;
      },
      activate: () => latest.current.activate?.(),
    };
    interactables.add(entry);
    return () => {
      interactables.delete(entry);
    };
  }, []);

  return ref;
}

/** Invisible reach point for props that are not wrapped in a Hotspot. */
export default function Interactable({
  position,
  label,
  onActivate,
}: {
  position: [number, number, number];
  label: string;
  onActivate: () => void;
}) {
  const ref = useInteractable(label, onActivate);
  return <group ref={ref} position={position} />;
}
