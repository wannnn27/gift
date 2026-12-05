import { useState } from 'react';
import {
  Armchair,
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Disc3,
  DoorOpen,
  Droplets,
  Flame,
  Gamepad2,
  Gift,
  Globe2,
  Heart,
  Images,
  KeyRound,
  Lamp,
  Mail,
  Map as MapIcon,
  Moon,
  Music2,
  NotebookPen,
  Radio,
  Sparkles,
  StickyNote,
  Sun,
  X,
  type LucideIcon,
} from 'lucide-react';
import giftConfig from '../data/giftConfig';
import {
  MOMENTS_BY_ZONE,
  ROOM_ZONES,
  getZone,
  type MomentId,
  type RoomVisualState,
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
  state: RoomVisualState;
  toast: RoomToast | null;
  actions: RoomActions;
  onEnterZone: (id: RoomZoneId) => void;
  onStepZone: (offset: number) => void;
  onDismissToast: () => void;
};

type QuickAction = {
  id: MomentId;
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
};

function buildZoneActions(zone: RoomZoneId, state: RoomVisualState, actions: RoomActions): QuickAction[] {
  switch (zone) {
    case 'meja':
      return [
        { id: 'desk-book', label: 'Buka album kenangan', icon: BookOpen, onClick: actions.openBook },
        { id: 'desk-gallery', label: 'Lihat galeri foto', icon: Images, onClick: actions.openGallery },
        {
          id: 'desk-cassette',
          label: 'Putar kaset di pemutar',
          icon: Disc3,
          onClick: () => actions.spinCassette(giftConfig.book.cassettes[0]),
        },
        { id: 'desk-letter', label: 'Baca surat panjang', icon: Mail, onClick: actions.openLetter },
        { id: 'desk-note', label: 'Catatan tempel', icon: StickyNote, onClick: actions.openNote },
        { id: 'desk-tea', label: 'Nikmati teh hangat', icon: Coffee, onClick: actions.openTea },
        { id: 'desk-cake', label: 'Buka tudung kue', icon: Gift, onClick: actions.openCake },
        { id: 'desk-handheld', label: 'Nyalakan konsol kecil', icon: Gamepad2, onClick: actions.openHandheld },
        {
          id: 'desk-lamp',
          label: state.lampOn ? 'Redupkan lilin meja' : 'Nyalakan lilin meja',
          icon: Flame,
          onClick: actions.toggleLamp,
        },
      ];
    case 'jendela':
      return [
        {
          id: 'window-curtain',
          label: state.curtainOpen ? 'Tutup tirai jendela' : 'Buka tirai jendela',
          icon: Sun,
          onClick: actions.toggleCurtain,
        },
        {
          id: 'window-sky',
          label: `Ganti langit (${state.skyMode === 'dusk' ? 'Senja' : state.skyMode === 'night' ? 'Malam' : 'Fajar'})`,
          icon: Moon,
          onClick: actions.toggleSky,
        },
        {
          id: 'window-plant',
          label: state.plantWatered ? 'Tanaman sudah berbunga' : 'Siram tanaman jendela',
          icon: Droplets,
          onClick: actions.waterPlant,
          disabled: state.plantWatered,
        },
        { id: 'window-seat', label: 'Duduk di bangku jendela', icon: Armchair, onClick: actions.restWindowSeat },
      ];
    case 'rak':
      return [
        {
          id: 'shelf-drawer',
          label: state.drawerOpen ? 'Tutup laci rahasia' : 'Tarik laci rahasia',
          icon: BookMarked,
          onClick: actions.openDrawer,
        },
        {
          id: 'shelf-letter',
          label: 'Baca surat di dalam laci',
          icon: Mail,
          onClick: actions.readDrawerLetter,
          disabled: !state.drawerOpen,
        },
        { id: 'shelf-musicbox', label: 'Putar kotak musik', icon: Music2, onClick: actions.windMusicBox },
        {
          id: 'shelf-radio',
          label: state.radioOn ? 'Matikan radio tua' : 'Nyalakan radio tua',
          icon: Radio,
          onClick: actions.toggleRadio,
        },
        { id: 'shelf-globe', label: 'Putar bola dunia', icon: Globe2, onClick: actions.spinGlobe },
      ];
    case 'kasur':
      return [
        {
          id: 'bed-lamp',
          label: state.bedLampOn ? 'Matikan lampu tidur' : 'Nyalakan lampu tidur',
          icon: Lamp,
          onClick: actions.toggleBedLamp,
        },
        { id: 'bed-gift', label: 'Buka kotak pita', icon: Gift, onClick: actions.openGift },
        { id: 'bed-bunny', label: 'Sapa kelinci kasur', icon: Heart, onClick: actions.touchBunny },
      ];
    case 'pintu':
      return [
        {
          id: 'door-keys',
          label: state.keysTaken ? 'Kunci sudah dibawa' : 'Ambil kunci di mangkuk',
          icon: KeyRound,
          onClick: actions.takeKeys,
          disabled: state.keysTaken,
        },
        { id: 'door-mirror', label: 'Lihat cermin kecil', icon: Sparkles, onClick: actions.lookMirror },
        {
          id: 'door-farewell',
          label: state.doorOpen ? 'Melangkah ke Teras Malam' : 'Buka pintu menuju Teras Malam',
          icon: DoorOpen,
          onClick: actions.openDoor,
        },
      ];
  }
}

export default function RoomHud({
  zone,
  visited,
  discovered,
  totalMoments,
  state,
  toast,
  actions,
  onEnterZone,
  onStepZone,
  onDismissToast,
}: Props) {
  const [mapOpen, setMapOpen] = useState(false);
  const [sheetCollapsed, setSheetCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 760 : false
  );

  const zoneData = getZone(zone);
  const zoneMoments = MOMENTS_BY_ZONE[zone];
  const foundSet = new Set(discovered);
  const foundHere = zoneMoments.filter((m) => foundSet.has(m.id)).length;
  const quickActions = buildZoneActions(zone, state, actions);
  const zonePercent = zoneMoments.length ? Math.round((foundHere / zoneMoments.length) * 100) : 0;

  return (
    <div className="room-hud">
      {/* Contextual Zone Sheet */}
      <aside className={`zone-sheet ${sheetCollapsed ? 'is-collapsed' : ''}`} aria-label={`Sudut ${zoneData.label}`}>
        <div className="zone-sheet-head">
          <div>
            <span className="zone-sheet-kicker">{zoneData.kicker}</span>
            <h2 className="zone-sheet-title">{zoneData.label}</h2>
          </div>
          <button
            type="button"
            className="zone-sheet-toggle"
            onClick={() => setSheetCollapsed((v) => !v)}
            aria-expanded={!sheetCollapsed}
            aria-label={sheetCollapsed ? 'Tampilkan daftar benda' : 'Ciutkan daftar benda'}
          >
            <ChevronDown size={14} className={sheetCollapsed ? 'is-flipped' : ''} />
          </button>
        </div>

        {!sheetCollapsed && (
          <>
            <p className="zone-sheet-copy">{zoneData.description}</p>
            <div className="zone-chips">
              {quickActions.map((item) => {
                const Icon = item.icon;
                const done = foundSet.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`zone-chip ${done ? 'is-done' : ''}`}
                    onClick={item.onClick}
                    disabled={item.disabled}
                  >
                    <Icon size={13} />
                    <span>{item.label}</span>
                    {done && <em aria-label="Sudah ditemukan">✓</em>}
                  </button>
                );
              })}
            </div>
            <div className="zone-sheet-foot">
              <div className="zone-meter" aria-hidden="true">
                <span style={{ width: `${zonePercent}%` }} />
              </div>
              <div className="zone-sheet-meta">
                <span>{foundHere}/{zoneMoments.length} DI SUDUT INI</span>
                <button type="button" onClick={actions.openJournal}>
                  <NotebookPen size={11} />
                  <span>Jurnal</span>
                </button>
              </div>
            </div>
          </>
        )}
      </aside>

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
          {state.doorOpen && (
            <button
              type="button"
              className="zone-rail-button zone-rail-terrace"
              onClick={actions.openTerrace}
            >
              <Sparkles size={15} />
              <span>Teras Malam</span>
            </button>
          )}
        </div>
        <button type="button" className="zone-rail-arrow" onClick={() => onStepZone(1)} aria-label="Sudut berikutnya">
          <ChevronRight size={16} />
        </button>
        <button
          type="button"
          className="zone-rail-actions"
          onClick={() => setSheetCollapsed((v) => !v)}
          aria-label="Daftar benda di sudut ini"
        >
          <Sparkles size={15} />
        </button>
      </nav>

      <p className="zone-rail-hint">
        Klik benda bertitik cahaya untuk berinteraksi · seret untuk menoleh · scroll untuk mendekat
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
      <polyline className="room-map-counter" points="-2.7,1.8 0,-2.0 2.7,1.8" />
      <line className="room-map-window" x1="-4.1" y1="3.0" x2="-4.1" y2="5.2" />
      <line className="room-map-shelf" x1="4.1" y1="2.95" x2="4.1" y2="5.35" />
      <rect className="room-map-bed" x="-0.9" y="5.45" width="3" height="2.15" rx="0.16" />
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
