import { DoorOpen, Heart, RotateCcw, Sparkles } from 'lucide-react';
import giftConfig from '../data/giftConfig';
import { MOMENTS, ROOM_ZONES } from '../data/roomLayout';
import ModalShell from './ModalShell';

type Props = {
  discoveredCount: number;
  visitedCount: number;
  isFinaleReady: boolean;
  onReplay: () => void;
  onClose: () => void;
};

/** Shown after the front door opens: a small closing letter with the visit summary. */
export default function FinaleModal({
  discoveredCount,
  visitedCount,
  isFinaleReady,
  onReplay,
  onClose,
}: Props) {
  const farewell = giftConfig.room.farewell;
  return (
    <ModalShell title={farewell.title} eyebrow={farewell.eyebrow} onClose={onClose} className="finale-modal">
      <div className="finale-paper">
        <span className="finale-mark" aria-hidden="true">
          <DoorOpen size={22} strokeWidth={1.2} />
        </span>
        {farewell.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        <div className="finale-signoff">
          {farewell.signoff} <Heart size={13} fill="currentColor" />
        </div>
      </div>

      <div className="finale-stats">
        <div>
          <span>KENANGAN DIBUKA</span>
          <strong>{discoveredCount}/{MOMENTS.length}</strong>
        </div>
        <div>
          <span>SUDUT DIJELAJAHI</span>
          <strong>{visitedCount}/{ROOM_ZONES.length}</strong>
        </div>
        <div>
          <span>WAKTU KITA</span>
          <strong>tanpa batas</strong>
        </div>
      </div>

      {!isFinaleReady && (
        <p className="finale-note">
          Masih ada {MOMENTS.length - discoveredCount} kenangan kecil yang belum kamu buka. Pintunya tidak dikunci,
          kok — kamu bisa kembali kapan saja.
        </p>
      )}

      <div className="finale-actions">
        <button type="button" className="finale-replay" onClick={onReplay}>
          <RotateCcw size={14} /> {farewell.replayLabel}
        </button>
        <button type="button" className="finale-close" onClick={onClose}>
          <Sparkles size={14} /> {farewell.closeLabel}
        </button>
      </div>
    </ModalShell>
  );
}
