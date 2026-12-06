import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Images, Pause, Play, Camera, ZoomIn, ZoomOut } from 'lucide-react';
import ModalShell from './ModalShell';
import type { MemoryPhoto } from '../data/giftConfig';

type Props = {
  photos: MemoryPhoto[];
  currentIndex: number;
  autoPlay: boolean;
  onToggleAuto: (value: boolean) => void;
  onSelectPhoto: (index: number) => void;
  onPrevious: () => void;
  onNext: () => void;
  onClose: () => void;
};

export default function MemoryGallery({
  photos,
  currentIndex,
  autoPlay,
  onToggleAuto,
  onSelectPhoto,
  onPrevious,
  onNext,
  onClose,
}: Props) {
  const [imageFailed, setImageFailed] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const safeIndex = photos.length ? Math.min(Math.max(0, currentIndex), photos.length - 1) : 0;
  const photo = photos[safeIndex];

  useEffect(() => {
    setImageFailed(false);
    setZoomed(false);
  }, [safeIndex, photo?.src]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') onNext();
      if (event.key === 'ArrowLeft') onPrevious();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onNext, onPrevious]);

  return (
    <ModalShell
      title="Album kenangan kita"
      eyebrow="MOMEN YANG INGIN KUSIMPAN"
      onClose={onClose}
      className="gallery-modal"
    >
      {photos.length === 0 ? (
        <div className="empty-album">
          <div className="open-album" aria-hidden="true">
            <div className="album-left-page">
              <div className="album-stamp">♡</div>
              <span>hal-hal kecil</span>
              <small>yang selalu kuingat</small>
            </div>
            <div className="album-spine" />
            <div className="album-right-page">
              <div className="album-photo-placeholder">
                <Camera size={24} strokeWidth={1.1} />
                <span>foto kenangan</span>
              </div>
              <div className="album-caption-lines"><i /><i /><i /></div>
            </div>
          </div>
          <div className="empty-album-copy">
            <span className="section-kicker">SEBUAH RUANG UNTUK FOTO-FOTO KITA</span>
            <h3>Setiap cerita baik pantas untuk dikenang.</h3>
            <p>Album ini sedang menunggu foto pertama. Momen kecil pun layak disimpan.</p>
          </div>
        </div>
      ) : (
        <div className="gallery-stage">
          <div className="photo-count">
            {String(safeIndex + 1).padStart(2, '0')} <span>/</span> {String(photos.length).padStart(2, '0')}
          </div>
          <div className={`photo-mat ${zoomed ? 'is-zoomed' : ''}`}>
            <div className="photo-card-meta">
              <span>DIKENANG DENGAN SAYANG</span>
              <button
                type="button"
                className="photo-zoom-button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? 'Perkecil foto' : 'Perbesar foto'}
                title={zoomed ? 'Perkecil foto' : 'Perbesar foto'}
              >
                {zoomed ? <ZoomOut size={14} /> : <ZoomIn size={14} />}
              </button>
            </div>
            <div className="photo-print" onClick={() => !imageFailed && setZoomed((z) => !z)}>
              {!imageFailed && (
                <img
                  className="memory-photo-backdrop"
                  src={photo.src}
                  alt=""
                  aria-hidden="true"
                />
              )}
              {!imageFailed ? (
                <img
                  className="memory-photo"
                  key={photo.src}
                  src={photo.src}
                  alt={photo.caption}
                  decoding="async"
                  onError={() => setImageFailed(true)}
                  onLoad={() => setImageFailed(false)}
                />
              ) : (
                <div className="image-fallback">
                  <Camera size={26} />
                  <span>Foto belum dapat dibuka</span>
                </div>
              )}
            </div>
            <div className="photo-caption">
              <span>{photo.caption}</span>
              {photo.date && <small>{photo.date}</small>}
            </div>
            {photo.story && <p className="photo-story">{photo.story}</p>}
          </div>

          {photos.length > 1 && (
            <div className="gallery-thumbs" role="tablist" aria-label="Pilih foto">
              {photos.map((item, index) => (
                <button
                  key={`${item.src}-${index}`}
                  type="button"
                  role="tab"
                  aria-selected={index === safeIndex}
                  aria-label={`Lihat foto ${index + 1}: ${item.caption}`}
                  className={`gallery-thumb ${index === safeIndex ? 'is-active' : ''}`}
                  onClick={() => onSelectPhoto(index)}
                >
                  <img src={item.src} alt="" decoding="async" />
                </button>
              ))}
            </div>
          )}

          <div className="gallery-toolbar">
            <button className="round-outline" onClick={onPrevious} aria-label="Foto sebelumnya">
              <ArrowLeft size={17} />
            </button>
            <button className={`autoplay-toggle ${autoPlay ? 'active' : ''}`} onClick={() => onToggleAuto(!autoPlay)}>
              {autoPlay ? <Pause size={13} /> : <Play size={13} />}
              <span>{autoPlay ? 'Jeda tayangan' : 'Putar tayangan'}</span>
            </button>
            <button className="round-outline" onClick={onNext} aria-label="Foto berikutnya">
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      )}
      <footer className="modal-footer">
        <span>
          <Images size={13} /> {photos.length ? `${photos.length} kenangan tersimpan` : 'Ada ruang untuk kenanganmu di sini'}
        </span>
        <span className="footer-note">LIHATLAH PELAN-PELAN</span>
      </footer>
    </ModalShell>
  );
}
