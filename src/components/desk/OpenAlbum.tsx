import { useEffect, useMemo } from 'react';
import { RoundedBox, useTexture } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { MemoryPhoto } from '../../data/giftConfig';
import Hotspot from '../room/Hotspot';
import { ALBUM_POSITION } from './layout';

const PAGE_W = 0.53;
const PAGE_D = 0.7;

/** Height of an open page: dips into the gutter, swells, then settles at the fore edge. */
function pageHeight(x: number) {
  const u = Math.min(1, Math.abs(x) / PAGE_W);
  return 0.03 + 0.034 * Math.sin(Math.min(1, u * 1.9) * Math.PI * 0.5) - 0.022 * u * u;
}

/** A flat rectangle draped over the page curve, so prints lie on the paper. */
function useDraped(width: number, depth: number, cx: number, cz: number, lift: number) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(width, depth, 32, 1);
    g.rotateX(-Math.PI / 2);
    g.translate(cx, 0, cz);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, pageHeight(p.getX(i)) + lift);
    g.computeVertexNormals();
    return g;
  }, [width, depth, cx, cz, lift]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

function paperTexture(side: 'left' | 'right', caption: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1060;
  canvas.height = 1400;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ece3d0';
  ctx.fillRect(0, 0, 1060, 1400);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = `rgba(${random() > 0.5 ? '255,255,250' : '120,100,70'},${random() * 0.14})`;
    ctx.fillRect(random() * 1060, random() * 1400, 1 + random() * 3, 1);
  }
  const gutter = ctx.createLinearGradient(side === 'left' ? 1060 : 0, 0, side === 'left' ? 800 : 260, 0);
  gutter.addColorStop(0, 'rgba(70,45,25,0.42)');
  gutter.addColorStop(1, 'rgba(70,45,25,0)');
  ctx.fillStyle = gutter;
  ctx.fillRect(0, 0, 1060, 1400);
  ctx.fillStyle = '#4a3a2c';
  ctx.textAlign = 'center';
  ctx.font = 'italic 58px Georgia, serif';
  ctx.fillText(caption, 530, 1292, 900);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  return texture;
}

function Page({ side, photo }: { side: 'left' | 'right'; photo: MemoryPhoto }) {
  const maxAniso = useThree((state) => state.gl.capabilities.getMaxAnisotropy());
  const texture = useTexture(photo.src);
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = maxAniso;
    texture.needsUpdate = true;
  }, [texture, maxAniso]);

  const sign = side === 'left' ? -1 : 1;
  const cx = (sign * PAGE_W) / 2;
  // Fit inside the print area without cropping or stretching.
  const image = texture.image as HTMLImageElement;
  const aspect = image.width / image.height;
  const maxW = 0.4;
  const maxD = 0.52;
  const w = Math.min(maxW, maxD * aspect);
  const d = w / aspect;
  const cz = -0.045;

  const paper = useMemo(() => paperTexture(side, photo.caption), [side, photo.caption]);
  useEffect(() => () => paper.dispose(), [paper]);
  const sheet = useDraped(PAGE_W, PAGE_D, cx, 0, 0);
  const border = useDraped(w + 0.028, d + 0.028, cx, cz, 0.0016);
  const print = useDraped(w, d, cx, cz, 0.0028);

  return (
    <group>
      <mesh geometry={sheet} receiveShadow>
        <meshStandardMaterial map={paper} roughness={0.93} />
      </mesh>
      <mesh geometry={border} receiveShadow>
        <meshStandardMaterial color="#fbf8f0" roughness={0.6} />
      </mesh>
      <mesh geometry={print}>
        {/* Unlit and untonemapped so the photograph keeps its own colours. */}
        <meshBasicMaterial map={texture} color="#e9e4dc" toneMapped={false} />
      </mesh>
      {/* Brass-toned photo corners */}
      {[-1, 1].map((mx) =>
        [-1, 1].map((mz) => {
          const x = cx + (mx * w) / 2;
          return (
            <mesh
              key={`${mx}${mz}`}
              position={[x, pageHeight(x) + 0.0045, cz + (mz * d) / 2]}
              rotation={[-Math.PI / 2, 0, Math.atan2(mz, -mx) - (Math.PI * 3) / 4]}
            >
              <circleGeometry args={[0.032, 3, Math.PI / 4]} />
              <meshStandardMaterial color="#5b4630" roughness={0.45} metalness={0.4} side={THREE.DoubleSide} />
            </mesh>
          );
        })
      )}
    </group>
  );
}

/** The stacked leaves under the top page, drawn as one solid with the same profile. */
function usePageBlock(sign: number) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    for (let i = 0; i <= 24; i++) {
      const x = (i / 24) * PAGE_W;
      shape.lineTo(sign * x, pageHeight(x) - 0.0015);
    }
    shape.lineTo(sign * PAGE_W, 0);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: PAGE_D - 0.004, bevelEnabled: false });
    g.translate(0, 0, -(PAGE_D - 0.004) / 2);
    return g;
  }, [sign]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

export default function OpenAlbum({
  photos,
  coverColor,
  undiscovered,
  onOpen,
}: {
  photos: MemoryPhoto[];
  coverColor: string;
  undiscovered: boolean;
  onOpen: () => void;
}) {
  // The two sharpest originals go on the desk spread.
  const left = photos[5] ?? photos[0];
  const right = photos[6] ?? photos[1] ?? photos[0];
  const leftBlock = usePageBlock(-1);
  const rightBlock = usePageBlock(1);
  if (!left) return null;

  return (
    <Hotspot
      label="Buka album kenangan"
      onActivate={onOpen}
      position={ALBUM_POSITION}
      labelOffset={[0, 0.26, -0.2]}
      undiscovered={undiscovered}
      beaconOffset={[0, 0.12, -0.38]}
    >
      <RoundedBox args={[PAGE_W * 2 + 0.07, 0.022, PAGE_D + 0.055]} radius={0.01} position={[0, 0.011, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={coverColor} roughness={0.55} />
      </RoundedBox>
      <group position={[0, 0.021, 0]}>
        <mesh geometry={leftBlock} castShadow>
          <meshStandardMaterial color="#d9cdb4" roughness={0.9} />
        </mesh>
        <mesh geometry={rightBlock} castShadow>
          <meshStandardMaterial color="#d9cdb4" roughness={0.9} />
        </mesh>
        <Page side="left" photo={left} />
        <Page side="right" photo={right} />
        {/* Silk bookmark */}
        <mesh position={[0.004, 0.034, PAGE_D / 2 + 0.03]} rotation={[-Math.PI / 2 + 0.22, 0, 0.05]}>
          <planeGeometry args={[0.022, 0.12]} />
          <meshStandardMaterial color="#8d2f35" roughness={0.4} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </Hotspot>
  );
}
