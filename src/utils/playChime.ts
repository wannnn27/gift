/**
 * Tiny synthesized sounds for the explorable room. No audio files are needed:
 * the music box, soft chimes, water drops, and lantern chimes are generated with
 * the Web Audio API and only ever start from a real user gesture.
 */

type AudioContextConstructor = typeof AudioContext;

let context: AudioContext | null = null;
let masterGainScale = 1;

export function setChimeVolume(volume: number): void {
  masterGainScale = Math.min(1, Math.max(0, volume));
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (context) return context;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    context = new Ctor();
  } catch {
    context = null;
  }
  return context;
}

function tone(
  ctx: AudioContext,
  frequency: number,
  startAt: number,
  duration: number,
  peak: number,
  type: OscillatorType = 'sine'
) {
  const scaledPeak = Math.max(0.0001, peak * masterGainScale);
  if (masterGainScale <= 0.001) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;

  const attack = Math.min(0.02, duration * 0.2);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(scaledPeak, startAt + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.05);
}

const MUSIC_BOX_NOTES = [523.25, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 523.25];

/** A short, gentle music-box phrase. */
export function playMusicBox(): void {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const now = ctx.currentTime + 0.02;
  MUSIC_BOX_NOTES.forEach((frequency, index) => {
    const start = now + index * 0.27;
    tone(ctx, frequency, start, 1.5, 0.1, 'sine');
    // A quiet octave harmonic gives the metallic music-box colour.
    tone(ctx, frequency * 2, start, 0.7, 0.028, 'triangle');
  });
  tone(ctx, 261.63, now, 2.4, 0.045, 'sine');
}

/** Papery tick used when a memory is discovered. */
export function playSoftTick(): void {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const now = ctx.currentTime + 0.01;
  tone(ctx, 1174.66, now, 0.16, 0.05, 'triangle');
  tone(ctx, 1567.98, now + 0.06, 0.2, 0.035, 'sine');
}

/** Gentle paper-unfold whisper for the envelope & opening letter. */
export function playPaperCue(): void {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const now = ctx.currentTime + 0.01;
  tone(ctx, 440, now, 0.22, 0.03, 'sine');
  tone(ctx, 554.37, now + 0.07, 0.28, 0.025, 'sine');
}

/** Playful retro chime for the mini handheld console. */
export function playRetroChime(): void {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const now = ctx.currentTime + 0.01;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    tone(ctx, freq, now + i * 0.08, 0.16, 0.045, 'triangle');
  });
}

/** Delicate water droplet plinks when watering the window plant. */
export function playWaterDrops(): void {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const now = ctx.currentTime + 0.02;
  [880, 1046.5, 1174.66, 987.77].forEach((freq, i) => {
    tone(ctx, freq, now + i * 0.22, 0.18, 0.035, 'sine');
  });
}

/** Warm two-note chime used when opening the farewell door. */
export function playDoorChime(): void {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const now = ctx.currentTime + 0.02;
  tone(ctx, 392, now, 1.8, 0.08, 'sine');
  tone(ctx, 523.25, now + 0.18, 2.2, 0.07, 'sine');
  tone(ctx, 659.25, now + 0.36, 2.6, 0.05, 'sine');
}

/** Warm rising chord when releasing a lantern or touching a night star. */
export function playLanternChime(): void {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const now = ctx.currentTime + 0.01;
  [329.63, 493.88, 659.25, 987.77].forEach((freq, i) => {
    tone(ctx, freq, now + i * 0.12, 1.8, 0.045, 'sine');
  });
}
