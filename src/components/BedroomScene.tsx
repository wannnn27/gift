import { useMemo, useEffect, useState, useRef, type MutableRefObject, type RefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { MemoryCassette, MemoryPhoto } from '../data/giftConfig';
import type { TvPlaybackState } from '../hooks/useGiftExperience';
import type { MomentId, RoomVisualState, RoomZoneId } from '../data/roomLayout';
import RoomShell from './room/RoomShell';
import WindowZone from './room/WindowZone';
import ShelfZone from './room/ShelfZone';
import BedZone from './room/BedZone';
import DoorZone from './room/DoorZone';
import RoomCameraRig from './room/RoomCameraRig';
import Hotspot from './room/Hotspot';
import { useDecorTextures } from './room/decorTextures';
import Walker from '../walk/Walker';
import Terrace from '../walk/Terrace';
import Interactable from '../walk/Interactable';
import { StudioEnvironment, useLathe, useTube } from './realism';

type RoomTextures = {
  tileTexture: THREE.CanvasTexture;
  artTexture: THREE.CanvasTexture;
  artTextureAlt: THREE.CanvasTexture;
  notebookTexture: THREE.CanvasTexture;
  polkaTexture: THREE.CanvasTexture;
};

let roomTextureCache: RoomTextures | null = null;

type SceneProps = {
  entered: boolean;
  walking: boolean;
  paused: boolean;
  onWalkZone: (zone: RoomZoneId) => void;
  bookFocused: boolean;
  lampOn: boolean;
  started: boolean;
  photos: MemoryPhoto[];
  cassettes: MemoryCassette[];
  activeCassette: MemoryCassette | null;
  tvPlaybackState: TvPlaybackState;
  zone: RoomZoneId;
  roomState: RoomVisualState;
  discovered: MomentId[];
  viewResetToken: number;
  onToggleLamp: () => void;
  onOpenPhoto: (photoIndex: number) => void;
  onOpenGallery: () => void;
  onOpenLetter: () => void;
  onOpenSurprise: () => void;
  onOpenNote: () => void;
  onOpenBook: () => void;
  onOpenTea: () => void;
  onOpenHandheld: () => void;
  onDropCassette: (cassette: MemoryCassette) => void;
  onStopCassette: () => void;
  onToggleCurtain: () => void;
  onToggleSky: () => void;
  onWaterPlant: () => void;
  onRestWindowSeat: () => void;
  onOpenDrawer: () => void;
  onReadDrawerLetter: () => void;
  onWindMusicBox: () => void;
  onToggleRadio: () => void;
  onSpinGlobe: () => void;
  onToggleBedLamp: () => void;
  onOpenGift: () => void;
  onTouchBunny: () => void;
  onOpenDoor: () => void;
  onTakeKeys: () => void;
  onLookMirror: () => void;
};

const FALLBACK_PHOTO_PATHS = ['/assets/images/memory-01.jpg'];

function useMemoryTextures(photos: MemoryPhoto[]) {
  const paths = useMemo(
    () => (photos.length ? photos.map((p) => p.src) : FALLBACK_PHOTO_PATHS),
    [photos]
  );
  return useTexture(paths, (loaded) => {
    const textures = Array.isArray(loaded) ? loaded : [loaded];
    textures.forEach((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = true;
      texture.needsUpdate = true;
    });
  });
}

function textureAspect(texture?: THREE.Texture) {
  const image = texture?.image as HTMLImageElement | HTMLCanvasElement | undefined;
  return image?.height ? image.width / image.height : 1;
}

function useRoomTextures() {
  return useMemo(() => {
    if (roomTextureCache) return roomTextureCache;

    // 1. Cream ceramic wall tiles with delicate green clover/leaf motifs
    const tileCanvas = document.createElement('canvas');
    tileCanvas.width = 1024;
    tileCanvas.height = 1024;
    const t = tileCanvas.getContext('2d')!;
    t.fillStyle = '#ddd0be';
    t.fillRect(0, 0, 1024, 1024);

    const tileSize = 128;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const x = col * tileSize;
        const y = row * tileSize;
        const shade = ((row * 3 + col * 5) % 5) * 2;
        t.fillStyle = `rgb(${232 - shade}, ${220 - shade}, ${205 - shade})`;
        t.fillRect(x + 3, y + 3, tileSize - 6, tileSize - 6);

        // Subtle ceramic bevel highlight
        t.strokeStyle = 'rgba(255, 250, 242, 0.55)';
        t.lineWidth = 2;
        t.strokeRect(x + 4, y + 4, tileSize - 8, tileSize - 8);

        // Soft grout shadow
        t.strokeStyle = 'rgba(130, 110, 88, 0.25)';
        t.lineWidth = 3;
        t.strokeRect(x + 1.5, y + 1.5, tileSize - 3, tileSize - 3);

        // Delicate green 3-leaf clover motif on tiles
        if ((row + col) % 2 === 0 || (row * 7 + col * 3) % 3 === 0) {
          const cx = x + tileSize * 0.5 + ((row % 2) - 0.5) * 6;
          const cy = y + tileSize * 0.5 + ((col % 2) - 0.5) * 6;
          t.save();
          t.translate(cx, cy);
          t.rotate(((row + col) % 4) * 0.25 - 0.3);
          t.fillStyle = '#4f6e49';
          for (let l = 0; l < 3; l++) {
            t.save();
            t.rotate((l - 1) * 0.72);
            t.beginPath();
            t.ellipse(0, -6, 3.2, 6, 0, 0, Math.PI * 2);
            t.fill();
            t.restore();
          }
          t.strokeStyle = '#4f6e49';
          t.lineWidth = 1.6;
          t.beginPath();
          t.moveTo(0, 0);
          t.quadraticCurveTo(2, 6, 4, 10);
          t.stroke();
          t.restore();
        }
      }
    }

    const tileTexture = new THREE.CanvasTexture(tileCanvas);
    tileTexture.colorSpace = THREE.SRGBColorSpace;
    tileTexture.wrapS = tileTexture.wrapT = THREE.RepeatWrapping;
    tileTexture.repeat.set(2.1, 1.8);
    tileTexture.anisotropy = 8;

    // 2. Warm editorial photograph texture for frame & polaroids
    const makeArtTexture = (bg1: string, bg2: string, accent: string) => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 640;
      const a = c.getContext('2d')!;

      // Warm photo background gradient
      const grad = a.createLinearGradient(0, 0, 0, 640);
      grad.addColorStop(0, bg1);
      grad.addColorStop(0.6, bg2);
      grad.addColorStop(1, '#3a2e25');
      a.fillStyle = grad;
      a.fillRect(0, 0, 512, 640);

      // Soft vignette overlay
      const vig = a.createRadialGradient(256, 300, 80, 256, 300, 310);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.42)');
      a.fillStyle = vig;
      a.fillRect(0, 0, 512, 640);

      // Two human silhouettes (couple)
      a.fillStyle = '#1e1510';
      // Person 1 (left, slightly shorter)
      a.beginPath();
      a.ellipse(192, 290, 22, 28, 0, 0, Math.PI * 2); // head
      a.fill();
      a.beginPath();
      a.moveTo(170, 318); a.quadraticCurveTo(165, 400, 162, 490);
      a.lineTo(222, 490); a.quadraticCurveTo(218, 400, 214, 318);
      a.closePath();
      a.fill();
      // Person 2 (right, slightly taller)
      a.beginPath();
      a.ellipse(320, 278, 24, 30, 0, 0, Math.PI * 2); // head
      a.fill();
      a.beginPath();
      a.moveTo(295, 308); a.quadraticCurveTo(290, 400, 286, 490);
      a.lineTo(354, 490); a.quadraticCurveTo(350, 400, 345, 308);
      a.closePath();
      a.fill();

      // Warm sun/light flare behind them
      const flare = a.createRadialGradient(260, 220, 10, 260, 220, 160);
      flare.addColorStop(0, `${accent}cc`);
      flare.addColorStop(0.5, `${accent}44`);
      flare.addColorStop(1, 'rgba(0,0,0,0)');
      a.globalCompositeOperation = 'screen';
      a.fillStyle = flare;
      a.beginPath();
      a.arc(260, 220, 160, 0, Math.PI * 2);
      a.fill();
      a.globalCompositeOperation = 'source-over';

      // Faint film grain
      for (let i = 0; i < 800; i++) {
        a.fillStyle = `rgba(255,245,220,${Math.random() * 0.06})`;
        a.fillRect(Math.random() * 512, Math.random() * 640, 1.5, 1.5);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const artTexture = makeArtTexture('#e8c8a2', '#d08860', '#f5d080');
    const artTextureAlt = makeArtTexture('#c8d4d0', '#e0a888', '#fce8b0');

    // 3. Marbled black-and-white composition notebook texture
    const nbCanvas = document.createElement('canvas');
    nbCanvas.width = 512;
    nbCanvas.height = 512;
    const n = nbCanvas.getContext('2d')!;
    n.fillStyle = '#1f1f1f';
    n.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1400; i++) {
      n.fillStyle = i % 2 === 0 ? 'rgba(242, 238, 230, 0.85)' : 'rgba(180, 176, 168, 0.45)';
      n.beginPath();
      n.arc(Math.random() * 512, Math.random() * 512, 1.5 + Math.random() * 4.5, 0, Math.PI * 2);
      n.fill();
    }
    // Black cloth spine on left
    n.fillStyle = '#141414';
    n.fillRect(0, 0, 68, 512);
    // White label box
    n.fillStyle = '#f3efe6';
    n.fillRect(150, 130, 240, 125);
    n.strokeStyle = '#2d2d2d';
    n.lineWidth = 3;
    n.strokeRect(158, 138, 224, 109);
    n.fillStyle = '#363636';
    n.font = 'bold 20px monospace';
    n.textAlign = 'center';
    n.fillText('COMPOSITION', 270, 188);
    n.font = '15px monospace';
    n.fillText('MEMORIES & NOTES', 270, 218);

    const notebookTexture = new THREE.CanvasTexture(nbCanvas);
    notebookTexture.colorSpace = THREE.SRGBColorSpace;

    // 4. Polka-dot pattern for left VHS box & teapot
    const polkaCanvas = document.createElement('canvas');
    polkaCanvas.width = 256;
    polkaCanvas.height = 256;
    const p = polkaCanvas.getContext('2d')!;
    p.fillStyle = '#b9c8d4';
    p.fillRect(0, 0, 256, 256);
    p.fillStyle = '#6f4245';
    for (let y = 16; y < 256; y += 32) {
      for (let x = 16; x < 256; x += 32) {
        p.beginPath();
        p.arc(x + ((y / 32) % 2) * 16, y, 5, 0, Math.PI * 2);
        p.fill();
      }
    }
    const polkaTexture = new THREE.CanvasTexture(polkaCanvas);
    polkaTexture.colorSpace = THREE.SRGBColorSpace;
    polkaTexture.wrapS = polkaTexture.wrapT = THREE.RepeatWrapping;

    roomTextureCache = { tileTexture, artTexture, artTextureAlt, notebookTexture, polkaTexture };
    return roomTextureCache;
  }, []);
}

/** 90-degree tiled corner walls, L-shaped cream countertop, and upper & lower sage cabinets. */
function CornerRoomShell() {
  const { tileTexture } = useRoomTextures();
  const { woodFloorTexture, counterTexture } = useDecorTextures();

  return (
    <group position={[0, 0, -2.1]}>
      {/* Warm hardwood plank floor flush with furniture legs */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 4.8]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial map={woodFloorTexture} roughness={0.62} metalness={0.04} />
      </mesh>

      {/* Corner vertical wood trim at the 90-degree apex */}
      <mesh position={[0, 2.35, 0.02]}>
        <boxGeometry args={[0.07, 4.9, 0.07]} />
        <meshStandardMaterial color="#63482f" roughness={0.7} />
      </mesh>

      {/* Left Tiled Wall (+45 deg) */}
      <group rotation={[0, Math.PI / 4, 0]}>
        <mesh position={[-2.9, 2.35, 0]} receiveShadow>
          <planeGeometry args={[5.8, 4.9]} />
          <meshStandardMaterial map={tileTexture} roughness={0.56} />
        </mesh>

        {/* Left Countertop Wing */}
        <mesh position={[-2.15, 0.86, 0.86]} castShadow receiveShadow>
          <boxGeometry args={[4.9, 0.14, 1.72]} />
          <meshStandardMaterial map={counterTexture} roughness={0.72} />
        </mesh>

        {/* Left Lower Built-in Sage Cabinet + Kickplate */}
        <group position={[-2.15, 0.395, 0.8]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[4.6, 0.79, 1.54]} />
            <meshStandardMaterial color="#3c4441" roughness={0.76} />
          </mesh>
          <mesh position={[0, -0.35, 0.04]} receiveShadow>
            <boxGeometry args={[4.62, 0.09, 1.48]} />
            <meshStandardMaterial color="#2a211b" roughness={0.85} />
          </mesh>
          {[-3.4, -2.35, -1.3].map((dx, i) => (
            <group key={i} position={[dx + 2.15, 0.03, 0.78]}>
              <mesh>
                <boxGeometry args={[0.92, 0.62, 0.03]} />
                <meshStandardMaterial color="#454e4b" roughness={0.68} />
              </mesh>
              <mesh position={[i % 2 === 0 ? 0.34 : -0.34, 0.16, 0.03]}>
                <sphereGeometry args={[0.028, 12, 12]} />
                <meshStandardMaterial color="#c9bfa9" metalness={0.5} roughness={0.32} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Left Upper Sage Cabinet */}
        <group position={[-2.05, 3.22, 0.42]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[3.4, 0.96, 0.84]} />
            <meshStandardMaterial color="#3c4441" roughness={0.72} />
          </mesh>
          {/* Cabinet doors */}
          {[-1.1, -0.05].map((dx, i) => (
            <group key={i} position={[dx, 0, 0.43]}>
              <mesh>
                <boxGeometry args={[0.96, 0.86, 0.03]} />
                <meshStandardMaterial color="#454e4b" roughness={0.68} />
              </mesh>
              <mesh position={[i === 0 ? 0.36 : -0.36, -0.22, 0.03]}>
                <sphereGeometry args={[0.035, 14, 14]} />
                <meshStandardMaterial color="#c9bfa9" metalness={0.45} roughness={0.35} />
              </mesh>
            </group>
          ))}
          {/* Open cubby & items on right end of left cabinet */}
          <mesh position={[1.05, -0.02, 0.06]}>
            <boxGeometry args={[1.05, 0.8, 0.76]} />
            <meshStandardMaterial color="#2d3331" roughness={0.85} />
          </mesh>
          {[-0.32, -0.18, -0.04, 0.1, 0.24].map((bx, i) => (
            <mesh key={i} position={[0.98 + bx, -0.12, 0.22]} castShadow>
              <boxGeometry args={[0.11, 0.56, 0.4]} />
              <meshStandardMaterial color={['#d3a49d', '#b8c3b1', '#d6c192', '#b9a8b8', '#c78c7d'][i]} roughness={0.85} />
            </mesh>
          ))}
          {/* Hanging mugs under left cabinet */}
          {[-0.9, -0.35].map((mx, i) => (
            <group key={i} position={[mx, -0.58, 0.28]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.075, 0.068, 0.14, 18]} />
                <meshStandardMaterial color="#efe8dc" roughness={0.4} />
              </mesh>
              <mesh position={[0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <torusGeometry args={[0.042, 0.012, 8, 16, Math.PI]} />
                <meshStandardMaterial color="#efe8dc" roughness={0.4} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* Right Tiled Wall (-45 deg) */}
      <group rotation={[0, -Math.PI / 4, 0]}>
        <mesh position={[2.9, 2.35, 0]} receiveShadow>
          <planeGeometry args={[5.8, 4.9]} />
          <meshStandardMaterial map={tileTexture} roughness={0.56} />
        </mesh>

        {/* Right Countertop Wing */}
        <mesh position={[2.15, 0.86, 0.86]} castShadow receiveShadow>
          <boxGeometry args={[4.9, 0.14, 1.72]} />
          <meshStandardMaterial map={counterTexture} roughness={0.72} />
        </mesh>

        {/* Right Lower Built-in Sage Cabinet + Kickplate */}
        <group position={[2.15, 0.395, 0.8]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[4.6, 0.79, 1.54]} />
            <meshStandardMaterial color="#3c4441" roughness={0.76} />
          </mesh>
          <mesh position={[0, -0.35, 0.04]} receiveShadow>
            <boxGeometry args={[4.62, 0.09, 1.48]} />
            <meshStandardMaterial color="#2a211b" roughness={0.85} />
          </mesh>
          {[1.3, 2.35, 3.4].map((dx, i) => (
            <group key={i} position={[dx - 2.15, 0.03, 0.78]}>
              <mesh>
                <boxGeometry args={[0.92, 0.62, 0.03]} />
                <meshStandardMaterial color="#454e4b" roughness={0.68} />
              </mesh>
              <mesh position={[i % 2 === 0 ? -0.34 : 0.34, 0.16, 0.03]}>
                <sphereGeometry args={[0.028, 12, 12]} />
                <meshStandardMaterial color="#c9bfa9" metalness={0.5} roughness={0.32} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Right Upper Sage Cabinet */}
        <group position={[2.05, 3.22, 0.42]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[3.4, 0.96, 0.84]} />
            <meshStandardMaterial color="#3c4441" roughness={0.72} />
          </mesh>
          {[0.05, 1.1].map((dx, i) => (
            <group key={i} position={[dx, 0, 0.43]}>
              <mesh>
                <boxGeometry args={[0.96, 0.86, 0.03]} />
                <meshStandardMaterial color="#454e4b" roughness={0.68} />
              </mesh>
              <mesh position={[i === 0 ? 0.36 : -0.36, -0.22, 0.03]}>
                <sphereGeometry args={[0.035, 14, 14]} />
                <meshStandardMaterial color="#c9bfa9" metalness={0.45} roughness={0.35} />
              </mesh>
            </group>
          ))}
          {/* Open cubby with jars */}
          <mesh position={[-1.05, -0.02, 0.06]}>
            <boxGeometry args={[1.05, 0.8, 0.76]} />
            <meshStandardMaterial color="#2d3331" roughness={0.85} />
          </mesh>
          {[-0.22, 0.12].map((jx, i) => (
            <group key={i} position={[-1.02 + jx, -0.2, 0.2]}>
              <mesh>
                <cylinderGeometry args={[0.09, 0.09, 0.28 + i * 0.08, 16]} />
                <meshStandardMaterial color={i === 0 ? '#d8cfb8' : '#c89b79'} roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.16 + i * 0.04, 0]}>
                <cylinderGeometry args={[0.095, 0.095, 0.04, 16]} />
                <meshStandardMaterial color="#6e503d" roughness={0.7} />
              </mesh>
            </group>
          ))}
          {/* Hanging mug under right cabinet */}
          <group position={[0.45, -0.58, 0.28]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.075, 0.068, 0.14, 18]} />
              <meshStandardMaterial color="#efe8dc" roughness={0.4} />
            </mesh>
            <mesh position={[0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[0.042, 0.012, 8, 16, Math.PI]} />
              <meshStandardMaterial color="#efe8dc" roughness={0.4} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Center Corner Countertop & Lower Base Filler */}
      <mesh position={[0, 0.86, 1.05]} rotation={[0, Math.PI / 4, 0]} receiveShadow>
        <boxGeometry args={[1.95, 0.14, 1.95]} />
        <meshStandardMaterial map={counterTexture} roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.395, 1.02]} rotation={[0, Math.PI / 4, 0]} receiveShadow>
        <boxGeometry args={[1.82, 0.79, 1.82]} />
        <meshStandardMaterial color="#3c4441" roughness={0.78} />
      </mesh>
    </group>
  );
}

/** Draped warm fairy string lights + colorful triangle bunting flags. */
function CornerStringLights({ on }: { on: boolean }) {
  const bulbs = useMemo(() => {
    const arr: [number, number, number][] = [];
    const total = 22;
    for (let i = 0; i <= total; i++) {
      const t = i / total;
      const x = -2.6 + t * 5.2;
      // catenary sag follows the corner walls
      const z = -0.28 - (1 - Math.abs(t - 0.5) * 2) * 1.22;
      const y = 2.72 - Math.sin(t * Math.PI) * 0.32;
      arr.push([x, y, z]);
    }
    return arr;
  }, []);

  // Bunting flags: smaller triangles, colorful, spaced between bulbs
  const buntingColors = ['#e07070', '#7eadcc', '#d4a847', '#8bbf87', '#c988b0', '#e09a5c', '#6ea8c0', '#d46e6e'];
  const buntingFlags = useMemo(() => {
    const flags: { pos: [number, number, number]; color: string; rot: number }[] = [];
    for (let i = 1; i < bulbs.length - 1; i += 2) {
      const p = bulbs[i];
      flags.push({
        pos: [p[0], p[1] - 0.065, p[2]],
        color: buntingColors[i % buntingColors.length],
        rot: (i % 3) * 0.18 - 0.18,
      });
    }
    return flags;
  }, [bulbs]);

  const curve = useMemo(() => new THREE.CatmullRomCurve3(bulbs.map((p) => new THREE.Vector3(...p))), [bulbs]);

  return (
    <group>
      {/* Cord */}
      <mesh>
        <tubeGeometry args={[curve, 80, 0.008, 6, false]} />
        <meshStandardMaterial color="#252020" roughness={0.9} />
      </mesh>

      {/* Triangle bunting flags */}
      {buntingFlags.map((f, i) => (
        <mesh key={`flag-${i}`} position={f.pos} rotation={[0, f.rot, 0]}>
          <coneGeometry args={[0.055, 0.1, 3]} />
          <meshStandardMaterial color={f.color} roughness={0.7} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* Warm glowing bulbs */}
      {bulbs.map((p, i) => (
        <group key={i} position={[p[0], p[1] - 0.025, p[2]]}>
          {/* Socket cap */}
          <mesh position={[0, 0.016, 0]}>
            <cylinderGeometry args={[0.016, 0.014, 0.022, 8]} />
            <meshStandardMaterial color="#2a2420" roughness={0.9} />
          </mesh>
          {/* Glass bulb */}
          <mesh>
            <sphereGeometry args={[0.038, 12, 10]} />
            <meshStandardMaterial
              color={on ? '#fff3c8' : '#7a7268'}
              emissive={on ? '#ffcc66' : '#000000'}
              emissiveIntensity={on ? 2.4 : 0}
              roughness={0.18}
              transparent
              opacity={on ? 0.92 : 0.7}
            />
          </mesh>
          {/* Tiny scatter light every 4th bulb when on */}
          {on && i % 4 === 0 && (
            <pointLight color="#ffe8a0" intensity={0.6} distance={1.5} decay={2.5} />
          )}
        </group>
      ))}
      {/* Main overhead warm light from string lights */}
      <pointLight position={[-1.1, 2.4, -1.0]} color="#ffcc7a" intensity={on ? 2.8 : 0.4} distance={7} decay={2} />
      <pointLight position={[1.1, 2.4, -1.0]} color="#ffcc7a" intensity={on ? 2.8 : 0.4} distance={7} decay={2} />
    </group>
  );
}

/** Centerpiece retro portable DVD/CD player with live interactive screen + open CD jewel case. */
function PortablePlayer({
  onClick,
  onStop,
  activeCassette,
  playbackState,
  cassetteSlotRef,
  playerScreenRef,
  isDraggingCassette,
  isHoveringSlot,
  coverTexture,
}: {
  onClick: () => void;
  onStop: () => void;
  activeCassette: MemoryCassette | null;
  playbackState: TvPlaybackState;
  cassetteSlotRef: RefObject<THREE.Mesh>;
  playerScreenRef: RefObject<THREE.Mesh>;
  isDraggingCassette: boolean;
  isHoveringSlot: boolean;
  coverTexture?: THREE.Texture;
}) {
  const screen = useMemo(() => {
    const canvas = document.createElement('canvas');
    // Match 0.96 x 0.52 screen aspect ratio (1.846:1) so images & text never stretch
    canvas.width = 960;
    canvas.height = 520;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return { canvas, texture };
  }, []);
  const [displayTexture, setDisplayTexture] = useState<THREE.Texture>(screen.texture);
  const [isTvVideoPlaying, setIsTvVideoPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const discSpinnerRef = useRef<THREE.Group>(null);
  const slotGlowRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (discSpinnerRef.current && (playbackState === 'playing' || playbackState === 'loading')) {
      discSpinnerRef.current.rotation.y += dt * (playbackState === 'loading' ? 6.5 : 2.8);
    }
    if (slotGlowRef.current) {
      const targetEmissive = isHoveringSlot ? 1.55 : isDraggingCassette ? 0.75 : 0;
      slotGlowRef.current.emissiveIntensity = THREE.MathUtils.damp(
        slotGlowRef.current.emissiveIntensity,
        targetEmissive,
        10,
        dt
      );
    }
  });

  useEffect(() => {
    const ctx = screen.canvas.getContext('2d')!;
    const W = screen.canvas.width;
    const H = screen.canvas.height;
    const drawScreen = (title: string, subtitle: string, progress = 0) => {
      const grad = ctx.createRadialGradient(W / 2, H * 0.43, 20, W / 2, H / 2, W * 0.55);
      grad.addColorStop(0, '#362d28');
      grad.addColorStop(1, '#191412');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(232, 212, 180, 0.32)';
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 32, W - 72, H - 64);

      ctx.fillStyle = '#c5b08f';
      ctx.font = '500 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SUDUT KECIL KITA', W / 2, 148);

      ctx.fillStyle = '#f5ead6';
      ctx.font = 'italic 50px Georgia';
      ctx.fillText(title.slice(0, 30), W / 2, 248);

      ctx.fillStyle = '#b4a590';
      ctx.font = '20px monospace';
      ctx.fillText(subtitle.slice(0, 52), W / 2, 316);

      if (playbackState === 'loading') {
        ctx.fillStyle = 'rgba(231,207,164,.2)';
        ctx.fillRect(220, 368, W - 440, 8);
        ctx.fillStyle = '#d7b77e';
        ctx.fillRect(220, 368, (W - 440) * progress, 8);
        ctx.fillStyle = '#c5b08f';
        ctx.font = '15px monospace';
        ctx.fillText('MENYIAPKAN KENANGAN…', W / 2, 412);
      }
      screen.texture.needsUpdate = true;
    };

    setDisplayTexture(screen.texture);
    setIsTvVideoPlaying(false);
    videoRef.current = null;
    if (playerScreenRef.current) playerScreenRef.current.scale.set(1, 1, 1);

    let image: HTMLImageElement | null = null;
    let video: HTMLVideoElement | null = null;
    let videoTexture: THREE.VideoTexture | null = null;
    let raf = 0;

    if (playbackState === 'loading') {
      let progress = 0;
      drawScreen('sebentar lagi', 'kenangan sedang disiapkan', progress);
      const started = performance.now();
      const animate = () => {
        progress = Math.min(1, (performance.now() - started) / 1150);
        drawScreen('sebentar lagi', 'kenangan sedang disiapkan', progress);
        if (progress < 1) raf = requestAnimationFrame(animate);
      };
      raf = requestAnimationFrame(animate);
    } else if (playbackState === 'error' && activeCassette) {
      drawScreen(activeCassette.title, 'kenangan ini belum dapat dibuka');
    } else if (playbackState === 'playing' && activeCassette?.src) {
      if (activeCassette.type === 'image') {
        drawScreen(activeCassette.title, activeCassette.description || 'Kenangan yang kusimpan baik-baik');
        image = new Image();
        image.onload = () => {
          ctx.fillStyle = '#181311';
          ctx.fillRect(0, 0, W, H);
          const padX = 24;
          const padY = 18;
          const areaW = W - padX * 2;
          const areaH = 420;
          ctx.save();
          ctx.beginPath();
          ctx.rect(padX, padY, areaW, areaH);
          ctx.clip();
          // Soft ambient fill behind the uncropped photo
          ctx.filter = 'blur(18px) brightness(0.45)';
          const coverScale = Math.max(areaW / image!.width, areaH / image!.height);
          const cw = image!.width * coverScale;
          const ch = image!.height * coverScale;
          ctx.drawImage(image!, padX + (areaW - cw) / 2, padY + (areaH - ch) / 2, cw, ch);
          ctx.filter = 'none';
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          const scale = Math.min(areaW / image!.width, areaH / image!.height);
          const width = image!.width * scale;
          const height = image!.height * scale;
          ctx.drawImage(image!, padX + (areaW - width) / 2, padY + (areaH - height) / 2, width, height);
          ctx.restore();

          ctx.fillStyle = 'rgba(20,16,14,.9)';
          ctx.fillRect(0, 448, W, H - 448);
          ctx.fillStyle = '#f5ead6';
          ctx.font = 'italic 26px Georgia';
          ctx.textAlign = 'center';
          ctx.fillText(activeCassette.title.slice(0, 52), W / 2, 490);
          screen.texture.needsUpdate = true;
        };
        image.onerror = () => drawScreen(activeCassette.title, 'foto ini belum dapat dibuka');
        image.src = activeCassette.src;
      } else {
        video = document.createElement('video');
        video.src = activeCassette.src;
        videoRef.current = video;
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        videoTexture = new THREE.VideoTexture(video);
        videoTexture.colorSpace = THREE.SRGBColorSpace;
        setDisplayTexture(videoTexture);
        video.addEventListener('loadedmetadata', () => {
          if (!video || !playerScreenRef.current || !video.videoHeight) return;
          const videoAspect = video.videoWidth / video.videoHeight;
          const screenAspect = 0.96 / 0.52;
          if (videoAspect < screenAspect) {
            playerScreenRef.current.scale.set(videoAspect / screenAspect, 1, 1);
          } else {
            playerScreenRef.current.scale.set(1, screenAspect / videoAspect, 1);
          }
        }, { once: true });
        video.addEventListener('error', () => {
          setIsTvVideoPlaying(false);
          setDisplayTexture(screen.texture);
          drawScreen(activeCassette.title, 'video ini belum dapat dibuka');
        }, { once: true });
        video.addEventListener('playing', () => setIsTvVideoPlaying(true));
        video.addEventListener('pause', () => setIsTvVideoPlaying(false));
        video.play().catch(() => {
          setIsTvVideoPlaying(false);
          setDisplayTexture(screen.texture);
          drawScreen(activeCassette.title, 'gunakan video berformat MP4 atau WebM');
        });
      }
    } else {
      drawScreen('Halo, kamu.', 'Masukkan kaset untuk memutar kenangan.');
    }

    return () => {
      cancelAnimationFrame(raf);
      if (image) {
        image.onload = null;
        image.onerror = null;
      }
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
      videoRef.current = null;
      if (videoTexture) videoTexture.dispose();
    };
  }, [
    screen,
    playerScreenRef,
    activeCassette?.id,
    activeCassette?.src,
    activeCassette?.title,
    activeCassette?.description,
    activeCassette?.type,
    playbackState,
  ]);

  useEffect(() => () => screen.texture.dispose(), [screen]);

  const { artTexture } = useRoomTextures();
  const jewelCover = coverTexture || artTexture;

  return (
    <group position={[0, 0.93, -1.06]}>
      {/* Portable DVD/CD Player Base */}
      <mesh position={[0, 0.045, 0.14]} castShadow receiveShadow>
        <boxGeometry args={[1.08, 0.09, 0.84]} />
        <meshStandardMaterial color="#a69f96" roughness={0.44} metalness={0.22} />
      </mesh>
      {/* Disc Lid Circle + spinning spindle window */}
      <mesh position={[-0.14, 0.094, 0.12]} receiveShadow>
        <cylinderGeometry args={[0.29, 0.29, 0.015, 36]} />
        <meshStandardMaterial color="#968f86" roughness={0.38} metalness={0.28} />
      </mesh>
      <group ref={discSpinnerRef} position={[-0.14, 0.103, 0.12]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.04, 0.22, 32]} />
          <meshStandardMaterial
            color={playbackState === 'playing' || playbackState === 'loading' ? '#c5d3cd' : '#7b746c'}
            metalness={0.55}
            roughness={0.22}
            transparent
            opacity={0.62}
          />
        </mesh>
        <mesh position={[0.12, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.022, 12]} />
          <meshStandardMaterial color="#efe5d2" roughness={0.5} />
        </mesh>
      </group>
      <mesh ref={cassetteSlotRef} position={[0.04, 0.101, 0.41]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.56, 0.12]} />
        <meshStandardMaterial
          ref={slotGlowRef}
          color={isHoveringSlot ? '#f3d284' : isDraggingCassette ? '#d8b875' : '#433a31'}
          emissive={isHoveringSlot ? '#e8a840' : isDraggingCassette ? '#b67d30' : '#000000'}
          emissiveIntensity={0}
          roughness={0.42}
        />
      </mesh>
      {isDraggingCassette && (
        <Html position={[0.04, 0.24, 0.41]} transform distanceFactor={4.2} style={{ pointerEvents: 'none' }}>
          <div className={`tv-drop-hint ${isHoveringSlot ? 'is-ready' : ''}`}>
            {isHoveringSlot ? 'Lepaskan untuk memutar' : 'Arahkan kaset ke sini'}
          </div>
        </Html>
      )}
      {/* Playback buttons on right side of base */}
      {[
        [0.32, 0.04],
        [0.41, 0.04],
        [0.32, 0.15],
        [0.41, 0.15],
        [0.32, 0.26],
        [0.41, 0.26],
      ].map(([bx, bz], i) => (
        <mesh key={i} position={[bx, 0.095, bz]}>
          <boxGeometry args={[0.06, 0.014, 0.05]} />
          <meshStandardMaterial color="#d8d1c7" roughness={0.4} metalness={0.18} />
        </mesh>
      ))}
      {/* Hinge */}
      <mesh position={[0, 0.11, -0.26]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 0.42, 16]} />
        <meshStandardMaterial color="#878078" roughness={0.42} metalness={0.3} />
      </mesh>

      {/* Flip-up Lid & Screen */}
      <group position={[0, 0.12, -0.26]} rotation={[-0.1, 0, 0]}>
        <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.12, 0.86, 0.065]} />
          <meshStandardMaterial color="#aba49b" roughness={0.48} metalness={0.2} />
        </mesh>
        {/* Left & Right Speaker Grilles */}
        {[-0.45, 0.45].map((sx, i) => (
          <mesh key={i} position={[sx, 0.26, 0.036]}>
            <planeGeometry args={[0.14, 0.26]} />
            <meshStandardMaterial color="#3c3733" roughness={0.9} />
          </mesh>
        ))}
        {/* Dark backing behind scaled video/screen */}
        <mesh position={[0, 0.51, 0.035]}>
          <planeGeometry args={[0.96, 0.52]} />
          <meshBasicMaterial color="#14100e" />
        </mesh>
        {/* Live Screen */}
        <Hotspot
          label={
            playbackState === 'playing' || playbackState === 'loading' || playbackState === 'error'
              ? 'Keluarkan kaset'
              : 'Buka galeri foto'
          }
          onActivate={
            playbackState === 'playing' || playbackState === 'loading' || playbackState === 'error'
              ? onStop
              : onClick
          }
          position={[0, 0.51, 0.038]}
          labelOffset={[0, 0.36, 0.06]}
        >
          <mesh ref={playerScreenRef}>
            <planeGeometry args={[0.96, 0.52]} />
            <meshBasicMaterial map={displayTexture} toneMapped={false} />
          </mesh>
        </Hotspot>
        {(playbackState === 'playing' || playbackState === 'loading') && (
          <pointLight position={[0, 0.52, 0.28]} color="#ffe2b8" intensity={0.65} distance={2.2} decay={2} />
        )}
        {(playbackState === 'playing' || playbackState === 'loading' || playbackState === 'error') && (
          <Html position={[0, 0.14, 0.06]} transform distanceFactor={4.2}>
            <div className="tv-controls">
              {activeCassette?.type === 'video' && playbackState === 'playing' && (
                <button
                  className="tv-eject-button"
                  onClick={() => {
                    const video = videoRef.current;
                    if (!video) return;
                    if (video.paused) video.play().catch(() => undefined);
                    else video.pause();
                  }}
                >
                  {isTvVideoPlaying ? 'JEDA' : 'PUTAR'}
                </button>
              )}
              <button className="tv-eject-button" onClick={onStop}>
                KELUARKAN
              </button>
            </div>
          </Html>
        )}
      </group>

      {/* Open CD Jewel Case lying in front-right of the player (clear of cassettes) */}
      <Hotspot
        label="Buka galeri foto"
        onActivate={onClick}
        position={[0.22, 0.014, 0.84]}
        labelOffset={[0, 0.32, 0]}
      >
        {/* Left cover */}
        <mesh position={[-0.29, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.54, 0.022, 0.44]} />
          <meshStandardMaterial color="#e6dfd3" roughness={0.7} />
        </mesh>
        <mesh position={[-0.29, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.48, 0.38]} />
          <meshStandardMaterial map={jewelCover} roughness={0.85} />
        </mesh>
        {/* Right clear disc tray */}
        <mesh position={[0.29, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.54, 0.022, 0.44]} />
          <meshStandardMaterial color="#d8d4cd" roughness={0.35} transparent opacity={0.85} />
        </mesh>
        <mesh position={[0.29, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.035, 0.175, 32]} />
          <meshStandardMaterial color="#bab5ae" roughness={0.3} metalness={0.2} />
        </mesh>
      </Hotspot>
    </group>
  );
}

/** Left side: Pastel VHS / Memory Box Set spines (opens Scrapbook). */
function PastelMemoryBoxes({ undiscovered, onClick }: { undiscovered: boolean; onClick: () => void }) {
  const { polkaTexture } = useRoomTextures();
  const spineColors = ['#d89aa2', '#9fb0bf', '#cc836f', '#899878', '#ceb078'];

  return (
    <Hotspot
      label="Buka album kenangan"
      onActivate={onClick}
      position={[-1.48, 0.93, -0.82]}
      rotation={[0, 0.62, 0]}
      labelOffset={[0, 0.92, 0]}
      undiscovered={undiscovered}
      beaconOffset={[0, 0.82, 0]}
    >
      {/* Polka-dot end box */}
      <mesh position={[-0.38, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 0.72, 0.5]} />
        <meshStandardMaterial map={polkaTexture} roughness={0.86} />
      </mesh>
      {/* 5 Pastel memory boxes */}
      {spineColors.map((color, i) => (
        <group key={color} position={[-0.22 + i * 0.145, 0.36 + (i % 2) * 0.01, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.135, 0.72, 0.48]} />
            <meshStandardMaterial color={color} roughness={0.82} />
          </mesh>
          {/* Little star badge on spine */}
          <mesh position={[0, 0.24, 0.245]}>
            <circleGeometry args={[0.028, 5]} />
            <meshStandardMaterial color="#f6eedc" roughness={0.8} />
          </mesh>
          {/* Spine label */}
          <mesh position={[0, -0.02, 0.244]}>
            <planeGeometry args={[0.075, 0.32]} />
            <meshStandardMaterial color="#f5ede0" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </Hotspot>
  );
}

/** Small potted green plant in front of the memory boxes. */
function CornerPlant() {
  const leafMats = ['#4d6b47', '#618056', '#3d5739'];
  return (
    <group position={[-1.62, 0.93, -0.18]}>
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.1, 0.24, 24]} />
        <meshStandardMaterial color="#8d6b53" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.125, 0.125, 0.02, 20]} />
        <meshStandardMaterial color="#382c23" roughness={1} />
      </mesh>
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.12, 0.34 + (i % 3) * 0.04, Math.sin(a) * 0.12]}
            rotation={[Math.cos(a) * 0.7, a, Math.sin(a) * 0.7]}
            scale={[0.075, 0.19, 0.03]}
            castShadow
          >
            <sphereGeometry args={[1, 12, 12]} />
            <meshStandardMaterial color={leafMats[i % 3]} roughness={0.78} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
}

/** Striped red-and-white popcorn cup on the far left. */
function PopcornCup() {
  return (
    <group position={[-2.2, 0.93, 0.06]} rotation={[0, 0.25, 0]}>
      <mesh position={[0, 0.15, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.1, 0.3, 16]} />
        <meshStandardMaterial color="#f5efe6" roughness={0.75} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 0.15, 0]} rotation={[0, (i * Math.PI) / 4, 0]}>
          <boxGeometry args={[0.25, 0.28, 0.045]} />
          <meshStandardMaterial color="#a63e3b" roughness={0.78} />
        </mesh>
      ))}
      {Array.from({ length: 11 }).map((_, i) => {
        const a = (i / 11) * Math.PI * 2;
        const r = i % 3 === 0 ? 0.02 : 0.08;
        return (
          <mesh key={i} position={[Math.cos(a) * r, 0.31 + (i % 3) * 0.025, Math.sin(a) * r]} castShadow>
            <sphereGeometry args={[0.042, 10, 10]} />
            <meshStandardMaterial color={i % 2 ? '#f7ecd4' : '#eed8a8'} roughness={0.88} />
          </mesh>
        );
      })}
    </group>
  );
}

/** Marbled composition notebook (opens Letter) + tickets & round coaster. */
function CompositionNotebook({ undiscovered, onClick }: { undiscovered: boolean; onClick: () => void }) {
  const { notebookTexture } = useRoomTextures();
  return (
    <group position={[-1.64, 0.94, 0.58]}>
      <Hotspot
        label="Baca surat panjang"
        onActivate={onClick}
        rotation={[0, 0.32, 0]}
        labelOffset={[0, 0.34, 0]}
        undiscovered={undiscovered}
        beaconOffset={[0, 0.22, 0]}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.54, 0.036, 0.7]} />
          <meshStandardMaterial map={notebookTexture} roughness={0.86} />
        </mesh>
      </Hotspot>
      {/* Little pastel ticket stubs */}
      <mesh position={[-0.6, -0.004, 0.18]} rotation={[0, 0.22, 0]} receiveShadow>
        <boxGeometry args={[0.24, 0.008, 0.11]} />
        <meshStandardMaterial color="#d8c3b8" roughness={0.92} />
      </mesh>
      <mesh position={[-0.54, -0.002, 0.26]} rotation={[0, -0.14, 0]} receiveShadow>
        <boxGeometry args={[0.24, 0.008, 0.11]} />
        <meshStandardMaterial color="#c4cfba" roughness={0.92} />
      </mesh>
      {/* Round coaster */}
      <mesh position={[-0.22, -0.004, 0.52]} receiveShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.01, 28]} />
        <meshStandardMaterial color="#e8dfd2" roughness={0.85} />
      </mesh>
    </group>
  );
}

/** Interactive yellow sticky note beside the notebook (opens Note modal). */
function StickyNoteProp({ undiscovered, onClick }: { undiscovered: boolean; onClick: () => void }) {
  const noteTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#f3e59a';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(205, 160, 120, 0.45)';
    ctx.fillRect(76, 8, 104, 24);
    ctx.strokeStyle = 'rgba(90, 70, 50, 0.26)';
    ctx.lineWidth = 3;
    for (let y = 78; y <= 178; y += 34) {
      ctx.beginPath();
      ctx.moveTo(36, y);
      ctx.lineTo(220, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#a44d46';
    ctx.font = 'bold 34px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('♡', 128, 218);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
  useEffect(() => () => noteTex.dispose(), [noteTex]);

  return (
    <Hotspot
      label="Baca catatan tempel"
      onActivate={onClick}
      position={[-1.08, 0.938, 0.72]}
      rotation={[0, -0.18, 0]}
      labelOffset={[0, 0.26, 0]}
      undiscovered={undiscovered}
      beaconOffset={[0, 0.16, 0]}
    >
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.01, 0.24]} />
        <meshStandardMaterial map={noteTex} roughness={0.86} />
      </mesh>
    </Hotspot>
  );
}

/** Pink cosmos flowers in a small glass vase. */
function PinkVase() {
  const flowerOffsets: [number, number, number][] = [
    [-0.04, 0.44, 0.02],
    [0.05, 0.48, -0.02],
    [0.01, 0.39, 0.05],
  ];
  return (
    <group position={[0.78, 0.93, -0.96]}>
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.085, 0.24, 20]} />
        <meshStandardMaterial color="#e7e3dc" roughness={0.22} transparent opacity={0.72} />
      </mesh>
      {flowerOffsets.map(([fx, fy, fz], i) => (
        <group key={i}>
          <mesh position={[fx * 0.5, fy * 0.55, fz * 0.5]} rotation={[fz * 1.2, 0, -fx * 1.2]}>
            <cylinderGeometry args={[0.007, 0.007, fy * 0.85, 6]} />
            <meshStandardMaterial color="#58704e" roughness={0.8} />
          </mesh>
          <group position={[fx, fy, fz]} rotation={[0.45, i * 0.6, 0]}>
            {Array.from({ length: 6 }).map((_, p) => (
              <mesh
                key={p}
                position={[Math.cos((p / 6) * Math.PI * 2) * 0.04, 0, Math.sin((p / 6) * Math.PI * 2) * 0.04]}
                rotation={[0, -(p / 6) * Math.PI * 2, 0]}
                scale={[0.045, 0.012, 0.026]}
              >
                <sphereGeometry args={[1, 8, 8]} />
                <meshStandardMaterial color="#e691a6" roughness={0.7} />
              </mesh>
            ))}
            <mesh>
              <sphereGeometry args={[0.02, 8, 8]} />
              <meshStandardMaterial color="#f0c869" roughness={0.6} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

/** Terracotta leaning picture frame (opens hero photo in Memory Gallery). */
function CoralFrame({
  photos,
  undiscovered,
  onOpenPhoto,
}: {
  photos: MemoryPhoto[];
  undiscovered: boolean;
  onOpenPhoto: (photoIndex: number) => void;
}) {
  const { artTextureAlt } = useRoomTextures();
  const memoryTextures = useMemoryTextures(photos);
  // Prefer the high-res portrait photo (memory-07 at index 6) or first available portrait/photo
  const heroIndex = memoryTextures.length > 6 ? 6 : 0;
  const framedPhoto = memoryTextures[heroIndex] || memoryTextures[0];
  const framedAspect = textureAspect(framedPhoto);
  const photoMaxW = 0.52;
  const photoMaxH = 0.68;
  const framedWidth = framedAspect >= photoMaxW / photoMaxH ? photoMaxW : photoMaxH * framedAspect;
  const framedHeight = framedWidth / framedAspect;
  const matW = framedWidth + 0.12;
  const matH = framedHeight + 0.12;
  const frameW = matW + 0.12;
  const frameH = matH + 0.12;

  return (
    <Hotspot
      label="Lihat foto utama"
      onActivate={() => onOpenPhoto(heroIndex)}
      position={[1.18, 0.93 + frameH / 2, -0.82]}
      rotation={[-0.08, -0.62, 0]}
      labelOffset={[0, frameH / 2 + 0.16, 0]}
      undiscovered={undiscovered}
      beaconOffset={[0, frameH / 2 + 0.08, 0.04]}
    >
      <mesh castShadow receiveShadow>
        <boxGeometry args={[frameW, frameH, 0.05]} />
        <meshStandardMaterial color="#b94835" roughness={0.58} />
      </mesh>
      <mesh position={[0, 0, 0.028]}>
        <planeGeometry args={[matW, matH]} />
        <meshStandardMaterial color="#f4ede1" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0, 0.032]}>
        <planeGeometry args={[framedWidth, framedHeight]} />
        <meshStandardMaterial map={framedPhoto || artTextureAlt} roughness={0.78} />
      </mesh>
    </Hotspot>
  );
}

/** Glowing yellow tulip candle (toggles warm room lighting). */
function GlowingCandle({ on, undiscovered, onClick }: { on: boolean; undiscovered: boolean; onClick: () => void }) {
  const flameRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (flameRef.current && on) {
      const t = clock.elapsedTime;
      const s = 1 + Math.sin(t * 8.3) * 0.09 + Math.sin(t * 13.7) * 0.05;
      flameRef.current.scale.set(s * 0.95, s, s * 0.95);
    }
  });

  return (
    <Hotspot
      label={on ? 'Redupkan lampu meja' : 'Nyalakan lampu hangat'}
      onActivate={onClick}
      position={[0.88, 0.93, -0.25]}
      labelOffset={[0, 0.45, 0]}
      undiscovered={undiscovered}
      beaconOffset={[0, 0.36, 0]}
    >
      {/* Candle body — warm yellow beeswax */}
      <mesh position={[0, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.09, 0.2, 20]} />
        <meshStandardMaterial
          color="#f4d575"
          emissive={on ? '#e8a030' : '#000000'}
          emissiveIntensity={on ? 0.45 : 0}
          roughness={0.5}
        />
      </mesh>
      {/* Melted wax rim */}
      <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.02, 0.088, 20]} />
        <meshStandardMaterial color="#f8e396" roughness={0.32} />
      </mesh>
      {/* Wick */}
      <mesh position={[0, 0.205, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 0.018, 6]} />
        <meshStandardMaterial color="#2a1a0e" roughness={1} />
      </mesh>
      {/* Flame — teardrop cone */}
      {on && (
        <mesh ref={flameRef} position={[0, 0.252, 0]}>
          <coneGeometry args={[0.025, 0.09, 10]} />
          <meshBasicMaterial color="#fff4c2" />
        </mesh>
      )}
      {/* Inner hot flame core */}
      {on && (
        <mesh position={[0, 0.248, 0]}>
          <coneGeometry args={[0.012, 0.055, 8]} />
          <meshBasicMaterial color="#ffe080" />
        </mesh>
      )}
      {/* Dynamic point light — candle glow */}
      <pointLight
        position={[0, 0.38, 0]}
        color="#ff9a30"
        intensity={on ? 3.6 : 0.08}
        distance={3.8}
        decay={2}
      />
      {/* Softer fill light slightly above, wider radius */}
      <pointLight
        position={[0, 0.65, 0]}
        color="#ffb84a"
        intensity={on ? 1.8 : 0}
        distance={6.5}
        decay={2}
      />
    </Hotspot>
  );
}

/** Polka-dot terracotta teapot and dark teacup on saucer with interactive rising steam. */
function TeaSet({
  steaming,
  undiscovered,
  onClick,
}: {
  steaming: boolean;
  undiscovered: boolean;
  onClick: () => void;
}) {
  const steamRef = useRef<THREE.Group>(null);
  const wisps = useMemo(
    () => [
      { offset: 0, x: -0.02, z: 0.01 },
      { offset: 0.7, x: 0.025, z: -0.01 },
      { offset: 1.4, x: 0, z: 0.02 },
    ],
    []
  );

  const potBody = useLathe([[0, 0], [0.09, 0], [0.145, 0.04], [0.17, 0.12], [0.155, 0.2], [0.105, 0.255], [0.075, 0.27], [0, 0.27]]);
  const saucer = useLathe([[0, 0], [0.08, 0], [0.135, 0.014], [0.158, 0.032], [0.15, 0.036], [0.12, 0.022], [0, 0.016]]);
  const cup = useLathe([[0, 0], [0.055, 0], [0.085, 0.03], [0.102, 0.08], [0.108, 0.135], [0.099, 0.136], [0.092, 0.08], [0.075, 0.03], [0, 0.018]]);
  const potSpout = useTube([[-0.14, 0.09, 0], [-0.21, 0.13, 0], [-0.235, 0.21, 0], [-0.275, 0.245, 0]], 0.022);
  const potHandle = useTube([[0.14, 0.21, 0], [0.235, 0.215, 0], [0.255, 0.12, 0], [0.15, 0.065, 0]], 0.018);

  useFrame(({ clock }) => {
    if (!steamRef.current) return;
    steamRef.current.children.forEach((child, i) => {
      const w = wisps[i];
      const t = ((clock.elapsedTime * 0.55 + w.offset) % 1);
      child.position.y = 0.16 + t * 0.28;
      child.position.x = w.x + Math.sin(clock.elapsedTime * 2 + i) * 0.018;
      const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
      if (mat) {
        mat.opacity = Math.sin(t * Math.PI) * (steaming ? 0.36 : 0.16);
      }
      child.scale.setScalar(0.6 + t * 0.8);
    });
  });

  return (
    <Hotspot
      label="Seduh & nikmati teh hangat"
      onActivate={onClick}
      position={[1.48, 0.93, -0.18]}
      labelOffset={[-0.08, 0.52, 0.1]}
      undiscovered={undiscovered}
      beaconOffset={[-0.12, 0.34, 0.24]}
    >
      {/* Glazed polka-dot teapot */}
      <group position={[0.12, 0.02, -0.14]} rotation={[0, -0.4, 0]}>
        <mesh geometry={potBody} castShadow receiveShadow>
          <meshPhysicalMaterial color="#c9573f" roughness={0.2} clearcoat={1} clearcoatRoughness={0.08} />
        </mesh>
        {Array.from({ length: 14 }).map((_, i) => {
          const a = (i / 14) * Math.PI * 2;
          const high = i % 2 === 0;
          const r = high ? 0.167 : 0.169;
          return (
            <mesh key={i} position={[Math.cos(a) * r, high ? 0.16 : 0.095, Math.sin(a) * r]} rotation={[0, Math.PI / 2 - a, 0]} scale={[1, 1, 0.25]}>
              <sphereGeometry args={[0.017, 14, 12]} />
              <meshPhysicalMaterial color="#f6e6d6" roughness={0.2} clearcoat={1} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.268, 0]} scale={[1, 0.34, 1]}>
          <sphereGeometry args={[0.083, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial color="#e8b8a8" roughness={0.18} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0.31, 0]}>
          <sphereGeometry args={[0.024, 18, 14]} />
          <meshPhysicalMaterial color="#c9a063" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh geometry={potSpout} castShadow>
          <meshPhysicalMaterial color="#c9573f" roughness={0.2} clearcoat={1} />
        </mesh>
        <mesh geometry={potHandle} castShadow>
          <meshPhysicalMaterial color="#c9573f" roughness={0.2} clearcoat={1} />
        </mesh>
      </group>

      {/* Teacup & Saucer */}
      <group position={[-0.12, 0.02, 0.24]}>
        <mesh geometry={saucer} position={[0, -0.012, 0]} receiveShadow castShadow>
          <meshPhysicalMaterial color="#ece5da" roughness={0.18} clearcoat={1} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={cup} position={[0, 0.012, 0]} castShadow>
          <meshPhysicalMaterial color="#2c3b37" roughness={0.18} clearcoat={1} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0.108, 0.082, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <torusGeometry args={[0.036, 0.01, 10, 24, Math.PI]} />
          <meshPhysicalMaterial color="#2c3b37" roughness={0.18} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0.128, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.095, 32]} />
          <meshPhysicalMaterial color="#6b3a1c" roughness={0.04} clearcoat={1} />
        </mesh>
        <group ref={steamRef}>
          {wisps.map((w, i) => (
            <mesh key={i} position={[w.x, 0.18, w.z]}>
              <sphereGeometry args={[0.026, 8, 8]} />
              <meshBasicMaterial color="#fff6e8" transparent opacity={0.18} depthWrite={false} />
            </mesh>
          ))}
        </group>
      </group>
    </Hotspot>
  );
}

/** White frosted berry cake on pink pedestal stand under translucent glass cloche (opens Surprise). */
function ClocheCake({ undiscovered, onClick }: { undiscovered: boolean; onClick: () => void }) {
  const domeRef = useRef<THREE.Group>(null);
  const [lifted, setLifted] = useState(false);

  const dome = useLathe([[0.298, 0], [0.294, 0.14], [0.29, 0.3], [0.27, 0.4], [0.22, 0.48], [0.14, 0.535], [0.05, 0.557], [0.012, 0.57]], 64);

  useFrame((_, delta) => {
    if (!domeRef.current) return;
    const dt = Math.min(delta, 0.05);
    domeRef.current.position.y = THREE.MathUtils.damp(domeRef.current.position.y, lifted ? 0.12 : 0, 7, dt);
  });

  return (
    <Hotspot
      label="Buka tudung kue"
      onActivate={() => {
        setLifted(true);
        window.setTimeout(() => setLifted(false), 900);
        onClick();
      }}
      position={[2.2, 0.93, 0.02]}
      labelOffset={[0, 1.02, 0]}
      undiscovered={undiscovered}
      beaconOffset={[0, 0.94, 0]}
    >
      {/* Pink Pedestal Stand */}
      <mesh position={[0, 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.17, 0.06, 28]} />
        <meshStandardMaterial color="#d49aa5" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.07, 0.12, 20]} />
        <meshStandardMaterial color="#d49aa5" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.17, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.3, 0.035, 36]} />
        <meshStandardMaterial color="#e0adb6" roughness={0.45} />
      </mesh>

      {/* Cake Body */}
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.23, 0.24, 0.24, 32]} />
        <meshStandardMaterial color="#f2eae1" roughness={0.78} />
      </mesh>
      {/* Frosting rim, drips and piped cream */}
      <mesh position={[0, 0.418, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.215, 0.02, 14, 48]} />
        <meshPhysicalMaterial color="#d9707c" roughness={0.25} clearcoat={0.8} />
      </mesh>
      <mesh position={[0, 0.422, 0]}>
        <cylinderGeometry args={[0.222, 0.222, 0.012, 48]} />
        <meshPhysicalMaterial color="#d9707c" roughness={0.25} clearcoat={0.8} />
      </mesh>
      {Array.from({ length: 16 }).map((_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const length = 0.025 + ((i * 7) % 5) * 0.012;
        return (
          <mesh key={`drip-${i}`} position={[Math.cos(a) * 0.231, 0.41 - length / 2, Math.sin(a) * 0.231]}>
            <capsuleGeometry args={[0.014, length, 6, 12]} />
            <meshPhysicalMaterial color="#d9707c" roughness={0.25} clearcoat={0.8} />
          </mesh>
        );
      })}
      {Array.from({ length: 20 }).map((_, i) => {
        const a = (i / 20) * Math.PI * 2;
        return (
          <mesh key={`pearl-${i}`} position={[Math.cos(a) * 0.243, 0.192, Math.sin(a) * 0.243]}>
            <sphereGeometry args={[0.022, 14, 12]} />
            <meshStandardMaterial color="#fbf5ea" roughness={0.7} />
          </mesh>
        );
      })}
      {/* Glossy cherries with stems */}
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.14, 0.445, Math.sin(a) * 0.14]}>
            <mesh position={[0, -0.012, 0]} scale={[1, 0.45, 1]}>
              <sphereGeometry args={[0.048, 20, 14]} />
              <meshStandardMaterial color="#fbf5ea" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.018, 0]} castShadow>
              <sphereGeometry args={[0.033, 20, 18]} />
              <meshPhysicalMaterial color="#8f1626" roughness={0.08} clearcoat={1} />
            </mesh>
            <mesh position={[0.012, 0.063, 0]} rotation={[0, 0, -0.45]}>
              <cylinderGeometry args={[0.0028, 0.0028, 0.055, 8]} />
              <meshStandardMaterial color="#4f6b2c" roughness={0.8} />
            </mesh>
          </group>
        );
      })}

      {/* Blown-glass cloche */}
      <group ref={domeRef}>
        <mesh geometry={dome} position={[0, 0.19, 0]} renderOrder={2}>
          <meshPhysicalMaterial color="#ffffff" roughness={0.02} metalness={0} transparent opacity={0.16} envMapIntensity={5} clearcoat={1} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.195, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.298, 0.007, 10, 64]} />
          <meshPhysicalMaterial color="#ffffff" roughness={0.04} transparent opacity={0.55} envMapIntensity={4} />
        </mesh>
        <mesh position={[0, 0.775, 0]}>
          <sphereGeometry args={[0.036, 24, 18]} />
          <meshPhysicalMaterial color="#ffffff" roughness={0.02} transparent opacity={0.5} envMapIntensity={5} />
        </mesh>
      </group>
    </Hotspot>
  );
}

/** Ceramic plate with two jam biscuits + interactive mini pink retro handheld on front-right. */
function BiscuitsAndHandheld({
  handheldLit,
  handheldUndiscovered,
  onOpenHandheld,
}: {
  handheldLit: boolean;
  handheldUndiscovered: boolean;
  onOpenHandheld: () => void;
}) {
  return (
    <group position={[1.45, 0.94, 0.58]}>
      {/* Plate */}
      <mesh receiveShadow>
        <cylinderGeometry args={[0.26, 0.2, 0.025, 32]} />
        <meshStandardMaterial color="#f0e8da" roughness={0.42} />
      </mesh>
      {/* Two jam biscuits */}
      <group position={[-0.07, 0.024, 0.02]} rotation={[0, 0.25, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.13, 0.024, 0.13]} />
          <meshStandardMaterial color="#c89b6e" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.013, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.03, 14]} />
          <meshStandardMaterial color="#a4343f" roughness={0.35} />
        </mesh>
      </group>
      <group position={[0.08, 0.024, -0.03]} rotation={[0, -0.18, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.13, 0.024, 0.13]} />
          <meshStandardMaterial color="#c89b6e" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.013, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.03, 14]} />
          <meshStandardMaterial color="#a4343f" roughness={0.35} />
        </mesh>
      </group>
      {/* Mini pink handheld */}
      <Hotspot
        label="Nyalakan konsol kecil"
        onActivate={onOpenHandheld}
        position={[0.52, 0.02, 0.06]}
        rotation={[0, -0.25, 0]}
        labelOffset={[0, 0.24, 0]}
        undiscovered={handheldUndiscovered}
        beaconOffset={[0, 0.14, 0]}
      >
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.035, 0.28]} />
          <meshStandardMaterial color="#d4b3ba" roughness={0.52} />
        </mesh>
        <mesh position={[0, 0.019, -0.04]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.14, 0.11]} />
          <meshStandardMaterial
            color={handheldLit ? '#9bc2a8' : '#404843'}
            emissive={handheldLit ? '#89c49d' : '#587063'}
            emissiveIntensity={handheldLit ? 1.15 : 0.25}
            roughness={0.35}
          />
        </mesh>
        <mesh position={[-0.048, 0.019, 0.065]}>
          <boxGeometry args={[0.045, 0.008, 0.016]} />
          <meshStandardMaterial color="#4a4044" roughness={0.6} />
        </mesh>
        <mesh position={[-0.048, 0.019, 0.065]}>
          <boxGeometry args={[0.016, 0.008, 0.045]} />
          <meshStandardMaterial color="#4a4044" roughness={0.6} />
        </mesh>
        <mesh position={[0.04, 0.019, 0.075]}>
          <cylinderGeometry args={[0.012, 0.012, 0.008, 12]} />
          <meshStandardMaterial color="#a64f5a" roughness={0.5} />
        </mesh>
        <mesh position={[0.066, 0.019, 0.055]}>
          <cylinderGeometry args={[0.012, 0.012, 0.008, 12]} />
          <meshStandardMaterial color="#a64f5a" roughness={0.5} />
        </mesh>
      </Hotspot>
    </group>
  );
}

function PolaroidWallCard({
  tex,
  x,
  y,
  rot,
  onClick,
}: {
  tex: THREE.Texture;
  x: number;
  y: number;
  rot: number;
  onClick: () => void;
}) {
  const aspect = textureAspect(tex);
  const isLandscape = aspect >= 1.1;
  const photoW = isLandscape ? 0.34 : Math.min(0.25, 0.27 * aspect);
  const photoH = isLandscape ? Math.max(0.185, photoW / aspect) : photoW / aspect;
  const cardW = photoW + 0.055;
  const cardH = photoH + 0.11;

  return (
    <Hotspot
      label="Lihat foto"
      onActivate={onClick}
      position={[x, y, 0.025]}
      rotation={[0, 0, rot]}
      labelOffset={[0, cardH / 2 + 0.12, 0.04]}
    >
      <mesh castShadow>
        <boxGeometry args={[cardW, cardH, 0.012]} />
        <meshStandardMaterial color="#f2ebe0" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.022, 0.008]}>
        <planeGeometry args={[photoW, photoH]} />
        <meshStandardMaterial map={tex} roughness={0.78} />
      </mesh>
      {/* Washi tape */}
      <mesh position={[0, cardH / 2 - 0.004, 0.01]} rotation={[0, 0, rot > 0 ? -0.1 : 0.1]}>
        <planeGeometry args={[0.085, 0.032]} />
        <meshStandardMaterial color="#d9a5a2" roughness={0.8} />
      </mesh>
    </Hotspot>
  );
}

/** Polaroids taped neatly below the string lights on the left and right tiled walls. */
function WallPolaroids({
  photos,
  onOpenPhoto,
}: {
  photos: MemoryPhoto[];
  onOpenPhoto: (photoIndex: number) => void;
}) {
  const { artTexture, artTextureAlt } = useRoomTextures();
  const memoryTextures = useMemoryTextures(photos);

  const leftSlots = [
    { index: 0, x: -2.2, y: 2.02, rot: 0.06 },
    { index: 1, x: -1.64, y: 2.13, rot: -0.05 },
    { index: 2, x: -1.08, y: 2.04, rot: 0.045 },
    { index: 5, x: -0.54, y: 2.12, rot: -0.055 },
  ];

  const rightSlots = [
    { index: 3, x: 0.66, y: 2.1, rot: 0.05 },
    { index: 4, x: 1.38, y: 2.04, rot: -0.06 },
    { index: 6, x: 2.08, y: 2.13, rot: 0.04 },
  ];

  return (
    <group position={[0, 0, -2.1]}>
      {/* Left Wall Polaroids (strictly clear of corner seam & upper lights) */}
      <group rotation={[0, Math.PI / 4, 0]}>
        {leftSlots.map((p, idx) => {
          const tex = memoryTextures[p.index % memoryTextures.length] || (idx % 2 ? artTextureAlt : artTexture);
          const targetIdx = Math.min(p.index, Math.max(0, photos.length - 1));
          return (
            <PolaroidWallCard
              key={`l-${p.index}`}
              tex={tex}
              x={p.x}
              y={p.y}
              rot={p.rot}
              onClick={() => onOpenPhoto(targetIdx)}
            />
          );
        })}
      </group>

      {/* Right Wall Polaroids (strictly clear of corner seam & upper lights) */}
      <group rotation={[0, -Math.PI / 4, 0]}>
        {rightSlots.map((p, idx) => {
          const tex = memoryTextures[p.index % memoryTextures.length] || (idx % 2 ? artTextureAlt : artTexture);
          const targetIdx = Math.min(p.index, Math.max(0, photos.length - 1));
          return (
            <PolaroidWallCard
              key={`r-${p.index}`}
              tex={tex}
              x={p.x}
              y={p.y}
              rot={p.rot}
              onClick={() => onOpenPhoto(targetIdx)}
            />
          );
        })}
      </group>
    </group>
  );
}

/** Scattered pink rose petals across the cream corner countertop. */
function ScatteredPetals() {
  const petals = useMemo(
    () => [
      // Around the CD jewel case (front center)
      [-0.62, 0.936, 0.72, 0.4,  0.038],
      [-0.28, 0.936, 0.84, 1.1,  0.032],
      [ 0.08, 0.936, 0.76, 2.2,  0.042],
      [ 0.44, 0.936, 0.68, 0.8,  0.034],
      [-0.18, 0.936, 0.52, 1.7,  0.036],
      [ 0.22, 0.936, 0.42, 2.9,  0.028],
      // Near notebook area (left front)
      [-1.75, 0.936, 0.15, 0.4,  0.034],
      [-1.05, 0.936, 0.08, 1.1,  0.028],
      [-0.85, 0.936, 0.38, 2.2,  0.038],
      // Near teacup / candle (right center)
      [ 0.95, 0.936, 0.18, 0.3,  0.03 ],
      [ 1.15, 0.936, 0.42, 1.4,  0.036],
      [ 1.35, 0.936, 0.08, 2.5,  0.032],
      // Cake side (far right)
      [ 1.82, 0.936, 0.48, 1.4,  0.038],
      [ 2.12, 0.936, 0.22, 2.5,  0.030],
      // Deep counter near walls
      [-1.95, 0.936, -0.35, 0.9, 0.034],
      [ 0.55, 0.936, -0.55, 1.6, 0.028],
      [-0.35, 0.936, -0.42, 0.7, 0.036],
      [ 1.05, 0.936, -0.68, 2.1, 0.030],
    ],
    []
  );

  const petalColors = ['#d77a86', '#c65c6b', '#e8909b', '#bb4d5e', '#dc8a92'];

  return (
    <group>
      {petals.map(([x, y, z, rot, r], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[-Math.PI / 2, 0, rot]}>
          {/* Ellipse-like petal shape using scaled sphere */}
          <circleGeometry args={[r + (i % 3) * 0.004, 7]} />
          <meshStandardMaterial
            color={petalColors[i % petalColors.length]}
            roughness={0.72}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}

function useCassetteLabels(cassettes: MemoryCassette[]) {
  const [labels, setLabels] = useState<Record<string, THREE.CanvasTexture>>({});

  useEffect(() => {
    let active = true;
    const created: THREE.CanvasTexture[] = [];
    const nextMap: Record<string, THREE.CanvasTexture> = {};

    const drawBaseLabel = (ctx: CanvasRenderingContext2D, cassette: MemoryCassette, img?: HTMLImageElement) => {
      ctx.fillStyle = '#efe5d2';
      ctx.fillRect(0, 0, 256, 320);
      if (img) {
        const areaW = 228;
        const areaH = 228;
        const scale = Math.max(areaW / img.width, areaH / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(14, 14, areaW, areaH);
        ctx.clip();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 14 + (areaW - w) / 2, 14 + (areaH - h) / 2, w, h);
        ctx.restore();
      } else {
        ctx.fillStyle = '#244c33';
        ctx.fillRect(14, 14, 228, 228);
        ctx.fillStyle = '#f5efe2';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(cassette.label.slice(0, 14), 128, 128);
      }
      ctx.fillStyle = '#362b22';
      ctx.font = 'italic 22px Georgia';
      ctx.textAlign = 'center';
      ctx.fillText(cassette.title.slice(0, 18), 128, 282);
    };

    cassettes.slice(0, 3).forEach((cassette) => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 320;
      const ctx = canvas.getContext('2d')!;
      drawBaseLabel(ctx, cassette);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      created.push(tex);
      nextMap[cassette.id] = tex;

      const imgSrc = (cassette.cover || (cassette.type === 'image' ? cassette.src : '')).trim();
      if (imgSrc) {
        const img = new Image();
        img.onload = () => {
          if (!active) return;
          drawBaseLabel(ctx, cassette, img);
          tex.needsUpdate = true;
        };
        img.src = imgSrc;
      }
    });

    setLabels(nextMap);
    return () => {
      active = false;
      created.forEach((t) => t.dispose());
    };
  }, [cassettes]);

  return labels;
}

/** Subtle interactive cassette discs placed near the player when configured. */
function MemoryDiscs({
  cassettes,
  activeCassette,
  undiscovered,
  onDropCassette,
  cassetteSlotRef,
  playerScreenRef,
  onDraggingChange,
  onHoverSlotChange,
  propDraggingRef,
}: {
  cassettes: MemoryCassette[];
  activeCassette: MemoryCassette | null;
  undiscovered: boolean;
  onDropCassette: (cassette: MemoryCassette) => void;
  cassetteSlotRef: RefObject<THREE.Mesh>;
  playerScreenRef: RefObject<THREE.Mesh>;
  onDraggingChange: (dragging: boolean) => void;
  onHoverSlotChange: (hovering: boolean) => void;
  propDraggingRef: MutableRefObject<boolean>;
}) {
  const { camera, gl } = useThree();
  const labelTextures = useCassetteLabels(cassettes);
  const cassetteTrayRef = useRef<THREE.Group>(null);
  const cassetteRefs = useRef<Record<string, THREE.Group | null>>({});
  const targetPositions = useRef<Record<string, THREE.Vector3>>({});
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const tempVec = useMemo(() => new THREE.Vector3(), []);
  const tempNdc = useMemo(() => new THREE.Vector2(), []);

  const dragRef = useRef<{
    id: string;
    pointerId: number;
    plane: THREE.Plane;
    startClientX: number;
    startClientY: number;
    moved: boolean;
  } | null>(null);

  const clientToNdc = (clientX: number, clientY: number, out: THREE.Vector2) => {
    const rect = gl.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return out.set(0, 0);
    out.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    return out;
  };

  const isOverPlayerMesh = (
    mesh: THREE.Mesh | null,
    corners: [number, number, number][],
    pointer: THREE.Vector2,
    padding: number
  ) => {
    if (!mesh) return false;
    mesh.updateWorldMatrix(true, false);
    const projectedCorners = corners.map(([x, y, z]) =>
      mesh.localToWorld(new THREE.Vector3(x, y, z)).project(camera)
    );
    const xs = projectedCorners.map((point) => point.x);
    const ys = projectedCorners.map((point) => point.y);
    return (
      pointer.x >= Math.min(...xs) - padding &&
      pointer.x <= Math.max(...xs) + padding &&
      pointer.y >= Math.min(...ys) - padding &&
      pointer.y <= Math.max(...ys) + padding
    );
  };

  const isOverTarget = (pointer: THREE.Vector2, cassetteObj: THREE.Group | null) => {
    const overSlot = isOverPlayerMesh(
      cassetteSlotRef.current,
      [[-0.36, -0.14, 0], [-0.36, 0.14, 0], [0.36, -0.14, 0], [0.36, 0.14, 0]],
      pointer,
      0.09
    );
    const overScreen = isOverPlayerMesh(
      playerScreenRef.current,
      [[-0.52, -0.32, 0], [-0.52, 0.32, 0], [0.52, -0.32, 0], [0.52, 0.32, 0]],
      pointer,
      0.09
    );
    if (overSlot || overScreen) return true;
    if (cassetteObj && cassetteSlotRef.current) {
      const cPos = new THREE.Vector3();
      const sPos = new THREE.Vector3();
      cassetteObj.getWorldPosition(cPos);
      cassetteSlotRef.current.getWorldPosition(sPos);
      if (cPos.distanceTo(sPos) < 1.0) return true;
    }
    return false;
  };

  // Attach window-level move/up/cancel listeners while dragging a cassette so fast mouse/touch moves never drop
  useEffect(() => {
    const element = gl.domElement;

    const handlePointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId || !cassetteTrayRef.current) return;

      const ndc = clientToNdc(event.clientX, event.clientY, tempNdc);
      raycaster.setFromCamera(ndc, camera);
      const worldPoint = raycaster.ray.intersectPlane(drag.plane, tempVec);
      if (worldPoint) {
        worldPoint.x = THREE.MathUtils.clamp(worldPoint.x, -2.2, 2.2);
        worldPoint.z = THREE.MathUtils.clamp(worldPoint.z, -1.5, 1.3);
        cassetteTrayRef.current.updateWorldMatrix(true, false);
        const localPoint = cassetteTrayRef.current.worldToLocal(worldPoint.clone());
        targetPositions.current[drag.id] = localPoint;
      }

      if (!drag.moved) {
        const dist = Math.hypot(event.clientX - drag.startClientX, event.clientY - drag.startClientY);
        if (dist > 7) drag.moved = true;
      }

      const object = cassetteRefs.current[drag.id] ?? null;
      onHoverSlotChange(drag.moved && isOverTarget(ndc, object));
      document.body.style.cursor = 'grabbing';
    };

    const finishDrag = (event: PointerEvent, allowInsert: boolean) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      const cassette = cassettes.find((item) => item.id === drag.id);
      const object = cassetteRefs.current[drag.id] ?? null;
      const ndc = clientToNdc(event.clientX, event.clientY, tempNdc);
      const shouldInsert = Boolean(cassette && allowInsert && (!drag.moved || isOverTarget(ndc, object)));

      const index = cassettes.findIndex((item) => item.id === drag.id);
      if (index >= 0) {
        targetPositions.current[drag.id] = new THREE.Vector3(index * 0.48, 0.04, 0);
      }

      dragRef.current = null;
      propDraggingRef.current = false;
      setDraggingId(null);
      onDraggingChange(false);
      onHoverSlotChange(false);
      document.body.style.cursor = 'auto';

      try {
        if (element.hasPointerCapture(event.pointerId)) {
          element.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Pointer was already released.
      }

      if (shouldInsert && cassette) onDropCassette(cassette);
    };

    const onUp = (event: PointerEvent) => finishDrag(event, true);
    const onCancel = (event: PointerEvent) => finishDrag(event, false);

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  });

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    cassettes.slice(0, 3).forEach((cassette, index) => {
      const obj = cassetteRefs.current[cassette.id];
      if (!obj) return;
      const isDragged = draggingId === cassette.id;
      const isHovered = hoveredId === cassette.id && !draggingId;
      const restY = isHovered ? 0.065 : 0.04;
      const goal = targetPositions.current[cassette.id] ?? new THREE.Vector3(index * 0.48, restY, 0);
      if (!isDragged) {
        goal.set(index * 0.48, restY, 0);
      }
      obj.position.lerp(goal, Math.min(1, dt * (isDragged ? 24 : 12)));
      obj.rotation.x = THREE.MathUtils.damp(obj.rotation.x, isDragged ? -0.18 : 0, 12, dt);
      const targetScale = isDragged ? 1.07 : isHovered ? 1.03 : 1;
      const s = THREE.MathUtils.damp(obj.scale.x, targetScale, 12, dt);
      obj.scale.setScalar(s);
    });
  });

  return (
    <group ref={cassetteTrayRef} position={[-1.06, 0.945, 0.14]}>
      {cassettes.slice(0, 3).map((cassette, index) => {
        const isActive = activeCassette?.id === cassette.id;
        const isHovered = hoveredId === cassette.id && !draggingId;
        return (
          <group
            key={cassette.id}
            ref={(node) => {
              cassetteRefs.current[cassette.id] = node;
            }}
            position={[index * 0.48, 0.04, 0]}
            onPointerDown={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              propDraggingRef.current = true;
              const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.16);
              dragRef.current = {
                id: cassette.id,
                pointerId: e.pointerId,
                plane,
                startClientX: e.nativeEvent.clientX,
                startClientY: e.nativeEvent.clientY,
                moved: false,
              };
              if (cassetteTrayRef.current) {
                cassetteTrayRef.current.updateWorldMatrix(true, false);
                const ndc = clientToNdc(e.nativeEvent.clientX, e.nativeEvent.clientY, tempNdc);
                raycaster.setFromCamera(ndc, camera);
                const wp = raycaster.ray.intersectPlane(plane, tempVec);
                if (wp) {
                  targetPositions.current[cassette.id] = cassetteTrayRef.current.worldToLocal(wp.clone());
                }
              }
              try {
                gl.domElement.setPointerCapture(e.pointerId);
              } catch {
                // Best-effort pointer capture.
              }
              setDraggingId(cassette.id);
              onDraggingChange(true);
              document.body.style.cursor = 'grabbing';
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              if (!dragRef.current) {
                setHoveredId(cassette.id);
                document.body.style.cursor = 'grab';
              }
            }}
            onPointerOut={() => {
              setHoveredId((current) => (current === cassette.id ? null : current));
              if (!dragRef.current) document.body.style.cursor = 'auto';
            }}
          >
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.42, 0.07, 0.28]} />
              <meshStandardMaterial
                color={isActive ? '#244c33' : index === 0 ? '#603b34' : '#35443d'}
                roughness={0.4}
                metalness={0.14}
              />
            </mesh>
            <mesh position={[0, 0.037, 0]}>
              <boxGeometry args={[0.35, 0.012, 0.21]} />
              <meshStandardMaterial color="#292b28" roughness={0.62} />
            </mesh>
            {[-0.115, 0.115].map((x, reelIndex) => (
              <group key={reelIndex} position={[x, 0.045, -0.062]} rotation={[-Math.PI / 2, 0, 0]}>
                <mesh>
                  <ringGeometry args={[0.032, 0.05, 20]} />
                  <meshStandardMaterial color="#b2a48c" metalness={0.38} roughness={0.32} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, 0, 0.002]}>
                  <circleGeometry args={[0.017, 14]} />
                  <meshStandardMaterial color="#e1d3b9" side={THREE.DoubleSide} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, 0.046, 0.032]}>
              <boxGeometry args={[0.145, 0.012, 0.18]} />
              <meshStandardMaterial map={labelTextures[cassette.id]} roughness={0.72} />
            </mesh>
            {undiscovered && index === 0 && !draggingId && (
              <mesh position={[0, 0.12, 0]}>
                <sphereGeometry args={[0.022, 10, 10]} />
                <meshBasicMaterial color="#ffe49e" transparent opacity={0.78} />
              </mesh>
            )}
            {isHovered && (
              <Html position={[0, 0.16, 0]} center zIndexRange={[24, 0]} style={{ pointerEvents: 'none' }}>
                <div className="hotspot-label">{cassette.title} · Seret atau klik</div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

/** Subtle warm atmospheric dust motes drifting across the flat. */
function AmbientRoomMotes({ lampOn }: { lampOn: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const motes = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        x: ((i * 67) % 100 - 50) * 0.065,
        y: 0.95 + ((i * 43) % 100) * 0.024,
        z: -0.9 + ((i * 59) % 100) * 0.075,
        speed: 0.25 + (i % 5) * 0.08,
        phase: i * 0.9,
        size: 0.009 + (i % 3) * 0.004,
      })),
    []
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.elapsedTime;
    groupRef.current.children.forEach((child, idx) => {
      const m = motes[idx];
      child.position.y = m.y + Math.sin(t * m.speed + m.phase) * 0.12;
      child.position.x = m.x + Math.cos(t * m.speed * 0.7 + m.phase) * 0.09;
    });
  });

  return (
    <group ref={groupRef}>
      {motes.map((m, i) => (
        <mesh key={i} position={[m.x, m.y, m.z]}>
          <sphereGeometry args={[m.size, 6, 6]} />
          <meshBasicMaterial color="#ffe4b5" transparent opacity={lampOn ? 0.28 : 0.12} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Each vignette of the flat gets its own light balance, so walking from the desk to
 * the bed actually feels like the room changes around you.
 */
const ZONE_LIGHTING: Record<RoomZoneId, { ambient: number; hemi: number; key: number; fill: number; fog: string }> = {
  meja: { ambient: 0.44, hemi: 0.62, key: 0.72, fill: 0.3, fog: '#1a1410' },
  jendela: { ambient: 0.52, hemi: 0.72, key: 0.82, fill: 0.34, fog: '#241a16' },
  rak: { ambient: 0.46, hemi: 0.52, key: 0.5, fill: 0.24, fog: '#1e1713' },
  kasur: { ambient: 0.36, hemi: 0.46, key: 0.44, fill: 0.2, fog: '#1e1512' },
  pintu: { ambient: 0.4, hemi: 0.52, key: 0.5, fill: 0.24, fog: '#1c1613' },
};

function RoomLighting({ zone, lampOn }: { zone: RoomZoneId; lampOn: boolean }) {
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);
  const { scene } = useThree();
  const targetColor = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    const config = ZONE_LIGHTING[zone];
    const dim = lampOn ? 1 : 0.58;
    const step = Math.min(1, delta * 2.2);
    if (ambientRef.current) ambientRef.current.intensity = THREE.MathUtils.lerp(ambientRef.current.intensity, config.ambient * dim, step);
    if (hemiRef.current) hemiRef.current.intensity = THREE.MathUtils.lerp(hemiRef.current.intensity, config.hemi * dim, step);
    if (keyRef.current) keyRef.current.intensity = THREE.MathUtils.lerp(keyRef.current.intensity, config.key * (lampOn ? 1 : 0.45), step);
    if (fillRef.current) fillRef.current.intensity = THREE.MathUtils.lerp(fillRef.current.intensity, config.fill * dim, step);
    if (scene.fog instanceof THREE.Fog) {
      targetColor.set(config.fog);
      scene.fog.color.lerp(targetColor, step);
    }
  });

  return (
    <>
      <ambientLight ref={ambientRef} intensity={0.44} color="#ffe0c0" />
      <hemisphereLight ref={hemiRef} args={['#ffd4a0', '#2a1a10', 0.62]} />
      <directionalLight
        ref={keyRef}
        position={[-3, 6, 5]}
        intensity={0.72}
        color="#ffe4c0"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-8.5}
        shadow-camera-right={8.5}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-far={26}
        shadow-bias={-0.0012}
      />
      <directionalLight ref={fillRef} position={[3.5, 5, 2]} intensity={0.3} color="#ffd8b0" />
    </>
  );
}

function SceneContents(
  props: SceneProps & { propDraggingRef: MutableRefObject<boolean>; doorOpen: boolean; onToggleDoor: () => void }
) {
  const cassetteSlotRef = useRef<THREE.Mesh>(null);
  const playerScreenRef = useRef<THREE.Mesh>(null);
  const [isDraggingCassette, setIsDraggingCassette] = useState(false);
  const [isHoveringSlot, setIsHoveringSlot] = useState(false);
  const memoryTextures = useMemoryTextures(props.photos);
  const discoveredSet = useMemo(() => new Set<MomentId>(props.discovered), [props.discovered]);


  return (
    <>
      <color attach="background" args={['#1a1410']} />
      <fog attach="fog" args={['#1a1410', 10, 24]} />
      <RoomLighting zone={props.zone} lampOn={props.lampOn} />
      <StudioEnvironment />

      <CornerRoomShell />
      <CornerStringLights on={props.lampOn} />
      <WallPolaroids photos={props.photos} onOpenPhoto={props.onOpenPhoto} />

      <PortablePlayer
        onClick={props.onOpenGallery}
        onStop={props.onStopCassette}
        activeCassette={props.activeCassette}
        playbackState={props.tvPlaybackState}
        cassetteSlotRef={cassetteSlotRef}
        playerScreenRef={playerScreenRef}
        isDraggingCassette={isDraggingCassette}
        isHoveringSlot={isHoveringSlot}
        coverTexture={memoryTextures[2] || memoryTextures[0]}
      />

      <PastelMemoryBoxes undiscovered={!discoveredSet.has('desk-book')} onClick={props.onOpenBook} />
      <CornerPlant />
      <PopcornCup />
      <CompositionNotebook undiscovered={!discoveredSet.has('desk-letter')} onClick={props.onOpenLetter} />
      <StickyNoteProp undiscovered={!discoveredSet.has('desk-note')} onClick={props.onOpenNote} />
      <PinkVase />
      <CoralFrame
        photos={props.photos}
        undiscovered={!discoveredSet.has('desk-gallery')}
        onOpenPhoto={props.onOpenPhoto}
      />
      <GlowingCandle
        on={props.lampOn}
        undiscovered={!discoveredSet.has('desk-lamp')}
        onClick={props.onToggleLamp}
      />
      <TeaSet
        steaming={props.roomState.teaSteaming}
        undiscovered={!discoveredSet.has('desk-tea')}
        onClick={props.onOpenTea}
      />
      <ClocheCake undiscovered={!discoveredSet.has('desk-cake')} onClick={props.onOpenSurprise} />
      <BiscuitsAndHandheld
        handheldLit={props.roomState.handheldLit}
        handheldUndiscovered={!discoveredSet.has('desk-handheld')}
        onOpenHandheld={props.onOpenHandheld}
      />
      <ScatteredPetals />
      <MemoryDiscs
        cassettes={props.cassettes}
        activeCassette={props.activeCassette}
        undiscovered={!discoveredSet.has('desk-cassette')}
        onDropCassette={props.onDropCassette}
        cassetteSlotRef={cassetteSlotRef}
        playerScreenRef={playerScreenRef}
        onDraggingChange={setIsDraggingCassette}
        onHoverSlotChange={setIsHoveringSlot}
        propDraggingRef={props.propDraggingRef}
      />

      {/* The rest of the flat, one vignette per wall */}
      <RoomShell />
      <WindowZone
        state={props.roomState}
        discovered={discoveredSet}
        onToggleCurtain={props.onToggleCurtain}
        onToggleSky={props.onToggleSky}
        onWaterPlant={props.onWaterPlant}
        onRestWindowSeat={props.onRestWindowSeat}
      />
      <ShelfZone
        state={props.roomState}
        discovered={discoveredSet}
        onOpenDrawer={props.onOpenDrawer}
        onReadLetter={props.onReadDrawerLetter}
        onWindMusicBox={props.onWindMusicBox}
        onToggleRadio={props.onToggleRadio}
        onSpinGlobe={props.onSpinGlobe}
      />
      <BedZone
        state={props.roomState}
        discovered={discoveredSet}
        onToggleBedLamp={props.onToggleBedLamp}
        onOpenGift={props.onOpenGift}
        onTouchBunny={props.onTouchBunny}
      />
      <DoorZone
        state={{ ...props.roomState, doorOpen: props.doorOpen }}
        discovered={discoveredSet}
        onOpenDoor={props.walking ? props.onToggleDoor : props.onOpenDoor}
        walking={props.walking}
        onTakeKeys={props.onTakeKeys}
        onLookMirror={props.onLookMirror}
      />
      {/* Reach points for props that are clicked or dragged directly */}
      <Interactable
        position={[-0.6, 1.0, 0.14]}
        label="Putar kaset berikutnya"
        onActivate={() => {
          const list = props.cassettes.slice(0, 3);
          const current = list.findIndex((item) => item.id === props.activeCassette?.id);
          if (list.length) props.onDropCassette(list[(current + 1) % list.length]);
        }}
      />
      <Interactable position={[-1.4, 2.05, -0.6]} label="Lihat foto di dinding" onActivate={() => props.onOpenPhoto(0)} />
      <AmbientRoomMotes lampOn={props.lampOn} />
      {/* Warm counter bounce glow */}
      <mesh position={[0, 0.934, -0.15]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.6, 36]} />
        <meshBasicMaterial color="#ffd99a" transparent opacity={props.lampOn ? 0.08 : 0.03} />
      </mesh>
    </>
  );
}

export default function BedroomScene(props: SceneProps) {
  // In walk mode the door really swings open so the character can step outside.
  const [walkDoor, setWalkDoor] = useState(false);
  const doorOpen = props.walking ? walkDoor : Boolean(props.roomState.doorOpen);
  const propDraggingRef = useRef(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 700
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 700);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <Canvas
      shadows="soft"
      dpr={[1, 1.85]}
      camera={{
        position: [0, 3.02, 4.95],
        fov: isMobile ? 60 : 46,
        near: 0.1,
        far: 60,
      }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      onCreated={({ camera }) => camera.lookAt(0, 1.05, -0.9)}
    >
      {props.walking && doorOpen && <Terrace onStargaze={props.onOpenDoor} />}
      {props.walking ? (
        <Walker
          zone={props.zone}
          resetToken={props.viewResetToken}
          paused={props.paused}
          fov={isMobile ? 68 : 55}
          propDraggingRef={propDraggingRef}
          onZoneChange={props.onWalkZone}
          doorOpen={doorOpen}
        />
      ) : (
        <RoomCameraRig
          zone={props.zone}
          resetToken={props.viewResetToken}
          fovScale={isMobile ? 1.32 : 1}
          propDraggingRef={propDraggingRef}
        />
      )}
      <SceneContents
        {...props}
        propDraggingRef={propDraggingRef}
        doorOpen={doorOpen}
        onToggleDoor={() => setWalkDoor((open) => !open)}
      />
    </Canvas>
  );
}
