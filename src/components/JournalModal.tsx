import { Check, DoorOpen, Heart, Lock, Sparkles } from 'lucide-react';
import { MOMENTS_BY_ZONE, ROOM_ZONES, type MomentId } from '../data/roomLayout';
import giftConfig from '../data/giftConfig';
import ModalShell from './ModalShell';

type Props = {
  discovered: MomentId[];
  totalMoments: number;
  isFinaleReady: boolean;
  onOpenDoor: () => void;
  onReplay: () => void;
  onClose: () => void;
};

export default function JournalModal({
  discovered,
  totalMoments,
  isFinaleReady,
  onOpenDoor,
  onReplay,
  onClose,
}: Props) {
  const found = new Set(discovered);
  const percent = totalMoments ? Math.round((discovered.length / totalMoments) * 100) : 0;

  return (
    <ModalShell
      title="Jurnal kenangan"
      eyebrow="SEMUA YANG KAMU TEMUKAN"
      onClose={onClose}
      className="journal-modal"
    >
      <div className="journal-summary">
        <div>
          <strong>{discovered.length} dari {totalMoments} kenangan</strong>
          <p>
            {isFinaleReady
              ? 'Semuanya sudah kamu buka. Pintu depan menunggumu kalau kamu ingin pamit.'
              : 'Masih ada benda-benda kecil yang belum kamu sentuh. Jelajahi sudut lainnya.'}
          </p>
        </div>
        <div className="journal-ring" aria-hidden="true">
          <svg viewBox="0 0 44 44">
            <circle cx="22" cy="22" r="18" className="journal-ring-track" />
            <circle
              cx="22"
              cy="22"
              r="18"
              className="journal-ring-fill"
              strokeDasharray={`${(percent / 100) * 113} 113`}
            />
          </svg>
          <span>{percent}%</span>
        </div>
      </div>

      <div className="journal-zones">
        {ROOM_ZONES.map((zone) => {
          const moments = MOMENTS_BY_ZONE[zone.id];
          const foundHere = moments.filter((moment) => found.has(moment.id)).length;
          return (
            <section key={zone.id} className="journal-zone">
              <header>
                <div>
                  <span>{zone.kicker}</span>
                  <strong>{zone.label}</strong>
                </div>
                <em>{foundHere}/{moments.length}</em>
              </header>
              <ul>
                {moments.map((moment) => {
                  const isFound = found.has(moment.id);
                  return (
                    <li key={moment.id} className={isFound ? 'is-found' : ''}>
                      <span className="journal-mark">
                        {isFound ? <Check size={12} /> : <Lock size={11} />}
                      </span>
                      <div>
                        <strong>{moment.label}</strong>
                        <p>{isFound ? moment.note : moment.hint}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <div className="journal-footer">
        <span>
          <Heart size={13} fill="currentColor" /> {giftConfig.title}
        </span>
        <div className="journal-footer-actions">
          <button type="button" className="journal-replay" onClick={onReplay}>
            <Sparkles size={13} /> Mulai dari sudut meja
          </button>
          <button type="button" className="journal-farewell" onClick={onOpenDoor}>
            <DoorOpen size={14} /> Buka pintu &amp; pamit
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
