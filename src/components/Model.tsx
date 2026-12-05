import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

type Props = {
  file: string;
  height: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
};

function Loaded({ file, height, position, rotation }: Props) {
  const { scene } = useGLTF(`${import.meta.env.BASE_URL}models/cc/${file}.glb`, false);
  const { object, scale, offset } = useMemo(() => {
    const object = scene.clone(true);
    object.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) child.castShadow = child.receiveShadow = true;
    });
    const box = new THREE.Box3().setFromObject(object);
    const scale = height / Math.max(0.001, box.max.y - box.min.y);
    const center = box.getCenter(new THREE.Vector3());
    return { object, scale, offset: [-center.x, -box.min.y, -center.z] as [number, number, number] };
  }, [scene, height]);

  // Stand the model on the floor, centred on the given point, at the given height.
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <primitive object={object} position={offset} />
    </group>
  );
}

class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** A downloaded model that never takes the whole room down if it fails to load. */
export default function Model(props: Props) {
  return (
    <Quiet>
      <Suspense fallback={null}>
        <Loaded {...props} />
      </Suspense>
    </Quiet>
  );
}
