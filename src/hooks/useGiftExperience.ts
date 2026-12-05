import { useCallback, useEffect, useRef, useState } from 'react';
import giftConfig, { type MemoryCassette } from '../data/giftConfig';
import { playSound } from '../utils/playSound';
import { setChimeVolume } from '../utils/playChime';

const configuredPhotos = () =>
  giftConfig.book.photoPages.length ? giftConfig.book.photoPages : giftConfig.gallery.photos;

export type ActiveModal =
  | 'gallery'
  | 'letter'
  | 'surprise'
  | 'note'
  | 'book'
  | 'journal'
  | 'gift'
  | 'hidden'
  | 'mirror'
  | 'tea'
  | 'handheld'
  | 'windowSeat'
  | 'globe'
  | 'bunny'
  | null;
export type LetterPlaybackState = 'idle' | 'playing' | 'paused' | 'finished';
export type TvPlaybackState = 'idle' | 'loading' | 'playing' | 'error';

export function useGiftExperience() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tvTimerRef = useRef<number | null>(null);
  const [isExperienceStarted, setIsExperienceStarted] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [volume, setVolumeState] = useState(0.8);
  const [currentTime, setCurrentTime] = useState(0);
  const fadeRafRef = useRef<number | null>(null);
  const [duration, setDuration] = useState(0);
  const [letterPlaybackState, setLetterPlaybackState] = useState<LetterPlaybackState>('idle');
  const [isGalleryAutoPlay, setIsGalleryAutoPlay] = useState(giftConfig.gallery.autoPlay);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [isLampOn, setIsLampOn] = useState(giftConfig.room.lampEnabled);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [activeCassette, setActiveCassette] = useState<MemoryCassette | null>(null);
  const [tvPlaybackState, setTvPlaybackState] = useState<TvPlaybackState>('idle');

  useEffect(() => {
    const audio = new Audio(giftConfig.audio.src);
    audio.preload = 'metadata';
    audio.loop = giftConfig.audio.loop ?? false;
    audioRef.current = audio;
    const handleTime = () => setCurrentTime(audio.currentTime || 0);
    const handleDuration = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const handleEnded = () => setIsAudioPlaying(false);
    const handleError = () => {
      setIsAudioPlaying(false);
      setAudioError('Lagu belum dapat dimuat. Coba periksa file audio di public/assets/audio.');
    };
    audio.addEventListener('timeupdate', handleTime);
    audio.addEventListener('loadedmetadata', handleDuration);
    audio.addEventListener('durationchange', handleDuration);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);
    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', handleTime);
      audio.removeEventListener('loadedmetadata', handleDuration);
      audio.removeEventListener('durationchange', handleDuration);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audioRef.current = null;
    };
  }, []);

  // Advance gallery slideshow only while the gallery modal is actually open.
  const photoCount = configuredPhotos().length;
  useEffect(() => {
    if (activeModal !== 'gallery' || !isGalleryAutoPlay || photoCount < 2) return;
    const timer = window.setInterval(
      () => setCurrentPhotoIndex((index) => (index + 1) % photoCount),
      giftConfig.gallery.interval
    );
    return () => window.clearInterval(timer);
  }, [activeModal, isGalleryAutoPlay, photoCount]);

  useEffect(() => {
    setChimeVolume(volume);
    if (audioRef.current && fadeRafRef.current === null) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => () => {
    if (tvTimerRef.current !== null) window.clearTimeout(tvTimerRef.current);
    if (fadeRafRef.current !== null) cancelAnimationFrame(fadeRafRef.current);
  }, []);

  const rampVolume = useCallback((audio: HTMLAudioElement, from: number, to: number, durationMs: number) => {
    if (fadeRafRef.current !== null) cancelAnimationFrame(fadeRafRef.current);
    const start = performance.now();
    audio.volume = Math.min(1, Math.max(0, from));
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 2);
      audio.volume = Math.min(1, Math.max(0, from + (to - from) * eased));
      if (t < 1) {
        fadeRafRef.current = requestAnimationFrame(step);
      } else {
        fadeRafRef.current = null;
      }
    };
    fadeRafRef.current = requestAnimationFrame(step);
  }, []);

  const setVolume = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next));
    if (fadeRafRef.current !== null) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
    setVolumeState(clamped);
    setChimeVolume(clamped);
    if (audioRef.current) audioRef.current.volume = clamped;
  }, []);

  const startExperience = useCallback(() => {
    setIsExperienceStarted(true);
    setAudioError('');
    if (audioRef.current) {
      const audio = audioRef.current;
      if (audio.ended) audio.currentTime = 0;
      audio
        .play()
        .then(() => {
          setIsAudioPlaying(true);
          rampVolume(audio, 0.02, volume, 950);
        })
        .catch(() => {
          setIsAudioPlaying(false);
        });
    }
  }, [rampVolume, volume]);

  const toggleAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setAudioError('');
    if (audio.paused) {
      audio
        .play()
        .then(() => {
          setIsAudioPlaying(true);
          rampVolume(audio, 0.02, volume, 420);
        })
        .catch(() =>
          setAudioError('Audio tidak bisa diputar. Pastikan file musik tersedia dan formatnya didukung.')
        );
    } else {
      if (fadeRafRef.current !== null) {
        cancelAnimationFrame(fadeRafRef.current);
        fadeRafRef.current = null;
      }
      audio.pause();
      setIsAudioPlaying(false);
    }
  }, [rampVolume, volume]);

  const restartAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    setCurrentTime(0);
    if (!audio.paused) {
      audio.play().then(() => setIsAudioPlaying(true)).catch(() => setAudioError('Audio tidak bisa diputar.'));
    }
  }, []);

  const seekAudio = useCallback(
    (value: number) => {
      if (!audioRef.current || !Number.isFinite(value)) return;
      audioRef.current.currentTime = Math.min(Math.max(0, value), duration || value);
      setCurrentTime(audioRef.current.currentTime);
    },
    [duration]
  );

  const openModal = useCallback(
    (modal: ActiveModal) => {
      setActiveModal(modal);
      if (modal === 'letter' && (letterPlaybackState === 'idle' || letterPlaybackState === 'finished')) {
        if (giftConfig.soundEffects.enabled) playSound(giftConfig.soundEffects.letterOpen);
        setLetterPlaybackState('playing');
      }
    },
    [letterPlaybackState]
  );

  const openPhoto = useCallback((photoIndex: number) => {
    const photos = configuredPhotos();
    if (!Number.isInteger(photoIndex) || photoIndex < 0 || photoIndex >= photos.length) return;
    setCurrentPhotoIndex(photoIndex);
    setActiveModal('gallery');
  }, []);

  const selectPhoto = useCallback((photoIndex: number) => {
    const photos = configuredPhotos();
    if (!Number.isInteger(photoIndex) || photoIndex < 0 || photoIndex >= photos.length) return;
    setCurrentPhotoIndex(photoIndex);
  }, []);

  const closeModal = useCallback(() => setActiveModal(null), []);
  const toggleLetter = useCallback(
    () => setLetterPlaybackState((state) => (state === 'playing' ? 'paused' : 'playing')),
    []
  );
  const restartLetter = useCallback(() => setLetterPlaybackState('playing'), []);
  const finishLetter = useCallback(() => setLetterPlaybackState('finished'), []);

  const playCassette = useCallback((cassette: MemoryCassette) => {
    if (tvTimerRef.current !== null) window.clearTimeout(tvTimerRef.current);
    setActiveCassette(cassette);
    if (giftConfig.soundEffects.enabled) playSound(giftConfig.soundEffects.cassetteInsert);
    const sourceMissing = !cassette.src.trim();
    setTvPlaybackState('loading');
    tvTimerRef.current = window.setTimeout(() => {
      setTvPlaybackState(sourceMissing ? 'error' : 'playing');
      tvTimerRef.current = null;
    }, 1050);
  }, []);

  const stopCassette = useCallback(() => {
    if (tvTimerRef.current !== null) window.clearTimeout(tvTimerRef.current);
    tvTimerRef.current = null;
    setActiveCassette(null);
    setTvPlaybackState('idle');
  }, []);

  const restartExperience = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    if (tvTimerRef.current !== null) window.clearTimeout(tvTimerRef.current);
    tvTimerRef.current = null;
    setIsExperienceStarted(false);
    setIsAudioPlaying(false);
    setAudioError('');
    setCurrentTime(0);
    setActiveModal(null);
    setCurrentPhotoIndex(0);
    setIsGalleryAutoPlay(giftConfig.gallery.autoPlay);
    setLetterPlaybackState('idle');
    setIsLampOn(giftConfig.room.lampEnabled);
    setActiveCassette(null);
    setTvPlaybackState('idle');
  }, []);

  const nextPhoto = useCallback(() => {
    const count = configuredPhotos().length;
    if (count) setCurrentPhotoIndex((index) => (index + 1) % count);
  }, []);

  const previousPhoto = useCallback(() => {
    const count = configuredPhotos().length;
    if (count) setCurrentPhotoIndex((index) => (index - 1 + count) % count);
  }, []);

  return {
    isExperienceStarted,
    isAudioPlaying,
    audioError,
    volume,
    currentTime,
    duration,
    letterPlaybackState,
    isGalleryAutoPlay,
    currentPhotoIndex,
    isLampOn,
    activeModal,
    activeCassette,
    tvPlaybackState,
    startExperience,
    toggleAudio,
    restartAudio,
    seekAudio,
    setVolume,
    openModal,
    openPhoto,
    selectPhoto,
    closeModal,
    toggleLetter,
    restartLetter,
    finishLetter,
    restartExperience,
    nextPhoto,
    previousPhoto,
    setIsGalleryAutoPlay,
    setIsLampOn,
    setLetterPlaybackState,
    playCassette,
    stopCassette,
  };
}
