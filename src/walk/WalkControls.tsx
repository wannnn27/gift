import { useEffect, useRef, useState } from 'react';
import { Eye, Footprints, Hand, Repeat } from 'lucide-react';
import { useWalkPrompt, walkInput } from './walkStore';

/** Mode switch, reach prompt and a thumb joystick for touch screens. */
export default function WalkControls({ walking, onToggle }: { walking: boolean; onToggle: () => void }) {
  const prompt = useWalkPrompt();
  const knob = useRef<HTMLSpanElement>(null);
  const [touch] = useState(() => window.matchMedia('(pointer: coarse)').matches);

  const release = () => {
    walkInput.x = walkInput.y = 0;
    if (knob.current) knob.current.style.transform = '';
  };
  useEffect(() => release, [walking]);

  const steer = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const radius = box.width / 2;
    let x = (event.clientX - box.left - radius) / radius;
    let y = (event.clientY - box.top - radius) / radius;
    const length = Math.max(1, Math.hypot(x, y));
    x /= length;
    y /= length;
    walkInput.x = x;
    walkInput.y = -y;
    if (knob.current) knob.current.style.transform = `translate(${x * 30}px, ${y * 30}px)`;
  };

  return (
    <>
      <button type="button" className="walk-toggle" onClick={onToggle} aria-pressed={walking}>
        {walking ? <Eye size={14} /> : <Footprints size={14} />}
        <span>{walking ? 'Lihat sudut' : 'Jalan-jalan'}</span>
      </button>

      {walking && prompt && (
        <div className="walk-prompt">
          <button type="button" onClick={() => (walkInput.interact += 1)}>
            {touch ? <Hand size={15} /> : <kbd>E</kbd>}
            <span>{prompt.label}</span>
          </button>
          {prompt.choices > 1 && (
            <button type="button" onClick={() => (walkInput.cycle += 1)} aria-label="Pilih benda lain di dekatmu">
              <Repeat size={14} />
              {!touch && <kbd>Q</kbd>}
            </button>
          )}
        </div>
      )}

      {walking && touch && (
        <div
          className="walk-joystick"
          aria-label="Joystick gerak"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            steer(event);
          }}
          onPointerMove={steer}
          onPointerUp={release}
          onPointerCancel={release}
        >
          <span ref={knob} />
        </div>
      )}

      {walking && !touch && (
        <p className="walk-hint">WASD / panah untuk berjalan · klik lantai · seret untuk memutar kamera · E interaksi</p>
      )}
    </>
  );
}
