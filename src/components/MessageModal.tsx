import { Armchair, Coffee, Gamepad2, Gift, Globe2, Heart, Mail, Rabbit, Sparkles, StickyNote } from 'lucide-react';
import ModalShell from './ModalShell';

export type MessageKind =
  | 'surprise'
  | 'note'
  | 'gift'
  | 'hidden'
  | 'mirror'
  | 'tea'
  | 'handheld'
  | 'windowSeat'
  | 'globe'
  | 'bunny';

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
  tea: {
    title: 'Secangkir teh',
    eyebrow: 'MASIH HANGAT',
    signoff: '— diseduh pelan untukmu',
    footer: 'Minum dulu, ceritanya tidak ke mana-mana.',
    icon: Coffee,
    className: 'tea-note',
  },
  handheld: {
    title: 'Konsol genggam',
    eyebrow: 'PLAYER 1 DAN PLAYER 2',
    signoff: '— teman mainmu',
    footer: 'Tombol ulang selalu tersedia.',
    icon: Gamepad2,
    className: 'handheld-note',
  },
  windowSeat: {
    title: 'Bangku jendela',
    eyebrow: 'DUDUK SEBENTAR',
    signoff: '— dari sebelah kursimu',
    footer: 'Langitnya bisa ditunggu.',
    icon: Armchair,
    className: 'window-note',
  },
  globe: {
    title: 'Bola dunia',
    eyebrow: 'TEMPAT BERIKUTNYA',
    signoff: '— teman perjalananmu',
    footer: 'Putar lagi kapan saja.',
    icon: Globe2,
    className: 'globe-note',
  },
  bunny: {
    title: 'Kelinci penjaga',
    eyebrow: 'PESAN DARI KASUR',
    signoff: '— si penjaga selimut',
    footer: 'Selamat beristirahat.',
    icon: Rabbit,
    className: 'bunny-note',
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
