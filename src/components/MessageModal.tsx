import { Gift, Heart, Mail, Sparkles, StickyNote } from 'lucide-react';
import ModalShell from './ModalShell';

export type MessageKind = 'surprise' | 'note' | 'gift' | 'hidden' | 'mirror';

type Props = { kind: MessageKind; message: string; onClose: () => void };

const COPY: Record<
  MessageKind,
  { title: string; eyebrow: string; signoff: string; footer: string; icon: typeof Gift; className: string }
> = {
  surprise: {
    title: 'Sedikit kejutan',
    eyebrow: 'KUBUAT KHUSUS UNTUKMU',
    signoff: 'dengan sayang, selalu',
    footer: 'Semoga ada hal baik yang menantimu hari ini.',
    icon: Gift,
    className: 'surprise-note',
  },
  note: {
    title: 'Catatan kecil untukmu',
    eyebrow: 'KUTINGGALKAN DI SINI UNTUKMU',
    signoff: '— dari aku yang peduli',
    footer: 'Semoga kamu selalu ingat.',
    icon: StickyNote,
    className: 'sticky-message',
  },
  gift: {
    title: 'Hadiah kecil di kasur',
    eyebrow: 'DISIMPAN DI ATAS SELIMUT',
    signoff: 'dibungkus pelan-pelan, untukmu',
    footer: 'Kotaknya boleh dibuka kapan saja, tidak harus sekarang.',
    icon: Gift,
    className: 'gift-note',
  },
  hidden: {
    title: 'Surat di laci',
    eyebrow: 'TIDAK PERNAH KUCERITAKAN',
    signoff: '— yang selalu kehilangan kata',
    footer: 'Simpan di tempat yang sama, ya.',
    icon: Mail,
    className: 'hidden-note',
  },
  mirror: {
    title: 'Cermin di dekat pintu',
    eyebrow: 'SEBELUM KAMU KELUAR',
    signoff: '— cermin yang selalu jujur',
    footer: 'Pintunya tidak dikunci.',
    icon: Sparkles,
    className: 'mirror-note',
  },
};

export default function MessageModal({ kind, message, onClose }: Props) {
  const copy = COPY[kind];
  const Icon = copy.icon;
  return (
    <ModalShell title={copy.title} eyebrow={copy.eyebrow} onClose={onClose} className="message-modal">
      <div className={`message-note ${copy.className}`}>
        <div className="message-icon">
          <Icon size={25} strokeWidth={1.2} />
        </div>
        <p>{message}</p>
        <div className="message-signoff">
          {copy.signoff} <Heart size={13} fill="currentColor" />
        </div>
      </div>
      <div className="message-footer">{copy.footer}</div>
    </ModalShell>
  );
}
