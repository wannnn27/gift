import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { ArrowRight, Flower2, Sparkles } from 'lucide-react';
import giftConfig from '../data/giftConfig';
import { playSound } from '../utils/playSound';
import { playPaperCue, playSoftTick } from '../utils/playChime';

const BloomingBotanicals = lazy(() => import('./BloomingBotanicals'));

type Props = {
  /** True once the room is on screen underneath: the prologue then dissolves away. */
  leaving?: boolean;
  onPrimeAudio?: () => void;
  onPreloadRoom?: () => void;
  onComplete: () => void;
};

type IntroStage = 'envelope' | 'opening' | 'letter' | 'blooming' | 'dissolving';

/**
 * Cohesive romantic prologue:
 * Sealed wax envelope -> realistic unfolding letter with hidden postscript ->
 * interactive 3D blooming threshold -> seamless glide into the warm room.
 */
export default function FloralIntroduction({ leaving = false, onPrimeAudio, onPreloadRoom, onComplete }: Props) {
  const [stage, setStage] = useState<IntroStage>('envelope');
  const [postscriptOpen, setPostscriptOpen] = useState(false);
  const [readyToReveal, setReadyToReveal] = useState(false);
  const [activeWhisperIndex, setActiveWhisperIndex] = useState<number | null>(null);
  const [touchedCount, setTouchedCount] = useState(0);

  const handleRevealRoom = useCallback(() => {
    if (stage !== 'blooming') return;
    onPrimeAudio?.();
    setStage('dissolving');
  }, [onPrimeAudio, stage]);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (stage === 'opening') {
      const timer = window.setTimeout(() => setStage('letter'), reducedMotion ? 0 : 880);
      return () => window.clearTimeout(timer);
    }
    if (stage === 'dissolving') {
      const timer = window.setTimeout(
        onComplete,
        reducedMotion ? 0 : Math.min(1400, Math.max(700, giftConfig.opening.transitionDurationMs))
      );
      return () => window.clearTimeout(timer);
    }
    return;
  }, [stage, onComplete]);

  useEffect(() => {
    if (stage !== 'blooming') {
      setReadyToReveal(false);
      return;
    }
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setReadyToReveal(true), reducedMotion ? 100 : 3200);
    return () => window.clearTimeout(timer);
  }, [stage]);

  const handleOpenEnvelope = () => {
    if (stage !== 'envelope') return;
    playSound(giftConfig.opening.optionalSound, 0.24);
    if (giftConfig.soundEffects.synth) playPaperCue();
    onPreloadRoom?.();
    setStage('opening');
  };

  const handleContinueToBloom = () => {
    if (stage !== 'letter') return;
    if (giftConfig.soundEffects.synth) playSoftTick();
    setStage('blooming');
  };

  const handleTouchBlossom = useCallback((index: number) => {
    if (giftConfig.soundEffects.synth) playSoftTick();
    setActiveWhisperIndex(index);
    setTouchedCount((c) => c + 1);
  }, []);

  const whispers = giftConfig.opening.bloomWhispers;
  const activeWhisper =
    activeWhisperIndex !== null ? whispers[activeWhisperIndex % whispers.length] : null;

  return (
    <section
      className={`floral-introduction floral-introduction--${stage} ${leaving ? 'floral-introduction--leaving' : ''}`}
      aria-label="Pembuka hadiah kecil"
    >
      {(stage === 'envelope' || stage === 'opening') && (
        <div className="envelope-cover">
          <div className="cover-grain" aria-hidden="true" />
          <div className="cover-topline">
            <span /> {giftConfig.opening.eyebrow} <span />
          </div>

          <button
            type="button"
            className="envelope-trigger"
            onClick={handleOpenEnvelope}
            disabled={stage === 'opening'}
            aria-label={giftConfig.opening.openLabel}
          >
            <div className="paper-envelope">
              <div className="envelope-back" />
              <div className="envelope-letter">
                <Flower2 size={24} strokeWidth={1.2} />
                <span>{giftConfig.opening.greeting}</span>
              </div>
              <div className="envelope-front" />
              <div className="envelope-flap" />
              <div className="envelope-seal">
                <Flower2 size={16} strokeWidth={1.35} />
              </div>
            </div>
            <div className="envelope-intro-copy">
              <span className="envelope-script">{giftConfig.opening.greeting}</span>
              <p>{giftConfig.opening.note}</p>
              <span className="envelope-tap-hint">
                {stage === 'opening' ? 'Membuka segel…' : giftConfig.opening.openLabel}
              </span>
            </div>
          </button>

          <div className="cover-footer">{giftConfig.signature}</div>
        </div>
      )}

      {(stage === 'letter' || stage === 'blooming' || stage === 'dissolving') && (
        <div className={`opening-letter-scene ${stage === 'letter' ? '' : 'is-blooming'}`} aria-label="Surat pembuka">
          <div className="opening-paper-grain" aria-hidden="true" />
          {stage !== 'letter' && giftConfig.opening.flowerAnimation && (
            <Suspense fallback={null}>
              <BloomingBotanicals dissolving={stage === 'dissolving'} onTouchBlossom={handleTouchBlossom} />
            </Suspense>
          )}
          <article className="opening-letter-card">
            <div className="letter-card-top">
              <span className="letter-card-dash" />
              <span>{giftConfig.opening.eyebrow}</span>
              <span className="letter-card-dash" />
            </div>
            <div className="letter-card-rule" />
            <p className="opening-letter-kicker">{giftConfig.opening.greeting}</p>
            <h1>{giftConfig.opening.letterTitle}</h1>

            <div className="opening-letter-copy">
              {giftConfig.opening.letterMessage.map((paragraph, index) => (
                <p key={index} style={{ animationDelay: `${0.35 + index * 0.45}s` }}>
                  {paragraph}
                </p>
              ))}
            </div>

            {stage === 'letter' && (
              <div className="opening-postscript-wrap">
                <button
                  type="button"
                  className={`opening-postscript-toggle ${postscriptOpen ? 'is-open' : ''}`}
                  onClick={() => {
                    if (giftConfig.soundEffects.synth) playPaperCue();
                    setPostscriptOpen((v) => !v);
                  }}
                >
                  <Sparkles size={13} />
                  <span>{postscriptOpen ? 'Tutup catatan kecil' : 'Ada catatan kecil di lipatan surat'}</span>
                </button>
                {postscriptOpen && (
                  <p className="opening-postscript-note" role="note">
                    {giftConfig.opening.envelopePostscript}
                  </p>
                )}
              </div>
            )}

            <div className="letter-card-signature">— {giftConfig.signature}</div>

            <div className="letter-actions">
              {stage === 'letter' ? (
                <button type="button" className="letter-bloom-button" onClick={handleContinueToBloom}>
                  <Flower2 size={15} />
                  <span>{giftConfig.opening.letterContinueLabel}</span>
                </button>
              ) : (
                <>
                  <p className={`bloom-whisper ${readyToReveal ? 'is-visible' : ''}`} aria-live="polite">
                    {activeWhisper || giftConfig.opening.flowerTitle}
                  </p>
                  <button
                    className={`enter-room-button ${readyToReveal ? 'is-visible' : ''}`}
                    type="button"
                    onClick={handleRevealRoom}
                    disabled={!readyToReveal || stage === 'dissolving'}
                  >
                    <span>{giftConfig.opening.enterLabel}</span>
                    <ArrowRight size={15} />
                  </button>
                </>
              )}
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
