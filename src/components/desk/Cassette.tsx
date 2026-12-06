import { useEffect, useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { MemoryCassette } from '../../data/giftConfig';
import { CASSETTE } from './layout';

const SHELLS = ['#2b2724', '#5a2f2c', '#2f4238'];
const STRIPES = ['#b4513f', '#c79a52', '#6f8a6a'];

const LABEL_W = 1024;
const LABEL_H = 560;
const WINDOW = { x: 262, y: 218, w: 500, h: 176 };

/** Printed paper label with a real cut-out over the tape window. */
function useLabelTexture(cassette: MemoryCassette, index: number) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = LABEL_W;
    canvas.height = LABEL_H;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 16;
    return tex;
  }, []);

  useEffect(() => {
    const ctx = (texture.image as HTMLCanvasElement).getContext('2d')!;
    ctx.clearRect(0, 0, LABEL_W, LABEL_H);
    ctx.fillStyle = '#efe6d3';
    ctx.beginPath();
    ctx.roundRect(0, 0, LABEL_W, LABEL_H, 34);
    ctx.fill();
    ctx.fillStyle = STRIPES[index % STRIPES.length];
    ctx.fillRect(0, 420, LABEL_W, 46);
    ctx.fillRect(0, 480, LABEL_W, 14);
    ctx.fillStyle = '#2e251e';
    ctx.textAlign = 'center';
    ctx.font = 'italic 700 82px Georgia, serif';
    ctx.fillText(cassette.title, LABEL_W / 2, 112, LABEL_W - 80);
    ctx.font = '600 38px monospace';
    ctx.fillStyle = '#6d5c4c';
    ctx.fillText(cassette.label, LABEL_W / 2, 176);
    ctx.font = '700 120px Georgia, serif';
    ctx.fillStyle = '#2e251e';
    ctx.fillText(index === 0 ? 'A' : index === 1 ? 'B' : 'C', 130, 350);
    ctx.font = '36px monospace';
    ctx.fillText('C-60', 894, 320);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.roundRect(WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h, 88);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#2e251e';
    ctx.beginPath();
    ctx.roundRect(WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h, 88);
    ctx.stroke();
    texture.needsUpdate = true;
  }, [cassette.title, cassette.label, index, texture]);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function Reel({ x, wound }: { x: number; wound: number }) {
  return (
    <group position={[x, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh>
        <circleGeometry args={[wound, 40]} />
        <meshStandardMaterial color="#3a2418" roughness={0.38} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.0008]}>
        <ringGeometry args={[0.012, 0.027, 32]} />
        <meshStandardMaterial color="#e9e2d4" roughness={0.4} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.011, Math.sin(a) * 0.011, 0.0012]} rotation={[0, 0, a]}>
            <planeGeometry args={[0.007, 0.0045]} />
            <meshStandardMaterial color="#e9e2d4" roughness={0.4} />
          </mesh>
        );
      })}
    </group>
  );
}

/** A compact cassette with proportions of the real thing (100 × 64 mm shell). */
export default function CassetteModel({ cassette, index }: { cassette: MemoryCassette; index: number }) {
  const label = useLabelTexture(cassette, index);
  const { width: w, depth: d, height: h } = CASSETTE;
  const top = h / 2;
  const shell = SHELLS[index % SHELLS.length];

  const headGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.13, 0);
    shape.lineTo(0.13, 0);
    shape.lineTo(0.108, 0.052);
    shape.lineTo(-0.108, 0.052);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002 });
  }, []);
  useEffect(() => () => headGeometry.dispose(), [headGeometry]);

  const plastic = <meshPhysicalMaterial color={shell} roughness={0.32} clearcoat={0.6} clearcoatRoughness={0.25} />;

  return (
    <group>
      <RoundedBox args={[w, h, d]} radius={0.012} smoothness={4} castShadow receiveShadow>
        {plastic}
      </RoundedBox>
      {/* Tape pack and hubs, seen through the label window */}
      <group position={[0, top + 0.0012, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.006]}>
          <planeGeometry args={[0.2, 0.068]} />
          <meshStandardMaterial color="#17110d" roughness={0.5} />
        </mesh>
        <group position={[0, 0.0006, 0.006]}>
          <Reel x={-0.062} wound={0.034} />
          <Reel x={0.062} wound={0.029} />
        </group>
      </group>
      <mesh position={[0, top + 0.004, -0.018]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w * 0.9, w * 0.9 * (LABEL_H / LABEL_W)]} />
        <meshStandardMaterial map={label} transparent alphaTest={0.5} roughness={0.85} />
      </mesh>
      {/* Raised head section along the front edge */}
      <mesh geometry={headGeometry} position={[0, top - 0.002, d / 2 - 0.004]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
        {plastic}
      </mesh>
      {[-0.062, -0.03, 0.03, 0.062].map((x) => (
        <mesh key={x} position={[x, top + 0.0075, d / 2 - 0.022]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.007, 14]} />
          <meshStandardMaterial color="#0d0b0a" roughness={0.9} />
        </mesh>
      ))}
      {/* Five screws */}
      {[
        [-w / 2 + 0.017, -d / 2 + 0.017],
        [w / 2 - 0.017, -d / 2 + 0.017],
        [-w / 2 + 0.017, d / 2 - 0.017],
        [w / 2 - 0.017, d / 2 - 0.017],
        [0, d / 2 - 0.045],
      ].map(([x, z], i) => (
        <group key={i} position={[x, top + (i === 4 ? 0.0085 : 0.0008), z]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh>
            <circleGeometry args={[0.0065, 16]} />
            <meshStandardMaterial color="#b9b4aa" metalness={0.85} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.0004]} rotation={[0, 0, i]}>
            <planeGeometry args={[0.009, 0.0018]} />
            <meshBasicMaterial color="#3b3833" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
