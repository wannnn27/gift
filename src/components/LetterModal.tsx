import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, BookOpen, Feather } from 'lucide-react';
import ModalShell from './ModalShell';
import giftConfig from '../data/giftConfig';
import type { LetterPlaybackState } from '../hooks/useGiftExperience';

type Props = {
  playbackState: LetterPlaybackState;
  onToggle: () => void;
  onRestart: () => void;
  onFinish: () => void;
  onClose: () => void;
};

export default function LetterModal({ playbackState, onToggle, onRestart, onFinish, onClose }: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const lastTimeRef = useRef(0);
  const [speed, setSpeed] = useState(giftConfig.letter.scrollSpeed);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) setManual(true);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    if (playbackState === 'playing' && !manual) {
      let frame = 0;
      const tick = (time: number) => {
        if (!scrollerRef.current) return;
        if (lastTimeRef.current) {
          const delta = Math.min((time - lastTimeRef.current) / 1000, .06);
          scrollerRef.current.scrollTop += delta * speed;
        }
        lastTimeRef.current = time;
        const node = scrollerRef.current;
        if (node.scrollTop + node.clientHeight >= node.scrollHeight - 2) {
          onFinish();
          lastTimeRef.current = 0;
          return;
        }
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      return () => { cancelAnimationFrame(frame); lastTimeRef.current = 0; };
    }
    return;
  }, [playbackState, speed, manual, onFinish]);

  useEffect(() => {
    if (playbackState === 'playing' && scrollerRef.current) {
      const node = scrollerRef.current;
      if (node.scrollTop + node.clientHeight >= node.scrollHeight - 4) {
        node.scrollTop = 0;
      }
      lastTimeRef.current = 0;
    }
  }, [playbackState]);

  const reset = () => {
    if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
    lastTimeRef.current = 0;
    setManual(false);
    onRestart();
  };

  return (
    <ModalShell title={giftConfig.letter.title} eyebrow={giftConfig.letter.eyebrow} onClose={onClose} className="letter-modal">
      <div className="letter-paper">
        <div className="letter-top-rule"><span>✳</span><span>NO. 01 — SEPENGGAL UNTUKMU</span><span>✳</span></div>
        <div className={`letter-scroller ${manual ? 'manual-reading' : ''}`} ref={scrollerRef}>
          <div className="letter-runway">
            <div className="letter-date">UNTUK SESEORANG YANG KUSAYANG</div>
            <h3>Untukmu,</h3>
            {giftConfig.letter.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            <div className="letter-closing">{giftConfig.letter.closingMessage}</div>
            <div className="letter-signature">dengan sayang, <span>♡</span></div>
          </div>
        </div>
        <div className="letter-paper-bottom"><span>DITULIS DENGAN SAYANG</span><span>— {giftConfig.title} —</span></div>
      </div>
      <div className="letter-controls">
        <div className="letter-control-left">
          <button className="round-outline" onClick={reset} aria-label="Ulangi surat"><RotateCcw size={15} /></button>
          <button className="play-letter" onClick={() => { if (playbackState === 'finished') { reset(); return; } if (manual) { setManual(false); if (playbackState !== 'playing') onToggle(); } else { onToggle(); } }}>
            {playbackState === 'playing' && !manual ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
            <span>{playbackState === 'playing' && !manual ? 'Jeda' : playbackState === 'finished' ? 'Baca lagi' : 'Lanjutkan'}</span>
          </button>
          <button className={`manual-button ${manual ? 'active' : ''}`} onClick={() => { if (!manual) { if (playbackState === 'playing') onToggle(); setManual(true); } else { if (playbackState !== 'playing') onToggle(); setManual(false); } }}><BookOpen size={14} /> <span>{manual ? 'Gulir otomatis' : 'Baca sendiri'}</span></button>
        </div>
        <label className="speed-control"><span>KECEPATAN GULIR</span><input aria-label="Kecepatan gulir surat" type="range" min="10" max="42" value={speed} onChange={e => setSpeed(Number(e.target.value))} /><b>{speed}</b></label>
      </div>
      <div className="letter-footnote"><Feather size={13} /> Bacalah pelan-pelan. Kamu bisa jeda kapan saja.</div>
    </ModalShell>
  );
}
