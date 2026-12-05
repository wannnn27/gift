import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Check, Flame, Heart, RotateCcw, Send, Sparkles, Star } from 'lucide-react';
import giftConfig, { type TerraceStar } from '../data/giftConfig';
import { MOMENTS, ROOM_ZONES } from '../data/roomLayout';
import { playLanternChime, playSoftTick } from '../utils/playChime';

type Props = {
  discoveredCount: number;
  visitedCount: number;
  isFinaleReady: boolean;
  onBackToRoom: () => void;
  onReplayRoom: () => void;
  onRestartAll: () => void;
};

type SkyLantern = {
  id: number;
  x: number;
  y: number;
  speedY: number;
  swayPhase: number;
  scale: number;
  wish: string;
};

export default function NightTerraceFinale({
  discoveredCount,
  visitedCount,
  isFinaleReady,
  onBackToRoom,
  onReplayRoom,
  onRestartAll,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lanternsRef = useRef<SkyLantern[]>([
    {
      id: 1,
      x: 0.28,
      y: 0.56,
      speedY: 0.011,
      swayPhase: 0.4,
      scale: 0.78,
      wish: 'Untuk hari-hari baik yang masih menunggu.',
    },
    {
      id: 2,
      x: 0.66,
      y: 0.42,
      speedY: 0.009,
      swayPhase: 2.1,
      scale: 0.66,
      wish: 'Selalu ada tempat hangat untuk pulang.',
    },
  ]);

  const [litStars, setLitStars] = useState<string[]>([giftConfig.room.terrace.stars[0]?.id ?? 'star-1']);
  const [selectedStar, setSelectedStar] = useState<TerraceStar>(giftConfig.room.terrace.stars[0]);
  const [wishInput, setWishInput] = useState('');
  const [launchedCount, setLaunchedCount] = useState(0);
  const [letterOpen, setLetterOpen] = useState(true);
  const [lastLanternWish, setLastLanternWish] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const bgStars = Array.from({ length: 135 }, (_, i) => ({
      x: ((i * 73 + 19) % 1000) / 1000,
      y: ((i * 41 + 7) % 720) / 1000,
      r: 0.6 + (i % 4) * 0.45,
      phase: i * 0.7,
      speed: 0.8 + (i % 5) * 0.35,
    }));

    const fireflies = Array.from({ length: 24 }, (_, i) => ({
      x: ((i * 89 + 31) % 1000) / 1000,
      y: 0.58 + ((i * 53) % 380) / 1000,
      phase: i * 1.3,
      speed: 0.4 + (i % 4) * 0.16,
    }));

    let raf = 0;
    let prev = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;
      const t = now / 1000;

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, '#0a1022');
      sky.addColorStop(0.42, '#141e38');
      sky.addColorStop(0.75, '#252942');
      sky.addColorStop(1, '#3a2b2b');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Moon glow
      const mx = width * 0.8;
      const my = height * 0.18;
      const moonHalo = ctx.createRadialGradient(mx, my, 12, mx, my, 170);
      moonHalo.addColorStop(0, 'rgba(255, 245, 212, 0.34)');
      moonHalo.addColorStop(0.4, 'rgba(255, 224, 176, 0.1)');
      moonHalo.addColorStop(1, 'rgba(255, 224, 176, 0)');
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(mx, my, 170, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8eed4';
      ctx.beginPath();
      ctx.arc(mx, my, 24, 0, Math.PI * 2);
      ctx.fill();

      // Twinkling background stars
      bgStars.forEach((s) => {
        const alpha = reducedMotion ? 0.65 : 0.3 + (Math.sin(t * s.speed + s.phase) * 0.5 + 0.5) * 0.65;
        ctx.fillStyle = `rgba(255, 246, 224, ${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Distant hills + warm horizon glow
      ctx.fillStyle = '#181c2e';
      ctx.beginPath();
      ctx.moveTo(0, height * 0.78);
      ctx.bezierCurveTo(width * 0.22, height * 0.72, width * 0.44, height * 0.76, width * 0.66, height * 0.73);
      ctx.bezierCurveTo(width * 0.84, height * 0.7, width * 0.94, height * 0.74, width, height * 0.72);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#12131d';
      ctx.beginPath();
      ctx.moveTo(0, height * 0.84);
      ctx.bezierCurveTo(width * 0.25, height * 0.8, width * 0.55, height * 0.85, width * 0.8, height * 0.81);
      ctx.lineTo(width, height * 0.83);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Distant tiny city/village lights
      for (let i = 0; i < 36; i++) {
        const lx = ((i * 97 + 43) % 1000) / 1000 * width;
        const ly = height * (0.81 + ((i * 29) % 110) / 1000);
        const flicker = reducedMotion ? 0.55 : 0.35 + Math.sin(t * 2 + i) * 0.2;
        ctx.fillStyle = `rgba(255, 206, 138, ${flicker})`;
        ctx.fillRect(lx, ly, 2.2, 2.2);
      }

      // Floating sky lanterns
      lanternsRef.current.forEach((lantern) => {
        if (!reducedMotion) {
          lantern.y -= lantern.speedY * dt;
          if (lantern.y < -0.08) {
            lantern.y = 0.86;
            lantern.x = 0.14 + ((lantern.id * 0.23 + t * 0.03) % 0.72);
          }
        }
        const lx = lantern.x * width + (reducedMotion ? 0 : Math.sin(t * 0.7 + lantern.swayPhase) * 14);
        const ly = lantern.y * height;
        const w = 18 * lantern.scale;
        const h = 24 * lantern.scale;

        const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, w * 2.8);
        glow.addColorStop(0, 'rgba(255, 214, 138, 0.55)');
        glow.addColorStop(0.5, 'rgba(244, 162, 92, 0.18)');
        glow.addColorStop(1, 'rgba(244, 162, 92, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lx, ly, w * 2.8, 0, Math.PI * 2);
        ctx.fill();

        const bodyGrad = ctx.createLinearGradient(lx, ly - h / 2, lx, ly + h / 2);
        bodyGrad.addColorStop(0, '#f3b678');
        bodyGrad.addColorStop(0.7, '#ffe3a8');
        bodyGrad.addColorStop(1, '#fff6dc');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(lx - w * 0.42, ly - h / 2);
        ctx.lineTo(lx + w * 0.42, ly - h / 2);
        ctx.lineTo(lx + w * 0.3, ly + h / 2);
        ctx.lineTo(lx - w * 0.3, ly + h / 2);
        ctx.closePath();
        ctx.fill();
      });

      // Fireflies near terrace railing
      fireflies.forEach((f) => {
        const fx = f.x * width + (reducedMotion ? 0 : Math.sin(t * f.speed + f.phase) * 18);
        const fy = f.y * height + (reducedMotion ? 0 : Math.cos(t * f.speed * 0.9 + f.phase) * 12);
        const alpha = reducedMotion ? 0.5 : 0.25 + (Math.sin(t * 2.1 + f.phase) * 0.5 + 0.5) * 0.65;
        ctx.fillStyle = `rgba(255, 226, 150, ${alpha})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });

      // Terrace wooden railing silhouette along bottom
      ctx.fillStyle = '#1b1410';
      ctx.fillRect(0, height - 34, width, 34);
      ctx.fillStyle = '#291e17';
      ctx.fillRect(0, height - 84, width, 9);
      for (let x = 24; x < width; x += 68) {
        ctx.fillRect(x, height - 76, 6, 46);
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleSelectStar = (star: TerraceStar) => {
    if (giftConfig.soundEffects.synth) playSoftTick();
    setSelectedStar(star);
    setLitStars((current) => (current.includes(star.id) ? current : [...current, star.id]));
  };

  const handleReleaseLantern = () => {
    const trimmed = wishInput.trim() || giftConfig.room.terrace.defaultWish;
    if (giftConfig.soundEffects.synth) playLanternChime();
    const nextId = Date.now();
    lanternsRef.current.push({
      id: nextId,
      x: 0.22 + ((lanternsRef.current.length * 0.17) % 0.56),
      y: 0.8,
      speedY: 0.015,
      swayPhase: nextId % 6,
      scale: 0.96,
      wish: trimmed,
    });
    setLastLanternWish(trimmed);
    setLaunchedCount((c) => c + 1);
    setWishInput('');
  };

  const stars = giftConfig.room.terrace.stars;
  const farewell = giftConfig.room.farewell;

  return (
    <section className="night-terrace" aria-label="Teras Malam — Bab Terakhir">
      <canvas ref={canvasRef} className="night-terrace-canvas" aria-hidden="true" />

      {/* Interactive constellation overlay */}
      <div className="terrace-sky-layer">
        <svg className="terrace-constellation-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {stars.slice(0, -1).map((star, index) => {
            const next = stars[index + 1];
            const connected = litStars.includes(star.id) && litStars.includes(next.id);
            return (
              <line
                key={star.id}
                x1={star.x}
                y1={star.y}
                x2={next.x}
                y2={next.y}
                className={connected ? 'is-lit' : ''}
              />
            );
          })}
        </svg>

        {stars.map((star) => {
          const isLit = litStars.includes(star.id);
          const isSelected = selectedStar.id === star.id;
          return (
            <button
              key={star.id}
              type="button"
              className={`terrace-star-pin ${isLit ? 'is-lit' : ''} ${isSelected ? 'is-selected' : ''}`}
              style={{ left: `${star.x}%`, top: `${star.y}%` }}
              onClick={() => handleSelectStar(star)}
              aria-label={`Sentuh ${star.label}`}
            >
              <span className="terrace-star-core">
                <Star size={12} fill={isLit ? 'currentColor' : 'none'} />
              </span>
              <span className="terrace-star-name">{star.label}</span>
            </button>
          );
        })}
      </div>

      {/* Top header */}
      <header className="terrace-header">
        <button type="button" className="terrace-back-pill" onClick={onBackToRoom}>
          <ArrowLeft size={14} />
          <span>{farewell.closeLabel}</span>
        </button>
        <div className="terrace-title-block">
          <span>{giftConfig.room.terrace.eyebrow}</span>
          <h1>{giftConfig.room.terrace.title}</h1>
        </div>
        <button
          type="button"
          className="terrace-letter-toggle"
          onClick={() => setLetterOpen((v) => !v)}
          aria-expanded={letterOpen}
        >
          <BookOpen size={14} />
          <span>{letterOpen ? 'Tutup surat' : 'Baca surat terakhir'}</span>
        </button>
      </header>

      {/* Main layout: selected star wish + lantern launcher on left/bottom, farewell letter on right */}
      <div className="terrace-content">
        <div className="terrace-sky-controls">
          <div className="terrace-wish-card" role="status">
            <span className="terrace-wish-kicker">
              <Sparkles size={12} /> {selectedStar.label} ({litStars.length}/{stars.length} bintang)
            </span>
            <p>“{selectedStar.wish}”</p>
          </div>

          <div className="terrace-lantern-box">
            <label htmlFor="lantern-wish-input">
              <Flame size={13} /> Lepaskan Lentera Harapan {launchedCount > 0 ? `(${launchedCount} mengudara)` : ''}
            </label>
            <div className="terrace-lantern-row">
              <input
                id="lantern-wish-input"
                type="text"
                value={wishInput}
                onChange={(e) => setWishInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleReleaseLantern();
                }}
                placeholder="Tulis harapan kecilmu untuk hari esok…"
                maxLength={120}
              />
              <button type="button" onClick={handleReleaseLantern}>
                <Send size={13} />
                <span>Lepaskan</span>
              </button>
            </div>
            {lastLanternWish && (
              <p className="terrace-lantern-sent">
                <Check size={12} /> Lenteramu melayang ke langit: “{lastLanternWish}”
              </p>
            )}
          </div>
        </div>

        {letterOpen && (
          <aside className="terrace-farewell-card" aria-label="Surat penutup">
            <span className="terrace-farewell-eyebrow">{farewell.eyebrow}</span>
            <h2>{farewell.title}</h2>
            <div className="terrace-farewell-body">
              {farewell.paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
            <div className="terrace-farewell-signoff">
              <span>{farewell.signoff}</span>
              <Heart size={13} fill="currentColor" />
            </div>

            <div className="terrace-stats">
              <div>
                <span>KENANGAN</span>
                <strong>{discoveredCount}/{MOMENTS.length}</strong>
              </div>
              <div>
                <span>SUDUT KAMAR</span>
                <strong>{visitedCount}/{ROOM_ZONES.length}</strong>
              </div>
              <div>
                <span>LENTERA</span>
                <strong>{2 + launchedCount}</strong>
              </div>
            </div>

            {!isFinaleReady && (
              <p className="terrace-incomplete-note">
                Masih ada {MOMENTS.length - discoveredCount} kenangan kecil di dalam kamar. Kamu bisa kembali kapan saja.
              </p>
            )}

            <div className="terrace-farewell-actions">
              <button type="button" className="terrace-btn-secondary" onClick={onReplayRoom}>
                <RotateCcw size={13} />
                <span>Mulai dari sudut meja</span>
              </button>
              <button type="button" className="terrace-btn-primary" onClick={onRestartAll}>
                <Sparkles size={13} />
                <span>{farewell.replayLabel}</span>
              </button>
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}
