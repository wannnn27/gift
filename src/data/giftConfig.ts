export type MemoryPhoto = {
  src: string;
  caption: string;
  date?: string;
  story?: string;
};

export type MemoryCassette = {
  id: string;
  title: string;
  label: string;
  type: 'video' | 'image';
  src: string;
  cover?: string;
  date?: string;
  description: string;
};

export type PersonalNote = {
  id: string;
  title: string;
  body: string;
  date: string;
  updatedAt: number;
};

export type BuddyAction =
  | 'playCassette'
  | 'toggleLamp'
  | 'openBook'
  | 'openTea'
  | 'openLetter'
  | 'follow'
  | 'stopFollow'
  | 'highFive';

export type BuddyReply = { label: string; reply: string | string[]; action?: BuddyAction };
export type BuddyKeyword = { match: string[]; reply: string | string[]; action?: BuddyAction };

export type TerraceStar = {
  id: string;
  x: number;
  y: number;
  label: string;
  wish: string;
};

export const giftConfig = {
  title: 'Sudut Kecil Kita',
  intro: 'Beberapa kenangan sederhana yang selalu terasa dekat.',
  signature: 'disimpan dengan sayang',
  opening: {
    eyebrow: 'SEBUAH KENANGAN KECIL UNTUKMU',
    greeting: 'untuk kamu',
    note: 'Ada hal-hal manis yang lebih baik dibuka pelan-pelan.',
    openLabel: 'Buka amplop',
    letterTitle: 'Sebelum kamu melangkah masuk',
    letterMessage: [
      'Aku menyiapkan sudut kecil ini bukan sebagai tempat yang megah, melainkan ruang sunyi tempat hal-hal sederhana kita bisa tinggal lebih lama.',
      'Sentuh benda-benda di dalamnya pelan-pelan—dari secangkir teh di meja, jendela yang menghadap senja, hingga pintu depan yang selalu terbuka.',
    ],
    envelopePostscript: 'P.S. Ada selembar surat kecil yang kusembunyikan di laci rak sebelah kanan.',
    letterContinueLabel: 'Lihat bunganya mekar',
    flowerEyebrow: 'AMBANG SEBELUM MASUK',
    flowerTitle: 'Sentuh kelopaknya, lalu melangkahlah masuk saat kamu siap.',
    bloomWhispers: [
      'Hal-hal kecil tumbuh paling indah saat diperhatikan pelan-pelan.',
      'Setiap kenangan di ruang ini menunggu untuk ditemukan kembali.',
      'Pintunya tidak jauh lagi—mari masuk ke sudut kecil kita.',
    ],
    enterLabel: 'Masuk ke sudut kita',
    flowerAnimation: true,
    transitionDurationMs: 950,
    optionalSound: '',
  },
  room: {
    ambientLighting: true,
    lampEnabled: true,
    hiddenNote:
      'Aku menaruh surat ini di laci karena kalau mengatakannya langsung, aku selalu kehilangan kata. Yang ingin kusampaikan sederhana: terima kasih sudah tinggal sedikit lebih lama di hidupku. Rumah ini terasa berbeda sejak kamu sering mampir.',
    giftMessage:
      'Kotak ini bukan tentang isinya. Aku ingin kamu punya satu hal kecil yang bisa dibuka lagi kapan pun harimu terasa panjang.',
    mirrorMessage:
      'Cermin ini selalu bilang hal yang sama: kamu terlihat baik-baik saja, dan itu sudah cukup. Kalau hari ini berat, kamu tetap boleh pulang ke sini.',
    teaMessage:
      'Teh hangatnya baru saja dituang—aroma melati dan sore yang tenang. Ambil jeda sebentar sebelum melanjutkan perjalananmu di kamar ini.',
    handheldMessage:
      'Player 1 & Player 2. Kita tidak pernah mengejar skor tertinggi—yang paling seru selalu tawa kecil di sela-sela babak yang kalah.',
    windowSeatMessage:
      'Di bangku jendela ini, kita sering diam lebih lama dari biasanya—hanya menebak warna langit sebelum lampu-lampu jalan menyala.',
    globeMessage:
      'Bola dunia kecil di rak atas. Masih banyak titik yang belum kita datangi, dan aku senang membayangkan satu per satu bersamamu.',
    bunnyMessage:
      'Penjaga kasur paling setia. Katanya, tidak apa-apa beristirahat lebih awal kalau hari ini terasa cukup panjang.',
    farewell: {
      eyebrow: 'TERAS MALAM · SATU HAL TERAKHIR',
      title: 'Pintu ini selalu terbuka',
      paragraphs: [
        'Terima kasih sudah berjalan pelan-pelan di sudut kecil ini. Kamarnya memang tidak besar, tapi cukup untuk menyimpan hal-hal yang tidak ingin kulupakan.',
        'Kalau nanti kamu lupa bagaimana rasanya hari-hari baik kita, buka lagi pintunya. Lampunya masih bisa dinyalakan, tirai masih bisa dibuka, dan langit di jendela masih bisa berganti.',
        'Yang kutitipkan bukan benda, tapi kebiasaan kecil: pulang, beristirahat, dan percaya bahwa ada seseorang yang menunggu.',
      ],
      signoff: 'dari aku, yang menyimpan semuanya di sini',
      replayLabel: 'Ulangi cerita dari amplop',
      closeLabel: 'Kembali ke kamar',
    },
    terrace: {
      eyebrow: 'DI BAWAH LANGIT MALAM',
      title: 'Teras Kenangan',
      subtitle: 'Sentuh bintang-bintang di langit untuk membaca harapan kecil, atau lepaskan lenteramu sendiri.',
      defaultWish: 'Semoga hari-hari kita selalu punya ruang untuk tawa yang sederhana.',
      stars: [
        {
          id: 'star-1',
          x: 18,
          y: 26,
          label: 'Bintang Sore',
          wish: 'Untuk setiap sore yang kita habiskan tanpa terburu-buru.',
        },
        {
          id: 'star-2',
          x: 34,
          y: 18,
          label: 'Cahaya Lilin',
          wish: 'Semoga selalu ada cahaya hangat yang menyambutmu pulang.',
        },
        {
          id: 'star-3',
          x: 52,
          y: 22,
          label: 'Nada Kecil',
          wish: 'Lagu-lagu yang membuat jarak terasa jauh lebih dekat.',
        },
        {
          id: 'star-4',
          x: 70,
          y: 16,
          label: 'Titik Baru',
          wish: 'Masih banyak tempat dan cerita baru yang menunggu kita.',
        },
        {
          id: 'star-5',
          x: 84,
          y: 30,
          label: 'Rumah Kita',
          wish: 'Di mana pun kamu berada, kamu selalu punya tempat untuk kembali.',
        },
      ] as TerraceStar[],
    },
  },
  buddy: {
    name: 'Kiko',
    role: 'penjaga kamar yang suka ngemil',
    intro: 'Halo! Aku Kiko, teman satu kamar yang selalu bangun lebih dulu. Mau ngobrol, atau kubantu puter kaset?',
    greetings: [
      'Hai hai! Akhirnya ada tamu!',
      'Eh, kamu! Sini, sini!',
      'Aku nungguin kamu dari tadi, lho.',
    ],
    ideas: [
      'Coba seret kaset ke pemutar DVD, deh!',
      'Album di meja itu fotonya bagus-bagus.',
      'Tehnya masih hangat, kayaknya.',
      'Klik aku kalau mau ngobrol!',
      'Hmm, aku lapar... eh, kamu juga?',
    ],
    quickReplies: [
      { label: 'Kamu siapa?', reply: ['Aku Kiko! Tugasku: jagain kamar, ngabisin biskuit, dan bikin kamu senyum.', 'Resminya penjaga kamar. Tidak resminya, tukang usil.'] },
      { label: 'Putarkan kaset dong', reply: 'Siap! Lihat ya, kasetnya kumasukkan pelan-pelan.', action: 'playCassette' },
      { label: 'Nyalakan lampu', reply: 'Klik! Hangat, kan? Kamar ini paling cantik kalau lampunya redup.', action: 'toggleLamp' },
      { label: 'Buka albumnya', reply: 'Ayo lihat! Awas, nanti kamu senyum sendiri.', action: 'openBook' },
      { label: 'Ikut aku jalan-jalan', reply: 'Asyik! Aku ikut di belakangmu. Kalau capek, bilang saja.', action: 'follow' },
      { label: 'Tos dulu!', reply: 'TOS! Yeay!', action: 'highFive' },
    ] as BuddyReply[],
    keywords: [
      { match: ['halo', 'hai', 'hei', 'hello', 'pagi', 'siang', 'sore', 'malam'], reply: ['Halo juga! Senang kamu mampir.', 'Hai! Kamu datang di waktu yang pas.'] },
      { match: ['nama', 'siapa'], reply: 'Namaku Kiko. Kamu boleh panggil aku apa saja, asal bukan "si kecil".' },
      { match: ['kaset', 'putar', 'musik', 'lagu'], reply: 'Oke, kuputar kasetnya!', action: 'playCassette' },
      { match: ['lampu', 'gelap', 'terang'], reply: 'Siap, kuurus lampunya.', action: 'toggleLamp' },
      { match: ['album', 'foto', 'buku'], reply: 'Kubukakan albumnya, ya.', action: 'openBook' },
      { match: ['teh', 'minum', 'haus'], reply: 'Teh melati, baru dituang. Hati-hati, masih panas!', action: 'openTea' },
      { match: ['surat'], reply: 'Ada surat kecil di meja. Kubacakan?', action: 'openLetter' },
      { match: ['ikut', 'jalan', 'temani'], reply: 'Yuk! Aku ikut.', action: 'follow' },
      { match: ['diam', 'stop', 'tunggu', 'jangan ikut'], reply: 'Oke, aku tunggu di sini.', action: 'stopFollow' },
      { match: ['tos', 'high five', 'toss'], reply: 'TOS!', action: 'highFive' },
      { match: ['makan', 'lapar', 'biskuit', 'kue'], reply: ['Ada biskuit di meja kanan. Aku sudah makan dua, jangan bilang siapa-siapa.', 'Kuenya cantik banget, ya. Sayang kalau dimakan... tapi enak.'] },
      { match: ['capek', 'lelah', 'sedih', 'bete'], reply: ['Duduk dulu, tarik napas pelan-pelan. Aku di sini, kok.', 'Hari yang panjang, ya? Istirahat dulu, nggak apa-apa.'] },
      { match: ['lucu', 'imut', 'gemes', 'keren'], reply: 'Hehe, makasih! Aku memang dirancang lucu. Kamu juga!' },
      { match: ['terima kasih', 'makasih', 'thanks', 'thx'], reply: 'Sama-sama! Kapan pun kamu butuh teman ngobrol.' },
      { match: ['bye', 'dadah', 'pergi', 'sampai jumpa'], reply: 'Dadah! Aku jaga kamarnya sampai kamu balik.' },
    ] as BuddyKeyword[],
    fallback: [
      'Hmm, aku kurang paham. Tapi aku suka dengerin, lanjutkan!',
      'Wah, menarik. Coba tanya soal kaset, lampu, atau album.',
      'Aku cuma tahu soal kamar ini. Tanya yang itu aja, ya.',
    ],
  },
  audio: {
    src: '/assets/audio/a-little-tune.wav',
    title: 'A Little Tune',
    artist: 'Sebuah lagu untuk menemani',
    loop: true,
  },
  gallery: {
    autoPlay: true,
    interval: 5200,
    photos: [
      {
        src: '/assets/images/memory-01.jpg',
        caption: 'Teduhnya hari itu',
        date: 'Satu sore di luar',
        story: 'Langkah santai tanpa melihat jam, hanya menikmati udara sore.',
      },
      {
        src: '/assets/images/memory-02.jpg',
        caption: 'Warna-warni yang kita temui',
        date: 'Jalan-jalan bersama',
        story: 'Sudut jalan yang penuh warna, berhenti sebentar hanya untuk memotretnya.',
      },
      {
        src: '/assets/images/memory-03.jpg',
        caption: 'Senyum yang selalu kuingat',
        date: 'Foto berdua',
        story: 'Momen sederhana yang entah kenapa selalu berhasil membuat hari membaik.',
      },
      {
        src: '/assets/images/memory-04.jpg',
        caption: 'Satu pose, banyak cerita',
        date: 'Foto berdua',
        story: 'Tawa kecil tepat sebelum tombol kamera ditekan.',
      },
      {
        src: '/assets/images/memory-05.jpg',
        caption: 'Kompak sedikit',
        date: 'Foto berdua',
        story: 'Tidak perlu direncanakan, selalu ada cara untuk terlihat serasi.',
      },
      {
        src: '/assets/images/memory-06.jpg',
        caption: 'Duduk sejenak di taman',
        date: 'Sore yang tenang',
        story: 'Bangku taman, bayangan pepohonan, dan obrolan yang mengalir begitu saja.',
      },
      {
        src: '/assets/images/memory-07.jpg',
        caption: 'Senyum yang tertangkap kamera',
        date: 'Hari yang baik',
        story: 'Salah satu bingkai favorit yang selalu pantas diletakkan di atas meja.',
      },
    ] as MemoryPhoto[],
  },
  book: {
    title: 'Kenangan Kecil Kita',
    subtitle: 'Beberapa momen yang kusimpan baik-baik',
    dedication: 'Untuk setiap hari yang terasa lebih baik karena ada kamu.',
    coverColor: '#633c3e',
    photoPages: [] as MemoryPhoto[],
    cassettes: [
      {
        id: 'memory-01',
        title: 'Sore di Taman',
        label: 'KENANGAN 01',
        type: 'image',
        src: '/assets/images/memory-01.jpg',
        cover: '/assets/images/memory-01.jpg',
        date: 'Bab I',
        description: 'Hari biasa yang rasanya ingin kusimpan lebih lama.',
      },
      {
        id: 'memory-02',
        title: 'Warna Hari Itu',
        label: 'KENANGAN 02',
        type: 'image',
        src: '/assets/images/memory-02.jpg',
        cover: '/assets/images/memory-02.jpg',
        date: 'Bab II',
        description: 'Satu perjalanan kecil, dengan cerita yang masih terasa dekat.',
      },
      {
        id: 'memory-03',
        title: 'Duduk Sejenak',
        label: 'KENANGAN 03',
        type: 'image',
        src: '/assets/images/memory-06.jpg',
        cover: '/assets/images/memory-06.jpg',
        date: 'Bab III',
        description: 'Sore tenang di taman yang ingin kuputar berulang kali.',
      },
    ] as MemoryCassette[],
    introduction: 'Saat dijalani, semuanya terasa sederhana. Sekarang, justru momen-momen itu yang paling ingin kuulang.',
    closing: 'Kalau hari terus berjalan, semoga halaman ini mengingatkan kita pada hal-hal baik yang pernah kita bagi.',
    noteStorageKey: 'digital-gift-personal-notes-v1',
  },
  letter: {
    title: 'Surat kecil dariku',
    eyebrow: 'ADA YANG LEBIH MUDAH KUTULISKAN',
    paragraphs: [
      'Ada hal-hal kecil yang mungkin terlihat sederhana, tetapi diam-diam menjadi bagian paling hangat dari hari-hari kita. Tawa yang datang tiba-tiba, obrolan yang tidak terasa waktunya, dan momen biasa yang ternyata ingin kita simpan lebih lama.',
      'Aku tidak tahu bagaimana cara paling sempurna untuk merangkai semuanya menjadi kata-kata. Yang aku tahu, beberapa kehadiran membuat dunia terasa sedikit lebih tenang. Terima kasih untuk setiap cerita, jeda, dan hal kecil yang pernah dibagikan.',
      'Semoga saat hari terasa ramai, kamu selalu punya tempat untuk pulang dan mengingat bahwa ada banyak hal baik yang layak dirayakan. Tidak harus selalu besar. Kadang cukup secangkir minuman hangat, lagu yang tepat, dan seseorang yang membuatmu merasa dimengerti.',
    ],
    closingMessage: 'Terima kasih sudah menjadi bagian baik dari cerita ini.',
    scrollSpeed: 22,
  },
  soundEffects: {
    enabled: false,
    synth: true,
    pageTurn: '',
    letterOpen: '',
    cassetteInsert: '',
  },
  surpriseMessage: 'Aku senang menjalani hari-hari biasa bersamamu. Entah kenapa, semuanya terasa lebih ringan.',
  stickyNoteMessage: 'Jangan lupa istirahat, ya. Aku ingin kamu selalu punya waktu untuk menjaga dirimu sendiri.',
  theme: {
    background: '#1d1815',
    walnut: '#68452f',
    paper: '#f5efe2',
    olive: '#244c33',
    amber: '#efbf72',
    burgundy: '#633c3e',
  },
};

export default giftConfig;
