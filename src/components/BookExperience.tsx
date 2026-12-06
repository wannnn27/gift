import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock, Disc3, Feather, Images, Plus, Trash2, X } from 'lucide-react';
import ModalShell from './ModalShell';
import giftConfig, { type MemoryCassette, type MemoryPhoto, type PersonalNote } from '../data/giftConfig';
import { playSound } from '../utils/playSound';

type Props = {
  photos: MemoryPhoto[];
  cassettes: MemoryCassette[];
  onOpenPhoto: (index: number) => void;
  onPlayCassette: (cassette: MemoryCassette) => void;
  onClose: () => void;
};

type SpreadMeta =
  | { kind: 'intro'; left: string; right: string }
  | { kind: 'timeline'; left: string; right: string }
  | { kind: 'photos'; pageIndex: number; left: string; right: string }
  | { kind: 'notes'; left: string; right: string }
  | { kind: 'closing'; left: string; right: string };

const TIMELINE_CHAPTERS = [
  { phase: '01 · Rasa Ingin Tahu', title: 'Amplop yang belum dibuka', desc: 'Semua cerita dimulai dari satu lipatan kertas dan secuil keberanian.' },
  { phase: '02 · Kelopak Mekar', title: 'Bunga di ambang pintu', desc: 'Hal-hal kecil yang dirawat pelan-pelan tumbuh menjadi hangat.' },
  { phase: '03 · Sudut Tenang', title: 'Meja, jendela, dan rak', desc: 'Setiap benda menyimpan jejak tawa, teh hangat, dan senja yang berganti.' },
  { phase: '04 · Pulang', title: 'Teras di bawah bintang', desc: 'Di ujung perjalanan, selalu ada langit malam dan pintu yang terbuka.' },
];

function readNotes(): PersonalNote[] {
  try {
    const raw = localStorage.getItem(giftConfig.book.noteStorageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is PersonalNote => Boolean(item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.body === 'string'));
  } catch {
    return [];
  }
}

function BookPhoto({ photo, onClick }: { photo: MemoryPhoto; onClick: () => void }) {
  const [failed, setFailed] = useState(false);

  return (
    <button type="button" className="book-photo-trigger" onClick={onClick} aria-label={`Perbesar foto: ${photo.caption}`}>
      <div className={`book-photo-mat ${failed ? 'is-unavailable' : ''}`}>
        {!failed && (
          <img
            className="book-photo-backdrop"
            src={photo.src}
            alt=""
            aria-hidden="true"
            decoding="async"
          />
        )}
        {failed ? (
          <span className="book-photo-fallback">Foto belum dapat dibuka</span>
        ) : (
          <img
            className="book-photo-img"
            src={photo.src}
            alt={photo.caption}
            decoding="async"
            onError={() => setFailed(true)}
          />
        )}
      </div>
    </button>
  );
}

export default function BookExperience({ photos, cassettes, onOpenPhoto, onPlayCassette, onClose }: Props) {
  const photoSpreadCount = Math.max(1, Math.ceil(photos.length / 4));
  const spreads = useMemo<SpreadMeta[]>(() => {
    const list: SpreadMeta[] = [
      { kind: 'intro', left: 'UNTUKMU', right: 'AWAL CERITA' },
      { kind: 'timeline', left: 'GARIS WAKTU', right: 'JEJAK FOTO KITA' },
    ];
    for (let i = 0; i < photoSpreadCount; i++) {
      list.push({
        kind: 'photos',
        pageIndex: i,
        left: i === 0 ? 'FOTO-FOTO' : `FOTO-FOTO (${i * 4 + 1}–${Math.min(photos.length, (i + 1) * 4)})`,
        right: i === 0 ? 'KASET KENANGAN' : 'GALERI PENUH',
      });
    }
    list.push({ kind: 'notes', left: 'CATATAN KECIL', right: 'TULISAN DARIMU' });
    list.push({ kind: 'closing', left: 'HALAMAN TERAKHIR', right: 'SAMPAI NANTI' });
    return list;
  }, [photoSpreadCount, photos.length]);

  const [spread, setSpread] = useState(0);

  // Lazy images inside the page-turn container may never load, so fetch them all up front.
  useEffect(() => {
    const preloaded = photos.map((photo) => {
      const image = new Image();
      image.decoding = 'async';
      image.src = photo.src;
      return image;
    });
    return () => {
      preloaded.forEach((image) => {
        image.src = '';
      });
    };
  }, [photos]);
  const [turning, setTurning] = useState<'next' | 'previous' | null>(null);
  const turnTimersRef = useRef<number[]>([]);
  const [notes, setNotes] = useState<PersonalNote[]>(readNotes);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [storageError, setStorageError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    return () => {
      turnTimersRef.current.forEach((timer) => window.clearTimeout(timer));
      turnTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(giftConfig.book.noteStorageKey, JSON.stringify(notes));
      setStorageError('');
    } catch {
      setStorageError('Catatan belum bisa disimpan di browser ini. Coba aktifkan penyimpanan lokal.');
    }
  }, [notes]);

  const turnPage = useCallback((direction: 'next' | 'previous') => {
    if (turning) return;
    const next = direction === 'next' ? Math.min(spreads.length - 1, spread + 1) : Math.max(0, spread - 1);
    if (next === spread) return;
    setTurning(direction);
    if (giftConfig.soundEffects.enabled) playSound(giftConfig.soundEffects.pageTurn, 0.22);
    const t1 = window.setTimeout(() => setSpread(next), 340);
    const t2 = window.setTimeout(() => setTurning(null), 700);
    turnTimersRef.current.push(t1, t2);
  }, [spread, spreads.length, turning]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && ['INPUT', 'TEXTAREA'].includes(event.target.tagName)) return;
      if (event.key === 'ArrowRight') turnPage('next');
      if (event.key === 'ArrowLeft') turnPage('previous');
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [turnPage]);

  const beginNote = (note?: PersonalNote) => {
    setEditingId(note?.id ?? null);
    setNoteTitle(note?.title ?? '');
    setNoteBody(note?.body ?? '');
    setSaved(false);
  };

  const saveNote = () => {
    const title = noteTitle.trim() || 'Catatan kecil';
    const body = noteBody.trim();
    if (!body) return;
    const now = Date.now();
    if (editingId) {
      setNotes(current => current.map(note => note.id === editingId ? { ...note, title, body, updatedAt: now } : note));
    } else {
      const note: PersonalNote = {
        id: `note-${now}`,
        title,
        body,
        date: new Date(now).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
        updatedAt: now,
      };
      setNotes(current => [note, ...current]);
      setEditingId(note.id);
    }
    setSaved(true);
  };

  const deleteNote = (id: string) => {
    setNotes(current => current.filter(note => note.id !== id));
    if (editingId === id) beginNote();
  };

  const currentMeta = spreads[spread] ?? spreads[0];

  const renderLeftPage = () => {
    if (currentMeta.kind === 'intro') return (
      <div className="book-page-inner book-dedication">
        <span className="book-page-kicker">{currentMeta.left}</span>
        <div className="book-flower-mark">✳</div>
        <h3>{giftConfig.book.title}</h3>
        <p className="book-page-script">{giftConfig.book.dedication}</p>
        <div className="book-page-date">KUMPULAN HAL-HAL KECIL</div>
      </div>
    );
    if (currentMeta.kind === 'timeline') return (
      <div className="book-page-inner">
        <span className="book-page-kicker">{currentMeta.left}</span>
        <p className="book-page-smallcopy">Babak demi babak yang membawa kita sampai di sini.</p>
        <ol className="book-timeline-list">
          {TIMELINE_CHAPTERS.map((ch) => (
            <li key={ch.phase}>
              <span><Clock size={11} /> {ch.phase}</span>
              <strong>{ch.title}</strong>
              <p>{ch.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    );
    if (currentMeta.kind === 'photos') {
      const start = currentMeta.pageIndex * 4;
      const slice = photos.slice(start, start + 4);
      return (
        <div className="book-page-inner">
          <span className="book-page-kicker">{currentMeta.left}</span>
          {slice.length ? (
            <div className="book-photo-grid">
              {slice.map((photo, index) => (
                <figure className="book-photo-figure" key={`${photo.src}-${start + index}`}>
                  <BookPhoto photo={photo} onClick={() => onOpenPhoto(start + index)} />
                  <figcaption>
                    <span>{photo.caption}</span>
                    {photo.date && <small>{photo.date}</small>}
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <div className="book-empty-page">
              <span>✳</span>
              <p>Foto-foto akan tersimpan di sini.</p>
              <small>Setiap momen kecil punya tempatnya sendiri.</small>
            </div>
          )}
        </div>
      );
    }
    if (currentMeta.kind === 'notes') return (
      <div className="book-page-inner notes-list-page">
        <span className="book-page-kicker">{currentMeta.left}</span>
        <p className="book-hand-note">“Hal-hal kecil sering kali tinggal paling lama di hati.”</p>
        <div className="saved-note-list">
          {notes.length ? notes.map(note => (
            <article key={note.id} className={`saved-note ${editingId === note.id ? 'is-current' : ''}`}>
              <button className="saved-note-select" onClick={() => beginNote(note)}>
                <strong>{note.title}</strong>
                <small>{note.date}</small>
                <span>{note.body}</span>
              </button>
              <button className="saved-note-delete" onClick={() => deleteNote(note.id)} aria-label={`Hapus catatan ${note.title}`}>
                <Trash2 size={13} />
              </button>
            </article>
          )) : (
            <div className="book-empty-page">
              <span>✳</span>
              <p>Belum ada catatan.</p>
              <small>Tinggalkan satu kalimat yang ingin kamu ingat.</small>
            </div>
          )}
        </div>
      </div>
    );
    return (
      <div className="book-page-inner book-closing-page">
        <span className="book-page-kicker">{currentMeta.left}</span>
        <div className="book-flower-mark">✳</div>
        <p>{giftConfig.book.closing}</p>
        <span className="book-page-script">dengan sayang, selalu</span>
      </div>
    );
  };

  const renderRightPage = () => {
    if (currentMeta.kind === 'intro') return (
      <div className="book-page-inner book-intro-page">
        <span className="book-page-kicker">{currentMeta.right}</span>
        <h3>Cerita kecil yang kusimpan.</h3>
        <p>{giftConfig.book.introduction}</p>
        <div className="book-page-rule" />
        <small>Di halaman berikutnya, ada garis waktu kita serta {photos.length} foto yang ingin kubagi.</small>
      </div>
    );
    if (currentMeta.kind === 'timeline') return (
      <div className="book-page-inner">
        <span className="book-page-kicker">{currentMeta.right}</span>
        <p className="book-page-smallcopy">Klik momen mana saja untuk membukanya dalam ukuran penuh.</p>
        <div className="book-timeline-photos">
          {photos.slice(0, 5).map((photo, idx) => (
            <button
              key={`${photo.src}-${idx}`}
              type="button"
              className="book-timeline-photo-row"
              onClick={() => onOpenPhoto(idx)}
            >
              <span>{String(idx + 1).padStart(2, '0')}</span>
              <div>
                <strong>{photo.caption}</strong>
                <small>{photo.date || 'Kenangan kita'}</small>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
    if (currentMeta.kind === 'photos') {
      if (currentMeta.pageIndex === 0) {
        return (
          <div className="book-page-inner cassette-index-page">
            <span className="book-page-kicker">{currentMeta.right}</span>
            <p className="book-page-smallcopy">Setiap kaset menyimpan momen yang ingin kutunjukkan lagi padamu.</p>
            {cassettes.map((cassette, index) => (
              <button
                type="button"
                className="cassette-index-row"
                key={cassette.id}
                onClick={() => {
                  onPlayCassette(cassette);
                  onClose();
                }}
              >
                <span className="cassette-index-number">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <strong>{cassette.title}</strong>
                  <small>{cassette.label} · {cassette.type.toUpperCase()} · Klik untuk putar</small>
                  <p>{cassette.description}</p>
                </div>
              </button>
            ))}
            <small className="page-hint">
              Klik kaset di atas atau seret kaset di meja menuju pemutar DVD.
            </small>
          </div>
        );
      }
      return (
        <div className="book-page-inner book-gallery-bridge">
          <span className="book-page-kicker">{currentMeta.right}</span>
          <h3>Semua {photos.length} foto tersimpan rapi.</h3>
          <p>Klik foto mana saja di sebelah kiri untuk melihatnya dalam ukuran penuh, atau buka tayangan galeri.</p>
          <button
            type="button"
            className="book-save-button"
            onClick={() => onOpenPhoto(currentMeta.pageIndex * 4)}
          >
            <Images size={14} /> Buka galeri foto
          </button>
        </div>
      );
    }
    if (currentMeta.kind === 'notes') return (
      <div className="book-page-inner note-editor-page">
        <span className="book-page-kicker">{currentMeta.right}</span>
        <div className="note-editor-heading">
          <Feather size={15} />
          <span>{editingId ? 'UBAH CATATAN' : 'TULIS CATATAN BARU'}</span>
        </div>
        <label>
          Judul
          <input value={noteTitle} onChange={event => { setNoteTitle(event.target.value); setSaved(false); }} placeholder="Satu hal kecil…" maxLength={60} />
        </label>
        <label>
          Tulisanmu
          <textarea value={noteBody} onChange={event => { setNoteBody(event.target.value); setSaved(false); }} placeholder="Tuliskan sesuatu yang ingin kamu simpan…" rows={4} maxLength={900} />
        </label>
        <div className="note-editor-actions">
          <button className="book-save-button" onClick={saveNote} disabled={!noteBody.trim()}><Check size={13} /> Simpan di sini</button>
          <button className="book-clear-button" onClick={() => beginNote()}><Plus size={13} /> Catatan baru</button>
        </div>
        {saved && <span className="note-saved-label">Tersimpan di perangkat ini ✓</span>}
        {storageError && <span className="note-error-label">{storageError}</span>}
        <small className="page-hint">Catatan ini tersimpan di peramban yang kamu gunakan.</small>
      </div>
    );
    return (
      <div className="book-page-inner book-closing-page">
        <span className="book-page-kicker">{currentMeta.right}</span>
        <h3>Sampai hari berikutnya.</h3>
        <p>Selalu ada cerita baru untuk kita simpan, halaman baru untuk diisi, dan lagu untuk didengar bersama.</p>
        <button className="book-close-inside" onClick={onClose}><BookOpen size={14} /> Kembali ke ruangan</button>
      </div>
    );
  };

  return (
    <ModalShell title={giftConfig.book.title} eyebrow="HALAMAN KENANGAN KITA" onClose={onClose} className="book-experience-modal">
      <div className={`reading-book-spread ${turning ? `turn-${turning}` : ''}`}>
        <div className="reading-book-pages">
          <section className="reading-page reading-page-left">{renderLeftPage()}<span className="page-number">{spread * 2 + 1}</span></section>
          <section className="reading-page reading-page-right">{renderRightPage()}<span className="page-number">{spread * 2 + 2}</span></section>
          <div className={`book-cover-open ${spread === 0 ? 'is-intro' : ''}`} aria-hidden="true"><span>DG</span><small>{giftConfig.book.title}</small><em>{giftConfig.book.subtitle}</em></div>
          <div className="reading-book-spine" />
          <div className="page-turn-leaf" aria-hidden="true" />
        </div>
      </div>
      <div className="book-navigation">
        <button className="book-nav-button" onClick={() => turnPage('previous')} disabled={spread === 0 || Boolean(turning)}><ArrowLeft size={15} /> Sebelumnya</button>
        <span>{String(spread + 1).padStart(2, '0')} <i>/</i> {String(spreads.length).padStart(2, '0')}</span>
        <button className="book-nav-button" onClick={() => turnPage('next')} disabled={spread === spreads.length - 1 || Boolean(turning)}>Berikutnya <ArrowRight size={15} /></button>
      </div>
      <footer className="book-modal-footer">
        <span><Disc3 size={13} /> klik foto untuk memperbesar, atau tinggalkan catatan</span>
        <button onClick={onClose} aria-label="Tutup buku"><X size={13} /> Tutup album</button>
      </footer>
    </ModalShell>
  );
}
