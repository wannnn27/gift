import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

type Props = {
  title: string;
  eyebrow?: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
};

export default function ModalShell({ title, eyebrow, onClose, children, className = '' }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'Tab') {
        const dialog = document.querySelector('.modal-panel');
        if (!dialog) return;
        const focusables = Array.from(dialog.querySelectorAll<HTMLElement>('button, a, input, textarea, [tabindex]:not([tabindex="-1"])')).filter(el => !el.hasAttribute('disabled'));
        if (!focusables.length) return;
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('modal-open');
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('modal-open');
      previous?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section
        className={`modal-panel ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onPointerMove={event => {
          if (event.pointerType !== 'mouse') return;
          const panel = event.currentTarget;
          const box = panel.getBoundingClientRect();
          panel.style.setProperty('--tilt-y', `${((event.clientX - box.left) / box.width - 0.5) * 3}deg`);
          panel.style.setProperty('--tilt-x', `${(0.5 - (event.clientY - box.top) / box.height) * 3}deg`);
        }}
        onPointerLeave={event => {
          event.currentTarget.style.removeProperty('--tilt-x');
          event.currentTarget.style.removeProperty('--tilt-y');
        }}
      >
        <header className="modal-heading">
          <div>
            {eyebrow && <div className="modal-eyebrow">{eyebrow}</div>}
            <h2>{title}</h2>
          </div>
          <button ref={closeRef} className="close-button" onClick={onClose} aria-label="Tutup dialog"><X size={18} /></button>
        </header>
        {children}
      </section>
    </div>
  );
}
