import { useEffect, useRef, useState } from 'react';
import giftConfig, { type BuddyAction } from '../data/giftConfig';
import { buddyBus } from '../walk/walkStore';

type Line = { from: 'kiko' | 'you'; text: string };

const pick = (value: string | string[]) => (Array.isArray(value) ? value[Math.floor(Math.random() * value.length)] : value);
const normalise = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

type Props = {
  walking: boolean;
  following: boolean;
  onAction: (action: BuddyAction) => void;
  onClose: () => void;
};

/** A small chat sheet: quick replies for taps, free text for talkers, and Kiko can act on the room. */
export default function BuddyChat({ walking, following, onAction, onClose }: Props) {
  const { name, role, intro, quickReplies, keywords, fallback } = giftConfig.buddy;
  const [lines, setLines] = useState<Line[]>([{ from: 'kiko', text: intro }]);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const logRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const speak = (ms: number) => {
    buddyBus.speakUntil = performance.now() + ms;
  };

  useEffect(() => {
    buddyBus.chatOpen = true;
    speak(1400);
    const pending = timers.current;
    return () => {
      buddyBus.chatOpen = false;
      buddyBus.speakUntil = 0;
      pending.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [lines, typing]);

  const answer = (text: string, action?: BuddyAction) => {
    setTyping(true);
    const delay = 520 + Math.min(700, text.length * 8);
    timers.current.push(
      window.setTimeout(() => {
        setTyping(false);
        setLines((current) => [...current, { from: 'kiko', text }]);
        speak(Math.min(3200, 700 + text.length * 38));
        buddyBus.cheer += 1;
        if (action) timers.current.push(window.setTimeout(() => onAction(action), 450));
      }, delay)
    );
  };

  const send = (label: string, reply: string | string[], action?: BuddyAction) => {
    if (typing) return;
    setLines((current) => [...current, { from: 'you', text: label }]);
    let resolved = action;
    if (action === 'follow' && following) resolved = 'stopFollow';
    answer(pick(reply), resolved);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || typing) return;
    setDraft('');
    const clean = normalise(text);
    // Prefer a request Kiko can act on over a plain greeting in the same sentence.
    const hits = keywords.filter((group) => group.match.some((word) => clean.includes(word)));
    const hit = hits.find((group) => group.action) ?? hits[0];
    send(text, hit ? hit.reply : fallback, hit?.action);
    inputRef.current?.focus();
  };

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [onClose]);

  return (
    <section className="buddy-chat" role="dialog" aria-label={`Ngobrol dengan ${name}`}>
      <header>
        <span className="buddy-avatar" aria-hidden="true">
          <i />
        </span>
        <div>
          <strong>{name}</strong>
          <small>{role}</small>
        </div>
        <button type="button" onClick={onClose} aria-label="Tutup obrolan">
          ×
        </button>
      </header>

      <div className="buddy-log" ref={logRef} aria-live="polite">
        {lines.map((line, index) => (
          <p key={index} className={`buddy-line buddy-line--${line.from}`}>
            {line.text}
          </p>
        ))}
        {typing && (
          <p className="buddy-line buddy-line--kiko buddy-typing" aria-label={`${name} sedang mengetik`}>
            <span />
            <span />
            <span />
          </p>
        )}
      </div>

      <div className="buddy-quick">
        {quickReplies
          .filter((item) => walking || item.action !== 'follow')
          .map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={typing}
              onClick={() => send(item.action === 'follow' && following ? 'Cukup, tunggu di sini' : item.label, item.reply, item.action)}
            >
              {item.action === 'follow' && following ? 'Cukup, tunggu di sini' : item.label}
            </button>
          ))}
      </div>

      <form onSubmit={submit}>
        <input
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={`Ketik sesuatu untuk ${name}…`}
          maxLength={120}
          autoComplete="off"
          aria-label="Pesan"
        />
        <button type="submit" disabled={!draft.trim() || typing}>
          Kirim
        </button>
      </form>
    </section>
  );
}
