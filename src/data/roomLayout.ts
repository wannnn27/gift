/**
 * Geometry and content map for the explorable flat.
 *
 * The room is one continuous space: the tiled corner desk sits at the back,
 * four more vignettes wrap around it, and opening the front door leads out
 * onto the starlit night terrace.
 */

export type Vec3 = [number, number, number];

export const ROOM = {
  /** Side walls sit at x = ±halfWidth. */
  halfWidth: 4.1,
  /** The two 45° tiled walls meet the side walls here. */
  joinZ: 2.0,
  /** Back apex of the tiled corner. */
  apexZ: -2.1,
  /** Front wall of the flat (door + bed). */
  frontZ: 7.6,
  wallBottom: -0.1,
  wallTop: 4.8,
  ceilingY: 4.82,
  window: { z0: 3.0, z1: 5.2, y0: 1.3, y1: 3.0 },
  door: { x0: -3.4, x1: -2.3, height: 2.35 },
} as const;

export type RoomZoneId = 'meja' | 'jendela' | 'rak' | 'kasur' | 'pintu';
export type SkyMode = 'dusk' | 'night' | 'dawn';

export type RoomZone = {
  id: RoomZoneId;
  order: number;
  label: string;
  kicker: string;
  description: string;
  camera: { position: Vec3; look: Vec3; fov: number };
  /** Where the zone sits on the floor plan (room x / z). */
  mapPoint: [number, number];
};

export const ROOM_ZONES: RoomZone[] = [
  {
    id: 'meja',
    order: 0,
    label: 'Meja Sudut',
    kicker: 'BAB I · TEMPAT KENANGAN DISIMPAN',
    description: 'Meja di sudut ini menyimpan foto, surat, kaset, dan secangkir teh yang masih hangat.',
    camera: { position: [0, 3.02, 4.95], look: [0, 1.05, -0.9], fov: 46 },
    mapPoint: [0, 0.3],
  },
  {
    id: 'jendela',
    order: 1,
    label: 'Jendela Senja',
    kicker: 'BAB II · TEMPAT MELIHAT LANGIT',
    description: 'Tirai lembut, tanaman yang menunggu disiram, dan langit yang berganti dari senja ke fajar.',
    camera: { position: [-0.85, 1.92, 4.1], look: [-4.1, 1.92, 4.1], fov: 46 },
    mapPoint: [-3.5, 4.1],
  },
  {
    id: 'rak',
    order: 2,
    label: 'Rak & Laci',
    kicker: 'BAB III · TEMPAT CERITA DISUSUN',
    description: 'Buku-buku, bola dunia, kotak musik, radio tua, dan satu laci yang menyimpan rahasia.',
    camera: { position: [0.85, 1.9, 4.15], look: [4.1, 1.62, 4.15], fov: 46 },
    mapPoint: [3.5, 4.15],
  },
  {
    id: 'kasur',
    order: 3,
    label: 'Kasur Hangat',
    kicker: 'BAB IV · TEMPAT BERISTIRAHAT',
    description: 'Selimut yang masih hangat, lampu tidur, boneka kelinci, dan kotak pita di atas seprai.',
    camera: { position: [0.55, 2.42, 3.82], look: [0.55, 1.02, 7.05], fov: 48 },
    mapPoint: [0.6, 6.55],
  },
  {
    id: 'pintu',
    order: 4,
    label: 'Pintu Depan',
    kicker: 'BAB V · JALAN MENUJU TERAS MALAM',
    description: 'Kunci di atas meja, cermin kecil, dan pintu yang membuka langit malam berbintang.',
    camera: { position: [-1.95, 1.78, 5.42], look: [-2.85, 1.42, 7.55], fov: 48 },
    mapPoint: [-2.85, 6.95],
  },
];

export const ZONE_ORDER: RoomZoneId[] = ROOM_ZONES.map((zone) => zone.id);

export function getZone(id: RoomZoneId): RoomZone {
  return ROOM_ZONES.find((zone) => zone.id === id) ?? ROOM_ZONES[0];
}

export function zoneByOffset(current: RoomZoneId, offset: number): RoomZoneId {
  const index = ZONE_ORDER.indexOf(current);
  const next = (index + offset + ZONE_ORDER.length) % ZONE_ORDER.length;
  return ZONE_ORDER[next];
}

export type MomentId =
  | 'desk-lamp'
  | 'desk-gallery'
  | 'desk-book'
  | 'desk-letter'
  | 'desk-note'
  | 'desk-cake'
  | 'desk-cassette'
  | 'desk-tea'
  | 'desk-handheld'
  | 'window-curtain'
  | 'window-sky'
  | 'window-plant'
  | 'window-seat'
  | 'shelf-drawer'
  | 'shelf-letter'
  | 'shelf-musicbox'
  | 'shelf-radio'
  | 'shelf-globe'
  | 'bed-lamp'
  | 'bed-gift'
  | 'bed-bunny'
  | 'door-keys'
  | 'door-mirror'
  | 'door-farewell';

export type Moment = {
  id: MomentId;
  zone: RoomZoneId;
  label: string;
  note: string;
  hint: string;
};

export const MOMENTS: Moment[] = [
  {
    id: 'desk-lamp',
    zone: 'meja',
    label: 'Lampu meja',
    note: 'Lampu hangatnya masih menyala, seperti malam-malam lain saat kita belum ingin tidur.',
    hint: 'Sentuh lilin kuning di meja.',
  },
  {
    id: 'desk-gallery',
    zone: 'meja',
    label: 'Foto di dinding',
    note: 'Foto-foto kecil yang kita tempel tanpa rapi, dan justru itu yang membuatnya terasa rumah.',
    hint: 'Klik salah satu polaroid atau bingkai foto.',
  },
  {
    id: 'desk-book',
    zone: 'meja',
    label: 'Album kenangan',
    note: 'Halaman album yang menunggu untuk dibuka lagi, lengkap dengan catatan di pinggirnya.',
    hint: 'Kotak kenangan pastel di sisi kiri meja.',
  },
  {
    id: 'desk-letter',
    zone: 'meja',
    label: 'Surat panjang',
    note: 'Beberapa paragraf yang kutulis diam-diam, tentang hal-hal yang lebih mudah dituliskan.',
    hint: 'Buku catatan hitam-putih di meja.',
  },
  {
    id: 'desk-note',
    zone: 'meja',
    label: 'Catatan tempel',
    note: 'Pengingat kecil yang sengaja kutinggalkan supaya kamu tidak lupa istirahat.',
    hint: 'Kertas kuning kecil di dekat buku.',
  },
  {
    id: 'desk-cake',
    zone: 'meja',
    label: 'Kue di bawah tudung',
    note: 'Ada pesan manis yang menunggu di bawah tudung kaca.',
    hint: 'Tudung kaca di sisi kanan meja.',
  },
  {
    id: 'desk-cassette',
    zone: 'meja',
    label: 'Kaset kenangan',
    note: 'Suara dan gambar yang bisa diputar ulang kapan saja lewat pemutar di tengah meja.',
    hint: 'Seret atau klik kaset ke pemutar portabel.',
  },
  {
    id: 'desk-tea',
    zone: 'meja',
    label: 'Cangkir teh hangat',
    note: 'Uap tipisnya naik pelan—pengingat untuk duduk sebentar dan bernapas.',
    hint: 'Sentuh cangkir teh gelap di sisi kanan meja.',
  },
  {
    id: 'desk-handheld',
    zone: 'meja',
    label: 'Konsol genggam retro',
    note: 'Bukan tentang menang atau kalah, tapi tentang siapa yang tertawa paling dulu.',
    hint: 'Klik konsol mungil merah muda di depan meja.',
  },
  {
    id: 'window-curtain',
    zone: 'jendela',
    label: 'Tirai jendela',
    note: 'Tirai yang kubuka supaya cahaya senja masuk, dan kututup lagi kalau kamu ingin sembunyi.',
    hint: 'Klik tirai di kiri atau kanan jendela.',
  },
  {
    id: 'window-sky',
    zone: 'jendela',
    label: 'Langit berganti',
    note: 'Langit yang berubah dari senja ke malam berbintang hingga fajar tanpa terburu-buru.',
    hint: 'Ketuk kaca jendela untuk mengganti langit.',
  },
  {
    id: 'window-plant',
    zone: 'jendela',
    label: 'Tanaman di ambang',
    note: 'Tanaman kecil yang tumbuh dan berbunga karena dirawat, bukan karena kebetulan.',
    hint: 'Siram tanaman di ambang jendela.',
  },
  {
    id: 'window-seat',
    zone: 'jendela',
    label: 'Bangku jendela',
    note: 'Bantal empuk dan selimut terlipat tempat kita sering menebak warna langit.',
    hint: 'Sentuh bantal di bangku jendela.',
  },
  {
    id: 'shelf-drawer',
    zone: 'rak',
    label: 'Laci rahasia',
    note: 'Laci yang isinya tidak pernah kuceritakan kalau kamu tidak bertanya.',
    hint: 'Tarik laci kiri di bawah rak.',
  },
  {
    id: 'shelf-letter',
    zone: 'rak',
    label: 'Surat di laci',
    note: 'Selembar kertas terlipat yang kubuat karena tidak berani mengatakannya langsung.',
    hint: 'Setelah laci terbuka, ambil kertas di dalamnya.',
  },
  {
    id: 'shelf-musicbox',
    zone: 'rak',
    label: 'Kotak musik',
    note: 'Nada kecil yang selalu sama, tapi tidak pernah terasa membosankan.',
    hint: 'Putar kotak kayu di atas laci.',
  },
  {
    id: 'shelf-radio',
    zone: 'rak',
    label: 'Radio tua',
    note: 'Radio yang selalu disetel ke lagu yang sama, karena kita suka mengulang hal baik.',
    hint: 'Nyalakan radio di rak tengah.',
  },
  {
    id: 'shelf-globe',
    zone: 'rak',
    label: 'Bola dunia kecil',
    note: 'Satu putaran kecil untuk setiap tempat yang suatu hari ingin kita datangi.',
    hint: 'Sentuh bola dunia di rak paling atas.',
  },
  {
    id: 'bed-lamp',
    zone: 'kasur',
    label: 'Lampu tidur',
    note: 'Cahaya kecil sebelum tidur, yang selalu dinyalakan kalau kita masih ingin mengobrol.',
    hint: 'Lampu di meja samping kasur.',
  },
  {
    id: 'bed-gift',
    zone: 'kasur',
    label: 'Kotak hadiah',
    note: 'Hadiah kecil yang disimpan di atas selimut, bukan karena lupa dibuka.',
    hint: 'Kotak pita di atas kasur.',
  },
  {
    id: 'bed-bunny',
    zone: 'kasur',
    label: 'Kelinci penjaga kasur',
    note: 'Boneka lembut yang selalu mengingatkanmu untuk tidur cukup malam ini.',
    hint: 'Sentuh boneka kelinci di dekat bantal.',
  },
  {
    id: 'door-keys',
    zone: 'pintu',
    label: 'Kunci di meja',
    note: 'Kunci yang selalu kita taruh di tempat yang sama, supaya tidak ada yang pulang tanpa bisa masuk.',
    hint: 'Kunci di dekat mangkuk keramik pintu.',
  },
  {
    id: 'door-mirror',
    zone: 'pintu',
    label: 'Cermin kecil',
    note: 'Cermin yang selalu bilang hal baik sebelum kamu keluar rumah.',
    hint: 'Cermin bulat di atas meja kunci.',
  },
  {
    id: 'door-farewell',
    zone: 'pintu',
    label: 'Teras malam',
    note: 'Pintu yang membuka langit malam berbintang, kapan pun kamu siap melangkah keluar.',
    hint: 'Buka pintu depan untuk melangkah ke teras malam.',
  },
];

export const MOMENTS_BY_ZONE: Record<RoomZoneId, Moment[]> = {
  meja: MOMENTS.filter((moment) => moment.zone === 'meja'),
  jendela: MOMENTS.filter((moment) => moment.zone === 'jendela'),
  rak: MOMENTS.filter((moment) => moment.zone === 'rak'),
  kasur: MOMENTS.filter((moment) => moment.zone === 'kasur'),
  pintu: MOMENTS.filter((moment) => moment.zone === 'pintu'),
};

const MOMENT_LOOKUP = new Map(MOMENTS.map((moment) => [moment.id, moment]));

export function getMoment(id: MomentId): Moment | undefined {
  return MOMENT_LOOKUP.get(id);
}

export type RoomVisualState = {
  curtainOpen: boolean;
  skyMode: SkyMode;
  windowNight: boolean;
  plantWatered: boolean;
  drawerOpen: boolean;
  musicBoxOpen: boolean;
  bedLampOn: boolean;
  giftOpen: boolean;
  doorOpen: boolean;
  keysTaken: boolean;
  radioOn: boolean;
  lampOn: boolean;
  teaSteaming: boolean;
  handheldLit: boolean;
  globeSpinToken: number;
  bunnyHopToken: number;
};
