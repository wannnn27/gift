import { useMemo } from 'react';
import * as THREE from 'three';

/**
 * Canvas textures shared by the explorable parts of the flat: wallpaper, rug,
 * quilt, window skies, folded paper, curtains, mirror and the light behind the door.
 * Everything is generated at runtime so the project stays asset-free.
 */

export type DecorTextures = {
  wallpaperTexture: THREE.CanvasTexture;
  rugTexture: THREE.CanvasTexture;
  quiltTexture: THREE.CanvasTexture;
  skyDuskTexture: THREE.CanvasTexture;
  skyNightTexture: THREE.CanvasTexture;
  skyDawnTexture: THREE.CanvasTexture;
  letterPaperTexture: THREE.CanvasTexture;
  mirrorTexture: THREE.CanvasTexture;
  doorGlowTexture: THREE.CanvasTexture;
  curtainTexture: THREE.CanvasTexture;
  paperTexture: THREE.CanvasTexture;
  woodFloorTexture: THREE.CanvasTexture;
  walnutTexture: THREE.CanvasTexture;
  counterTexture: THREE.CanvasTexture;
  clockFaceTexture: THREE.CanvasTexture;
};

let cache: DecorTextures | null = null;

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d')! };
}

function toTexture(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function grain(ctx: CanvasRenderingContext2D, width: number, height: number, amount = 900, alpha = 0.05) {
  for (let i = 0; i < amount; i++) {
    ctx.fillStyle = `rgba(255,248,232,${Math.random() * alpha})`;
    ctx.fillRect(Math.random() * width, Math.random() * height, 1.4, 1.4);
  }
}

function createWallpaper(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#ddd0bc');
  grad.addColorStop(1, '#d2c2ab');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Narrow woven stripes
  for (let x = 0; x < 512; x += 64) {
    ctx.fillStyle = 'rgba(255, 250, 240, 0.18)';
    ctx.fillRect(x, 0, 20, 512);
    ctx.fillStyle = 'rgba(120, 96, 72, 0.10)';
    ctx.fillRect(x + 20, 0, 2, 512);
    ctx.fillStyle = 'rgba(120, 96, 72, 0.05)';
    ctx.fillRect(x + 44, 0, 1, 512);
  }

  // Delicate sage sprigs on a staggered grid
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const cx = col * 128 + (row % 2) * 64 + 30;
      const cy = row * 128 + 34;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = 'rgba(76, 110, 74, 0.30)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(3, 20, 6, 38);
      ctx.stroke();
      ctx.fillStyle = 'rgba(76, 110, 74, 0.26)';
      for (let leaf = 0; leaf < 4; leaf++) {
        const ly = 8 + leaf * 8;
        const side = leaf % 2 === 0 ? 1 : -1;
        ctx.beginPath();
        ctx.ellipse(side * 5, ly, 5.2, 2.4, side * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  grain(ctx, 512, 512, 1400, 0.06);
  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createRug(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#ebdfca';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#c8a5a0';
  ctx.lineWidth = 22;
  ctx.strokeRect(24, 24, 464, 464);
  ctx.strokeStyle = '#a9b6a2';
  ctx.lineWidth = 6;
  ctx.strokeRect(44, 44, 424, 424);
  ctx.strokeStyle = 'rgba(90, 70, 50, 0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, 400, 400);

  // Woven horizontal threads
  for (let y = 60; y < 452; y += 5) {
    ctx.fillStyle = `rgba(120, 96, 72, ${0.03 + (y % 15 === 0 ? 0.035 : 0)})`;
    ctx.fillRect(58, y, 396, 1.6);
  }

  // Diamond motifs
  const palette = ['#c58f88', '#93a48c', '#cbb184'];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const cx = 90 + col * 84;
      const cy = 90 + row * 84;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = palette[(row + col) % palette.length];
      ctx.lineWidth = 3;
      ctx.strokeRect(-16, -16, 32, 32);
      ctx.fillStyle = 'rgba(120, 96, 72, 0.18)';
      ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();
    }
  }

  grain(ctx, 512, 512, 900, 0.07);
  return toTexture(canvas);
}

function createQuilt(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  const patches = ['#efe4cf', '#d3dcc7', '#ecd0c9', '#e8d7ad', '#e2d3c0', '#cfd9cd', '#e6c7c1', '#dfd0b6'];
  const cell = 128;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * cell;
      const y = row * cell;
      ctx.fillStyle = patches[(row * 3 + col) % patches.length];
      ctx.fillRect(x, y, cell, cell);

      // Soft patch shading
      const grad = ctx.createLinearGradient(x, y, x + cell, y + cell);
      grad.addColorStop(0, 'rgba(255, 252, 244, 0.30)');
      grad.addColorStop(1, 'rgba(90, 70, 50, 0.10)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, cell, cell);

      // Little floral print in a few patches
      if ((row + col) % 2 === 0) {
        ctx.fillStyle = 'rgba(120, 96, 72, 0.14)';
        for (let i = 0; i < 7; i++) {
          const fx = x + 18 + ((i * 37) % (cell - 36));
          const fy = y + 18 + ((i * 53) % (cell - 36));
          ctx.beginPath();
          ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Stitching
      ctx.strokeStyle = 'rgba(80, 62, 46, 0.28)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.strokeRect(x + 5, y + 5, cell - 10, cell - 10);
      ctx.setLineDash([]);
    }
  }

  // Quilted diagonal tufts
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.30)';
  ctx.lineWidth = 1.6;
  for (let i = -512; i < 1024; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();
  }

  grain(ctx, 512, 512, 800, 0.05);
  return toTexture(canvas);
}

function createSkyDusk(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 640);
  const grad = ctx.createLinearGradient(0, 0, 0, 640);
  grad.addColorStop(0, '#2b3555');
  grad.addColorStop(0.32, '#5c5f88');
  grad.addColorStop(0.55, '#a57f92');
  grad.addColorStop(0.74, '#dc9c88');
  grad.addColorStop(0.9, '#f3c091');
  grad.addColorStop(1, '#f7d8a8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 640);

  // Low sun glow
  const sun = ctx.createRadialGradient(700, 430, 12, 700, 430, 190);
  sun.addColorStop(0, 'rgba(255, 240, 200, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 206, 148, 0.55)');
  sun.addColorStop(1, 'rgba(255, 180, 130, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 1024, 640);

  // Soft clouds
  ctx.fillStyle = 'rgba(255, 224, 206, 0.20)';
  const clouds = [
    [180, 200, 190, 26],
    [420, 150, 230, 20],
    [760, 250, 210, 24],
    [900, 170, 150, 18],
    [280, 300, 260, 22],
  ];
  clouds.forEach(([cx, cy, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, -0.04, 0, Math.PI * 2);
    ctx.fill();
  });

  // Distant hills
  ctx.fillStyle = '#5b4d5a';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.bezierCurveTo(180, 470, 300, 505, 470, 486);
  ctx.bezierCurveTo(650, 466, 780, 500, 1024, 470);
  ctx.lineTo(1024, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#3c3444';
  ctx.beginPath();
  ctx.moveTo(0, 575);
  ctx.bezierCurveTo(220, 540, 330, 570, 520, 552);
  ctx.bezierCurveTo(720, 534, 860, 566, 1024, 548);
  ctx.lineTo(1024, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();

  // Tiny faraway lights
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * 1024;
    const y = 560 + Math.random() * 62;
    ctx.fillStyle = `rgba(255, 214, 150, ${0.35 + Math.random() * 0.5})`;
    ctx.fillRect(x, y, 2.4, 2);
  }

  grain(ctx, 1024, 640, 2200, 0.05);
  const texture = toTexture(canvas);
  return texture;
}

function createSkyNight(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 640);
  const grad = ctx.createLinearGradient(0, 0, 0, 640);
  grad.addColorStop(0, '#0a1023');
  grad.addColorStop(0.45, '#182140');
  grad.addColorStop(0.78, '#2b3550');
  grad.addColorStop(1, '#3a4057');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 640);

  // Stars
  for (let i = 0; i < 220; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 470;
    const r = Math.random() * 1.6 + 0.4;
    ctx.fillStyle = `rgba(255, 246, 224, ${0.25 + Math.random() * 0.7})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // A few brighter stars with a cross flare
  for (let i = 0; i < 7; i++) {
    const x = 90 + Math.random() * 840;
    const y = 40 + Math.random() * 330;
    ctx.strokeStyle = 'rgba(255, 248, 230, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x + 6, y);
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x, y + 6);
    ctx.stroke();
  }

  // Moon with halo
  const halo = ctx.createRadialGradient(790, 150, 20, 790, 150, 150);
  halo.addColorStop(0, 'rgba(255, 246, 214, 0.5)');
  halo.addColorStop(0.4, 'rgba(255, 238, 196, 0.16)');
  halo.addColorStop(1, 'rgba(255, 238, 196, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(620, -10, 340, 340);
  ctx.fillStyle = '#f7edd2';
  ctx.beginPath();
  ctx.arc(790, 150, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 200, 170, 0.35)';
  ctx.beginPath();
  ctx.arc(778, 140, 9, 0, Math.PI * 2);
  ctx.arc(802, 166, 6, 0, Math.PI * 2);
  ctx.fill();

  // Hills
  ctx.fillStyle = '#1b2136';
  ctx.beginPath();
  ctx.moveTo(0, 512);
  ctx.bezierCurveTo(170, 470, 300, 500, 470, 480);
  ctx.bezierCurveTo(650, 458, 790, 496, 1024, 466);
  ctx.lineTo(1024, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#11162a';
  ctx.beginPath();
  ctx.moveTo(0, 570);
  ctx.bezierCurveTo(220, 536, 340, 566, 520, 548);
  ctx.bezierCurveTo(720, 530, 860, 562, 1024, 544);
  ctx.lineTo(1024, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 22; i++) {
    const x = Math.random() * 1024;
    const y = 556 + Math.random() * 66;
    ctx.fillStyle = `rgba(255, 206, 138, ${0.4 + Math.random() * 0.5})`;
    ctx.fillRect(x, y, 2.2, 2);
  }

  return toTexture(canvas);
}

function createSkyDawn(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 640);
  const grad = ctx.createLinearGradient(0, 0, 0, 640);
  grad.addColorStop(0, '#4f6285');
  grad.addColorStop(0.35, '#8b8ca6');
  grad.addColorStop(0.62, '#d5a8a4');
  grad.addColorStop(0.84, '#f3cbb3');
  grad.addColorStop(1, '#fae3c6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 640);

  const sun = ctx.createRadialGradient(340, 460, 16, 340, 460, 220);
  sun.addColorStop(0, 'rgba(255, 248, 224, 0.95)');
  sun.addColorStop(0.4, 'rgba(255, 220, 180, 0.45)');
  sun.addColorStop(1, 'rgba(255, 200, 160, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 1024, 640);

  ctx.fillStyle = 'rgba(255, 244, 236, 0.28)';
  [
    [240, 220, 210, 22],
    [560, 180, 250, 26],
    [820, 270, 190, 20],
  ].forEach(([cx, cy, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0.03, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#6f6573';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.bezierCurveTo(190, 475, 320, 505, 500, 488);
  ctx.bezierCurveTo(680, 470, 810, 500, 1024, 474);
  ctx.lineTo(1024, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#4e4856';
  ctx.beginPath();
  ctx.moveTo(0, 576);
  ctx.bezierCurveTo(220, 542, 340, 572, 520, 554);
  ctx.bezierCurveTo(720, 536, 860, 568, 1024, 550);
  ctx.lineTo(1024, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();

  grain(ctx, 1024, 640, 1800, 0.04);
  return toTexture(canvas);
}

function createLetterPaper(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 640);
  const grad = ctx.createLinearGradient(0, 0, 512, 640);
  grad.addColorStop(0, '#f6ecd8');
  grad.addColorStop(1, '#e8d9bd');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 640);

  // Fold lines
  ctx.strokeStyle = 'rgba(120, 96, 72, 0.22)';
  ctx.lineWidth = 2;
  [170, 340, 470].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  });
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.beginPath();
  ctx.moveTo(0, 172);
  ctx.lineTo(512, 172);
  ctx.stroke();

  // Handwriting
  ctx.strokeStyle = 'rgba(74, 56, 42, 0.72)';
  for (let line = 0; line < 11; line++) {
    const y = 74 + line * 34;
    const start = 48 + (line % 3) * 6;
    const end = 464 - ((line * 37) % 90);
    ctx.lineWidth = 1.6 + (line % 2) * 0.5;
    ctx.beginPath();
    ctx.moveTo(start, y);
    for (let x = start; x < end; x += 12) {
      ctx.quadraticCurveTo(x + 6, y - 4.5 + ((x / 12) % 3) * 2.6, x + 12, y);
    }
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(164, 77, 70, 0.75)';
  ctx.font = 'bold 40px Georgia';
  ctx.textAlign = 'right';
  ctx.fillText('♡', 462, 590);

  grain(ctx, 512, 640, 900, 0.05);
  return toTexture(canvas);
}

function createPaperTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#f2e8d6';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(120, 96, 72, 0.18)';
  ctx.lineWidth = 1.4;
  for (let y = 44; y < 230; y += 26) {
    ctx.beginPath();
    ctx.moveTo(26, y);
    ctx.lineTo(230, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(74, 56, 42, 0.62)';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(34, 78 + i * 26, 60 + ((i * 47) % 110), 2);
  }
  grain(ctx, 256, 256, 300, 0.06);
  return toTexture(canvas);
}

function createMirror(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createRadialGradient(200, 180, 40, 256, 256, 300);
  grad.addColorStop(0, '#f4ecdd');
  grad.addColorStop(0.4, '#cfc2ae');
  grad.addColorStop(0.72, '#a4977f');
  grad.addColorStop(1, '#7d7161');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft window reflection
  ctx.fillStyle = 'rgba(255, 248, 228, 0.42)';
  ctx.fillRect(120, 92, 120, 190);
  ctx.fillRect(268, 92, 120, 190);
  ctx.fillStyle = 'rgba(255, 244, 214, 0.22)';
  ctx.fillRect(96, 300, 320, 60);

  ctx.strokeStyle = 'rgba(120, 100, 78, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 250, 0, Math.PI * 2);
  ctx.stroke();
  return toTexture(canvas);
}

function createDoorGlow(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#fff6dd');
  grad.addColorStop(0.45, '#f7d49a');
  grad.addColorStop(1, '#c99a68');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);
  const radial = ctx.createRadialGradient(128, 210, 10, 128, 210, 260);
  radial.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  radial.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, 256, 512);
  return toTexture(canvas);
}

function createCurtain(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 512);
  ctx.fillStyle = '#eed3c1';
  ctx.fillRect(0, 0, 256, 512);
  for (let x = 0; x < 256; x++) {
    const shade = Math.cos((x / 256) * Math.PI * 2 * 7);
    const lift = shade * 0.13;
    ctx.fillStyle = lift >= 0
      ? `rgba(255, 248, 236, ${lift + 0.04})`
      : `rgba(126, 92, 74, ${-lift})`;
    ctx.fillRect(x, 0, 1, 512);
  }
  // Soft hem
  ctx.fillStyle = 'rgba(126, 92, 74, 0.18)';
  ctx.fillRect(0, 488, 256, 24);
  grain(ctx, 256, 512, 500, 0.06);
  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createWoodFloor(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#473222';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  const tones = ['#513926', '#4a3322', '#593e2a', '#442f1f', '#543b27'];
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const offset = (row % 2) * 180 + (row % 3) * 45;
    for (let seg = -1; seg < 3; seg++) {
      const x = seg * 256 + (offset % 256);
      const w = 256;
      ctx.fillStyle = tones[(row * 3 + seg + 5) % tones.length];
      ctx.fillRect(x, y + 1, w - 2, plankH - 2);

      // Subtle wood grain lines
      for (let g = 0; g < 14; g++) {
        const gy = y + 4 + g * 4.2;
        ctx.strokeStyle = g % 2 === 0 ? 'rgba(28, 17, 10, 0.16)' : 'rgba(148, 108, 72, 0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.bezierCurveTo(x + 80, gy + ((g % 3) - 1) * 2, x + 170, gy - ((g % 3) - 1) * 2, x + w, gy);
        ctx.stroke();
      }
    }
    // Plank seam
    ctx.fillStyle = 'rgba(22, 14, 9, 0.45)';
    ctx.fillRect(0, y, 512, 2);
  }
  grain(ctx, 512, 512, 700, 0.035);
  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4.2, 4.2);
  return texture;
}

function createWalnut(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#6a4a33');
  grad.addColorStop(0.5, '#725138');
  grad.addColorStop(1, '#5f412c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * 256;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(42, 26, 16, 0.22)' : 'rgba(155, 114, 78, 0.14)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + Math.sin(i) * 4, 170, y - Math.cos(i) * 4, 256, y);
    ctx.stroke();
  }
  grain(ctx, 256, 256, 400, 0.03);
  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createCounterTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#efe8de');
  grad.addColorStop(1, '#e5dccf');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle terrazzo / ceramic mineral flecks
  const flecks = ['rgba(182, 162, 138, 0.25)', 'rgba(138, 122, 102, 0.18)', 'rgba(255, 252, 245, 0.45)'];
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = flecks[i % flecks.length];
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    const r = 0.8 + (i % 4) * 0.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  grain(ctx, 512, 512, 600, 0.035);
  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  return texture;
}

function createClockFace(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#f5eedf';
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#7a654f';
  ctx.lineWidth = 4;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate(a);
    ctx.fillStyle = '#4a3829';
    ctx.fillRect(-2, -104, 4, i % 3 === 0 ? 16 : 9);
    ctx.restore();
  }
  // Hands pointing to cozy evening 8:20
  ctx.strokeStyle = '#362b22';
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(86, 152);
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(176, 156);
  ctx.stroke();
  ctx.fillStyle = '#a65c52';
  ctx.beginPath();
  ctx.arc(128, 128, 6, 0, Math.PI * 2);
  ctx.fill();

  return toTexture(canvas);
}

function createDecorTextures(): DecorTextures {
  return {
    wallpaperTexture: createWallpaper(),
    rugTexture: createRug(),
    quiltTexture: createQuilt(),
    skyDuskTexture: createSkyDusk(),
    skyNightTexture: createSkyNight(),
    skyDawnTexture: createSkyDawn(),
    letterPaperTexture: createLetterPaper(),
    mirrorTexture: createMirror(),
    doorGlowTexture: createDoorGlow(),
    curtainTexture: createCurtain(),
    paperTexture: createPaperTexture(),
    woodFloorTexture: createWoodFloor(),
    walnutTexture: createWalnut(),
    counterTexture: createCounterTexture(),
    clockFaceTexture: createClockFace(),
  };
}

export function useDecorTextures(): DecorTextures {
  return useMemo(() => {
    if (!cache) cache = createDecorTextures();
    return cache;
  }, []);
}

/** A reused wallpaper texture would share repeat settings, so each wall clones it. */
export function useWallpaper(repeatX: number, repeatY: number): THREE.Texture {
  const { wallpaperTexture } = useDecorTextures();
  return useMemo(() => {
    const texture = wallpaperTexture.clone();
    texture.needsUpdate = true;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    return texture;
  }, [wallpaperTexture, repeatX, repeatY]);
}
