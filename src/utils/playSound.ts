/** Play a small optional sound only from an explicit user interaction. */
export function playSound(src: string, volume = 0.32) {
  const path = src.trim();
  if (!path || typeof Audio === 'undefined') return;
  const audio = new Audio(path);
  audio.preload = 'auto';
  audio.volume = Math.min(1, Math.max(0, volume));
  audio.play().catch(() => undefined);
}
