# Panduan Digital Gift

Digital Gift adalah pengalaman kenangan interaktif dalam sebuah kamar 3D. Alurnya dimulai dari amplop, surat pembuka, bunga yang bermekaran, lalu kamera masuk ke kamar. Di atas meja terdapat buku scrapbook 3D: halaman kiri berisi foto, halaman kanan berisi kaset 3D. Kaset dapat diseret ke layar CRT untuk memutar foto atau video. Buku juga dapat dibuka ke mode membaca, dan pengunjung dapat menulis catatan yang disimpan di browser.

## 1. Menjalankan proyek

Pastikan Node.js 20+ dan npm 10+ tersedia. Dari folder proyek, jalankan:

```bash
npm install
npm run dev
```

Buka alamat lokal yang ditampilkan Vite. Untuk membuat versi produksi:

```bash
npm run build
npm run preview
```

## 2. Mengatur surat pembuka dan bunga

Buka `src/data/giftConfig.ts`, lalu edit bagian `opening`:

- `greeting`, `note`, `openLabel`: teks pada amplop.
- `letterTitle`, `letterMessage`: judul dan paragraf surat pembuka.
- `letterContinueLabel`: tombol menuju tahap bunga.
- `flowerImage`, `flowerEyebrow`, `flowerTitle`: gambar dan tulisan pada pembuka bunga.
- `enterLabel`: label tombol untuk masuk ke kamar.
- `flowerAnimation`: nyalakan/matikan bunga 3D yang tumbuh di sekitar surat.
- `transitionDurationMs`: durasi transisi ke kamar.
- `optionalSound`: path suara pembuka opsional; kosongkan bila tidak dipakai.

Urutannya: klik **Open your gift**, surat terbuka dan muncul, tombol **Let it bloom** atau transisi otomatis menampilkan bunga, lalu klik **Continue** untuk masuk ke kamar. Musik belum berjalan pada tahap pembuka.

## 3. Menambahkan foto kenangan

Salin foto ke `public/assets/images/`, kemudian isi `book.photoPages` di `src/data/giftConfig.ts`:

```ts
photoPages: [
  {
    src: '/assets/images/foto-01.jpg',
    caption: 'Salah satu hari yang ingin disimpan.',
    date: '12 Agustus 2025',
  },
  {
    src: '/assets/images/foto-02.webp',
    caption: 'Momen kecil yang berarti.',
  },
],
```

Jika `book.photoPages` berisi foto, koleksi ini dipakai oleh scrapbook dan galeri. Bila kosong, aplikasi memakai `gallery.photos`. Buku 3D di meja menampilkan hingga dua Polaroid mini; mode membaca dapat menampilkan hingga empat foto pada spread foto. Galeri mendukung tombol sebelumnya/berikutnya dan slideshow otomatis.

## 4. Menambahkan kaset foto/video

Kaset merupakan objek 3D yang dapat diseret dari halaman kanan buku menuju layar CRT. Simpan foto di `public/assets/images/` dan video di `public/assets/videos/`, lalu isi `book.cassettes`:

```ts
cassettes: [
  {
    id: 'memory-01',
    title: 'A Little Moment',
    label: 'MEMORY 01',
    type: 'image',
    src: '/assets/images/memory-01.jpg',
    date: '12 Agustus 2025',
    description: 'Kenangan kecil yang ingin diputar kembali.',
  },
  {
    id: 'memory-02',
    title: 'Moving Memory',
    label: 'MEMORY 02',
    type: 'video',
    src: '/assets/videos/memory-02.mp4',
    date: '24 Desember 2025',
    description: 'Potongan video dari hari itu.',
  },
],
```

- Gunakan `type: 'image'` untuk foto tunggal.
- Gunakan `type: 'video'` untuk MP4/WebM.
- Seret kaset ke dekat layar CRT dan lepaskan.
- CRT menampilkan animasi loading lalu media yang dipilih.
- Klik **EJECT / BACK** untuk menghentikan playback dan mengembalikan kaset.

Video dibuat mute secara default agar tidak memulai suara tak terduga; musik utama tetap dikendalikan oleh pemutar musik. Bila `src` kosong, CRT akan menampilkan petunjuk konfigurasi, bukan pura-pura memutar media.

## 5. Mengatur isi buku

Di bagian `book` pada `giftConfig.ts`, ubah:

- `title`, `subtitle`, `coverColor`: identitas buku dan warna cover.
- `dedication`: tulisan pembuka di halaman kiri spread pertama.
- `introduction`: cerita pembuka di halaman kanan.
- `photoPages`: daftar foto kenangan.
- `cassettes`: daftar kaset media.
- `closing`: pesan penutup buku.
- `noteStorageKey`: kunci penyimpanan catatan lokal.

Buku sudah terbuka di atas meja. Klik buku atau kontrol **Scrapbook** untuk masuk ke mode membaca yang lebih besar. Gunakan tombol halaman atau tombol panah kiri/kanan untuk berpindah spread.

## 6. Menulis catatan pribadi

Di mode membaca buku, buka spread **MARGIN NOTES / A PLACE TO WRITE**. Isi judul dan tulisan, lalu pilih **Save to this page**. Catatan yang tersimpan dapat dipilih kembali untuk diedit, dihapus, atau ditambah catatan baru.

Catatan disimpan menggunakan `localStorage` pada browser dan perangkat yang sama. Catatan tidak tersinkron antarperangkat dan tidak dikirim ke server. Menghapus data situs/browser dapat menghapus catatan.

## 7. Mengganti musik

Simpan MP3/WAV ke `public/assets/audio/`, lalu ubah `audio.src`, `audio.title`, dan `audio.artist`. Lagu baru berjalan setelah pengunjung menekan **Press Play** di kamar. File WAV instrumental contoh sudah tersedia di `public/assets/audio/a-little-tune.wav`.

## 8. Efek suara opsional

Jika ingin menambahkan suara kertas atau kaset, simpan file pendek MP3/WAV di `public/assets/audio/`, lalu aktifkan `soundEffects.enabled` dan isi `pageTurn`, `letterOpen`, atau `cassetteInsert` pada `giftConfig.ts`. Kosongkan path untuk interaksi tanpa suara. Efek hanya diputar setelah interaksi pengguna.

## 9. Mengedit surat panjang dan pesan

Ubah `letter.title`, `letter.eyebrow`, `letter.paragraphs`, `letter.closingMessage`, dan `letter.scrollSpeed`. Surat panjang dibuka melalui notebook di meja atau kontrol **Letter**. Pengunjung dapat pause, resume, restart, mengatur kecepatan, atau membaca manual. Pesan kue dan sticky note dapat diganti melalui `surpriseMessage` dan `stickyNoteMessage`.

## 10. Interaksi utama

| Objek / kontrol | Fungsi |
|---|---|
| Amplop | Membuka surat pengantar |
| Continue | Masuk ke kamar 3D |
| Press Play | Memulai pengalaman dan musik |
| Buku di meja / Scrapbook | Membuka mode membaca buku |
| Foto pada halaman kiri | Membuka galeri foto |
| Kaset pada halaman kanan | Seret ke layar CRT untuk memainkan media |
| EJECT / BACK pada CRT | Menghentikan playback |
| Notebook | Membuka surat panjang |
| Lampu meja | Menyalakan/mematikan lampu |
| Kue | Membuka pesan kejutan |
| Sticky note | Membuka pesan singkat |
| Music player | Play/pause, restart, seek |
| Escape | Menutup dialog |
| Panah kiri/kanan | Membalik halaman saat mode baca aktif |

## 11. Struktur aset

```text
public/assets/audio/       musik instrumental contoh dan audio tambahan
public/assets/images/      gambar bunga; tempat foto pribadi
public/assets/videos/      tempat video kenangan MP4/WebM
public/models/             desk, CRT dan brass lamp dalam format GLB
src/components/            scene 3D, bunga 3D, buku, galeri dan dialog
src/data/giftConfig.ts     konfigurasi konten dan media
src/hooks/                 state pengalaman dan lifecycle audio
```

## 12. Catatan pemeriksaan

Sintaks TypeScript/TSX dan struktur CSS telah diperiksa. Namun, build Vite dan pengujian visual langsung di browser belum berhasil dilakukan karena instalasi dependensi npm mengalami timeout ketika mengakses registry. Sebelum dipublikasikan, jalankan `npm install` lalu `npm run build`, buka di browser desktop dan ponsel, serta uji drag kaset dengan mouse dan sentuhan.
