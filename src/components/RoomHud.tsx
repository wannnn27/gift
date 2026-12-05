import { useState } from 'react';
import {
  BookMarked,
  ChevronLeft,
  ChevronRight,
  DoorOpen,
  Lamp,
  Map as MapIcon,
  Moon,
  NotebookPen,
  Sparkles,
  Sun,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  ROOM_ZONES,
  type MomentId,
  type RoomZoneId,
} from '../data/roomLayout';
import type { RoomActions } from '../hooks/useRoomExperience';
import type { RoomToast } from '../hooks/useRoomExplorer';

const ZONE_ICONS: Record<RoomZoneId, LucideIcon> = {
  meja: Lamp,
  jendela: Sun,
  rak: BookMarked,
  kasur: Moon,
  pintu: DoorOpen,
};

type Props = {
  zone: RoomZoneId;
  visited: RoomZoneId[];
  discovered: MomentId[];
  totalMoments: number;
  toast: RoomToast | null;
  actions: RoomActions;
  onEnterZone: (id: RoomZoneId) => void;
  onStepZone: (offset: number) => void;
  onDismissToast: () => void;
};

export default function RoomHud({
  zone,
  visited,
  discovered,
  totalMoments,
  toast,
  actions,
  onEnterZone,
  onStepZone,
  onDismissToast,
}: Props) {
  const [mapOpen, setMapOpen] = useState(false);

  return (
    <div className="room-hud">
      <div className="room-hud-topright">
        <button type="button" className="hud-pill" onClick={actions.openJournal}>
          <NotebookPen size={14} />
          <span>Jurnal</span>
          <b>{discovered.length}/{totalMoments}</b>
        </button>
        <button
          type="button"
          className={`hud-pill ${mapOpen ? 'is-active' : ''}`}
          onClick={() => setMapOpen((value) => !value)}
          aria-expanded={mapOpen}
        >
          <MapIcon size={14} />
          <span>Peta</span>
        </button>
      </div>

      {mapOpen && (
        <div className="room-map-card">
          <header>
            <span>PETA KAMAR</span>
            <button type="button" onClick={() => setMapOpen(false)} aria-label="Tutup peta">
              <X size={14} />
            </button>
          </header>
          <RoomMap
            zone={zone}
            onSelect={(id) => {
              onEnterZone(id);
              if (window.innerWidth < 760) setMapOpen(false);
            }}
          />
          <p>Klik titiknya untuk pindah sudut pandang.</p>
        </div>
      )}

      <nav className="zone-rail" aria-label="Jelajahi ruangan">
        <button type="button" className="zone-rail-arrow" onClick={() => onStepZone(-1)} aria-label="Sudut sebelumnya">
          <ChevronLeft size={16} />
        </button>
        <div className="zone-rail-list">
          {ROOM_ZONES.map((entry) => {
            const Icon = ZONE_ICONS[entry.id];
            const active = entry.id === zone;
            return (
              <button
                key={entry.id}
                type="button"
                data-zone={entry.id}
                className={`zone-rail-button ${active ? 'is-active' : ''} ${visited.includes(entry.id) ? 'is-visited' : ''}`}
                onClick={() => onEnterZone(entry.id)}
                aria-current={active ? 'true' : undefined}
              >
                <Icon size={15} />
                <span>{entry.label}</span>
              </button>
            );
          })}
        </div>
        <button type="button" className="zone-rail-arrow" onClick={() => onStepZone(1)} aria-label="Sudut berikutnya">
          <ChevronRight size={16} />
        </button>
      </nav>

      <p className="zone-rail-hint">
        Klik benda yang menyala untuk berinteraksi · seret untuk melihat sekeliling · scroll untuk mendekat
      </p>

      {toast && (
        <aside className="moment-toast" key={toast.key} role="status">
          <span className="moment-toast-icon">
            <Sparkles size={16} />
          </span>
          <div className="moment-toast-copy">
            <span>KENANGAN DITEMUKAN</span>
            <strong>{toast.moment.label}</strong>
            <p>{toast.moment.note}</p>
          </div>
          <button type="button" className="moment-toast-close" onClick={onDismissToast} aria-label="Tutup pemberitahuan">
            <X size={13} />
          </button>
        </aside>
      )}
    </div>
  );
}

function RoomMap({ zone, onSelect }: { zone: RoomZoneId; onSelect: (id: RoomZoneId) => void }) {
  return (
    <svg className="room-map-svg" viewBox="-4.8 -2.8 9.6 11.2" role="group" aria-label="Denah kamar">
      <polygon
        className="room-map-floor"
        points="0,-2.1 -4.1,2 -4.1,7.6 4.1,7.6 4.1,2"
      />
      {/* Desk nook */}
      <polyline className="room-map-counter" points="-2.7,1.8 0,-2.0 2.7,1.8" />
      {/* Window */}
      <line className="room-map-window" x1="-4.1" y1="3.0" x2="-4.1" y2="5.2" />
      {/* Bookshelf */}
      <line className="room-map-shelf" x1="4.1" y1="2.95" x2="4.1" y2="5.35" />
      {/* Bed */}
      <rect className="room-map-bed" x="-0.9" y="5.45" width="3" height="2.15" rx="0.16" />
      {/* Door */}
      <line className="room-map-door" x1="-3.4" y1="7.6" x2="-2.3" y2="7.6" />
      {ROOM_ZONES.map((entry) => {
        const active = entry.id === zone;
        return (
          <g
            key={entry.id}
            className={`room-map-pin ${active ? 'is-active' : ''}`}
            onClick={() => onSelect(entry.id)}
            role="button"
            tabIndex={0}
            aria-label={entry.label}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') onSelect(entry.id);
            }}
          >
            <circle className="room-map-pin-halo" cx={entry.mapPoint[0]} cy={entry.mapPoint[1]} r={0.62} />
            <circle className="room-map-pin-dot" cx={entry.mapPoint[0]} cy={entry.mapPoint[1]} r={0.3} />
            {active && (
              <text className="room-map-pin-label" x={entry.mapPoint[0] + 0.55} y={entry.mapPoint[1] + 0.18}>
                {entry.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
