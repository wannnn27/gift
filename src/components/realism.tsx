import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** Soft studio reflections generated on the device, so glass and glaze catch light. */
export function StudioEnvironment({ intensity = 0.12 }: { intensity?: number }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = pmrem.fromScene(room, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      target.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
}

let weaveCache: THREE.CanvasTexture | null = null;

/** Small woven-cloth height map used as a bump map on soft furnishings. */
export function fabricBump() {
  if (weaveCache) return weaveCache;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const thread = (Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? 170 : 96;
      const grain = ((x * 37 + y * 91) % 23) * 2;
      const value = thread + grain;
      ctx.fillStyle = `rgb(${value},${value},${value})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  weaveCache = new THREE.CanvasTexture(canvas);
  weaveCache.wrapS = weaveCache.wrapT = THREE.RepeatWrapping;
  weaveCache.repeat.set(6, 6);
  return weaveCache;
}

/** A plump cushion: thick in the middle, pinched toward the seams. */
export function usePillowGeometry(width: number, height: number, depth: number) {
  return useMemo(() => {
    const geometry = new THREE.BoxGeometry(width, height, depth, 24, 6, 18);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const y = position.getY(i);
      const z = position.getZ(i);
      const u = Math.min(1, Math.abs(x) / (width / 2));
      const v = Math.min(1, Math.abs(z) / (depth / 2));
      const puff = Math.pow((1 - u ** 4) * (1 - v ** 4), 0.42);
      position.setXYZ(i, x * (0.9 + 0.1 * u * u * v * v + 0.1 * (1 - v * v)), y * (0.14 + 0.86 * puff), z * (0.88 + 0.12 * v * v * u * u + 0.12 * (1 - u * u)));
    }
    geometry.computeVertexNormals();
    return geometry;
  }, [width, height, depth]);
}

/** Quilt with stitched puffs on top and sides that fall over the mattress edge. */
export function useQuiltGeometry(width: number, depth: number) {
  return useMemo(() => {
    const geometry = new THREE.PlaneGeometry(width + 0.4, depth + 0.2, 120, 80);
    geometry.rotateX(-Math.PI / 2);
    const position = geometry.attributes.position;
    const halfW = width / 2;
    const halfD = depth / 2;
    for (let i = 0; i < position.count; i++) {
      let x = position.getX(i);
      let z = position.getZ(i);
      const puff =
        Math.pow(Math.abs(Math.sin((x * Math.PI) / 0.38)), 0.35) *
        Math.pow(Math.abs(Math.sin((z * Math.PI) / 0.38)), 0.35);
      let y = puff * 0.035 + Math.sin(x * 5.3 + z * 3.1) * 0.006;
      const overX = Math.max(0, Math.abs(x) - halfW);
      const overZ = Math.max(0, -z - halfD);
      if (overX > 0) {
        y -= overX * 1.5;
        x = Math.sign(x) * (halfW + overX * 0.3 + Math.sin(z * 14) * overX * 0.08);
      }
      if (overZ > 0) {
        y -= overZ * 2.2;
        z = -(halfD + overZ * 0.3);
      }
      position.setXYZ(i, x, y, z);
    }
    geometry.computeVertexNormals();
    return geometry;
  }, [width, depth]);
}

export function useLathe(points: [number, number][], segments = 48) {
  return useMemo(
    () => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments),
    // profiles are static literals
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [segments]
  );
}

export function useTube(points: [number, number, number][], radius: number) {
  return useMemo(
    () =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
        32,
        radius,
        12,
        false
      ),
    // paths are static literals
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [radius]
  );
}
