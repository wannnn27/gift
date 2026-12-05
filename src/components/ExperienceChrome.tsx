import { useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Music,
  Volume2,
  Volume1,
  VolumeX,
  HelpCircle,
  Flame,
  X,
  Disc3,
  Compass,
} from 'lucide-react';
import giftConfig from '../data/giftConfig';

type Props = {
  started: boolean;
  audioPlaying: boolean;
  audioError: string;
  volume: number;
  currentTime: number;
  duration: number;
  hasActiveCassette: boolean;
  onStart: () => void;
  onToggleAudio: () => void;
  onRestartAudio: () => void;
  onSeek: (value: number) => void;
  onVolumeChange: (value: number) => void;
  onStopCassette: () => void;
  onRestart: () => void;
  onResetView: () => void;
  lampOn: boolean;
  onToggleLamp: () => void;
};

function timeLabel(seconds: number) {
  if (!Number.isFinite(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function ExperienceChrome(props: Props) {
  const [guideOpen, setGuideOpen] = useState(false);
  const [volumeOpen, setVolumeOpen] = useState(false);

  const VolumeIcon =
    !props.audioPlaying || props.volume <= 0.01
      ? VolumeX
      : props.volume < 0.45
      ? Volume1
      : Volume2;

  return (
    <div className="experience-chrome">
      {/* Top-center forest-green music capsule */}
      <section className={`music-capsule ${props.audioPlaying ? 'is-playing' : ''}`} aria-label="Music player">
        <span className="music-note-mark" aria-hidden="true">
          <Music size={14} strokeWidth={2} />
        </span>
        <div className="music-info">
          <div className="music-title">{giftConfig.audio.title}</div>
          <div className="music-artist">
            {giftConfig.audio.artist} · {timeLabel(props.currentTime)}
            {props.duration > 0 ? ` / ${timeLabel(props.duration)}` : ''}
          </div>
          {props.duration > 0 && (
            <div
              className="music-progress-track"
              role="slider"
              tabIndex={0}
              aria-label="Posisi lagu"
              aria-valuemin={0}
              aria-valuemax={Math.round(props.duration)}
              aria-valuenow={Math.round(props.currentTime)}
              onClick={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                if (!rect.width) return;
                const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
                props.onSeek(ratio * props.duration);
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowRight') props.onSeek(Math.min(props.duration, props.currentTime + 5));
                if (event.key === 'ArrowLeft') props.onSeek(Math.max(0, props.currentTime - 5));
              }}
            >
              <div
                className="music-progress-fill"
                style={{ width: `${Math.min(100, (props.currentTime / props.duration) * 100)}%` }}
              />
            </div>
          )}
        </div>
        <button className="music-skip-button" onClick={props.onRestartAudio} aria-label="Putar lagu dari awal" title="Putar dari awal">
          <SkipBack size={14} fill="currentColor" />
        </button>
        <button
          className="music-play-button"
          onClick={props.audioPlaying ? props.onToggleAudio : props.started ? props.onToggleAudio : props.onStart}
          aria-label={props.audioPlaying ? 'Jeda musik' : 'Putar musik'}
        >
          {props.audioPlaying ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
        </button>
        <button
          className="music-skip-button"
          onClick={() => props.onSeek(Math.min(props.duration || 0, props.currentTime + 15))}
          aria-label="Maju 15 detik"
          title="Maju 15 detik"
        >
          <SkipForward size={14} fill="currentColor" />
        </button>
      </section>

      {props.audioError && (
        <div className="audio-message" role="status">
          {props.audioError}
        </div>
      )}

      {/* Bottom-left small controls */}
      <div className="room-side-controls">
        <div className="room-volume-wrap">
          <button
            className="room-round-action"
            onClick={() => setVolumeOpen((value) => !value)}
            onDoubleClick={props.onToggleAudio}
            aria-label="Atur volume dan musik"
            aria-expanded={volumeOpen}
            title="Atur volume"
          >
            <VolumeIcon size={16} />
          </button>
          {volumeOpen && (
            <div className="room-volume-popover" role="group" aria-label="Kontrol volume">
              <button
                type="button"
                className="room-volume-toggle"
                onClick={props.onToggleAudio}
                aria-label={props.audioPlaying ? 'Jeda lagu' : 'Putar lagu'}
              >
                {props.audioPlaying ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={props.volume}
                onChange={(event) => props.onVolumeChange(Number(event.target.value))}
                aria-label="Volume musik"
              />
              <span>{Math.round(props.volume * 100)}%</span>
            </div>
          )}
        </div>

        <button
          className={`room-round-action ${props.lampOn ? 'is-lit' : ''}`}
          onClick={props.onToggleLamp}
          aria-label={props.lampOn ? 'Redupkan lampu' : 'Nyalakan lampu hangat'}
          title={props.lampOn ? 'Redupkan lampu' : 'Nyalakan lampu dan lilin'}
        >
          <Flame size={16} />
        </button>

        <button
          className="room-round-action"
          onClick={props.onResetView}
          aria-label="Pusatkan pandangan"
          title="Pusatkan pandangan"
        >
          <Compass size={16} />
        </button>

        {props.hasActiveCassette && (
          <button className="room-eject-action" onClick={props.onStopCassette}>
            <Disc3 size={14} />
            <span>Keluarkan kaset</span>
          </button>
        )}
      </div>

      {/* Bottom-right Help / Concept Guide pill */}
      <button
        className="room-help-pill"
        onClick={() => setGuideOpen((value) => !value)}
        aria-expanded={guideOpen}
        aria-label="Panduan menjelajah"
      >
        <HelpCircle size={15} />
        <span>Panduan</span>
      </button>

      {guideOpen && (
        <aside className="room-guide-card" role="dialog" aria-label="Panduan menjelajah kamar">
          <div className="room-guide-header">
            <div>
              <span className="room-guide-kicker">SUDUT KECIL KITA</span>
              <h3>Cara menjelajah</h3>
            </div>
            <button className="room-guide-close" onClick={() => setGuideOpen(false)} aria-label="Tutup panduan">
              <X size={16} />
            </button>
          </div>
          <p className="room-guide-intro">
            Kamarnya bisa ditelusuri. Ada lima sudut, dan hampir setiap benda bisa disentuh.
          </p>
          <ul className="room-guide-list">
            <li>
              <span className="room-guide-glyph" aria-hidden="true">1</span>
              <div>
                <strong>Berpindah sudut</strong>
                <span>Pakai deretan tombol di bawah, atau tombol panah kiri/kanan.</span>
              </div>
            </li>
            <li>
              <span className="room-guide-glyph" aria-hidden="true">2</span>
              <div>
                <strong>Melihat sekeliling</strong>
                <span>Seret ruangannya untuk menoleh, scroll untuk mendekat. Tombol Pusatkan mengembalikan pandangan.</span>
              </div>
            </li>
            <li>
              <span className="room-guide-glyph" aria-hidden="true">3</span>
              <div>
                <strong>Aksi di tiap sudut</strong>
                <span>Panel kiri berisi hal yang bisa kamu lakukan di sudut itu, atau klik benda yang menyala saat disentuh.</span>
              </div>
            </li>
            <li>
              <span className="room-guide-glyph" aria-hidden="true">4</span>
              <div>
                <strong>Jurnal kenangan</strong>
                <span>Semua momen yang sudah kamu buka tercatat di sana, lengkap dengan petunjuk yang belum.</span>
              </div>
            </li>
            <li>
              <span className="room-guide-glyph" aria-hidden="true">5</span>
              <div>
                <strong>Pamit</strong>
                <span>Pintu depan menyimpan surat terakhir. Buka kapan pun kamu siap.</span>
              </div>
            </li>
          </ul>
          <div className="room-guide-footer">
            <span>Setiap sudut punya cahayanya sendiri.</span>
            <button type="button" onClick={() => { setGuideOpen(false); props.onRestart(); }}>
              Ulangi dari awal
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
