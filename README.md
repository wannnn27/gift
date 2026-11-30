# Digital Gift — A Little Room of Memories

A responsive, immersive 3D memory experience built with React, TypeScript, Three.js, React Three Fiber and Drei. It is art-directed as a warm three-quarter bedroom diorama rather than a conventional landing page: tiled cream walls, a walnut desk, a retro CRT, brass desk lamp, shelves, warm string lights and a physical-looking scrapbook placed on the desk in front of the screen.

The storytelling is integrated into one flow:

1. **The invitation** — an envelope arrives on textured ivory paper.
2. **The letter** — the envelope opens, a short note unfolds and becomes readable.
3. **The bloom** — custom 3D botanical geometry grows around the note, with a flower tapestry behind it.
4. **The room** — a short camera reveal settles into the 3D bedroom.
5. **The scrapbook** — an open physical book on the desk has photographs on the left and 3D cassettes on the right.
6. **The memory playback** — drag a cassette toward the CRT. The screen shows a short loading sequence and then displays its configured photo or video.
7. **The reading book** — click the book or choose “Scrapbook” to open a larger book-reading view with page-turn transitions.
8. **The notes** — write, edit and delete notes on the page; notes persist in the current browser using `localStorage`.

The 3D environment is rendered using real Three.js geometry and three included custom GLB models, not a flat room image. The flower petals, leaves, desk props, scrapbook and cassettes are procedural 3D geometry authored for this project.

## Requirements

- Node.js 20 or newer
- npm 10 or newer

## Run locally

```bash
npm install
npm run dev
```

Open the local address printed by Vite (normally `http://localhost:5173`).

Create a production build with:

```bash
npm run build
npm run preview
```

## Personalize the gift

All content that should be personal is kept in `src/data/giftConfig.ts`. The room and interaction logic live separately in `src/components/` and `src/hooks/`.

### 1. Edit the opening letter and flowers

Update `giftConfig.opening`:

- `greeting`, `note`, and `openLabel` — envelope text and button.
- `letterTitle` and `letterMessage` — the note revealed after opening the envelope.
- `letterContinueLabel` — the button that moves from the letter into the flower reveal.
- `flowerImage`, `flowerEyebrow` and `flowerTitle` — floral image and copy.
- `enterLabel` — the button that enters the bedroom.
- `flowerAnimation` — enables/disables the procedural 3D blossoms.
- `transitionDurationMs` — duration of the transition into the room.
- `optionalSound` — optional short sound file played when the envelope is opened; leave empty to keep the opening quiet.

The flow is deliberately user-controlled at the flower reveal. The note becomes readable, then the flower composition appears; the **Continue** button enters the room. No music autoplays before the user presses **Press Play** in the room.

### 2. Replace photographs

Copy photographs into `public/assets/images/`. Then add objects to `giftConfig.book.photoPages` (recommended) or `giftConfig.gallery.photos`:

```ts
photoPages: [
  {
    src: '/assets/images/photo-01.jpg',
    caption: 'A day I want to remember.',
    date: '12 August 2025',
  },
  {
    src: '/assets/images/photo-02.webp',
    caption: 'A little moment, kept close.',
  },
],
```

When `book.photoPages` is non-empty it is used by the physical scrapbook and photo viewer. Otherwise the experience falls back to `gallery.photos`. The 3D book shows up to two small Polaroid prints on the desk; the larger reading spread can show up to four pictures. The photo viewer supports next/previous and an automatic slideshow. Image aspect ratios are preserved.

Supported formats are those the browser supports, including JPG/JPEG, PNG, WebP, AVIF and GIF. If a photo fails to load, the gallery displays a fallback instead of stretching a broken image.

### 3. Add cassette memories for the CRT

Cassettes are 3D objects with a case, label and two reel details. Put your files in the public assets directory, then edit `giftConfig.book.cassettes`:

```ts
cassettes: [
  {
    id: 'memory-01',
    title: 'A Little Moment',
    label: 'MEMORY 01',
    type: 'image',
    src: '/assets/images/memory-01.jpg',
    date: '12 August 2025',
    description: 'The little afternoon we kept talking about.',
  },
  {
    id: 'memory-02',
    title: 'A Moving Memory',
    label: 'MEMORY 02',
    type: 'video',
    src: '/assets/videos/memory-02.mp4',
    date: '24 December 2025',
    description: 'A few seconds from that day.',
  },
],
```

Use `type: 'image'` for one image or `type: 'video'` for an MP4/WebM clip. Drag a cassette from the right page of the desk book toward the CRT. Releasing it near the screen triggers the loading animation and playback. During playback, use **EJECT / BACK** to return the cassette and the TV to its idle state. Video is muted by default to avoid surprise audio; the main music player remains the audio focus. A browser that cannot play the video gets a message on the CRT.

A cassette whose `src` is still empty intentionally shows a configuration message on the CRT after insertion. Replace the sample entry with a real local media path to activate it.

### 4. Edit the book

Inside `giftConfig.book`, you can change:

- `title`, `subtitle`, `coverColor` — the book identity and burgundy/other cover color.
- `dedication` — the first left page.
- `introduction` — the first right page.
- `photoPages` — photographs and captions.
- `cassettes` — the physical cassette collection.
- `closing` — the final message.
- `noteStorageKey` — the browser-local storage key for personal notes.

The book sits open on the desk in front of the CRT. Click the book, or choose **Scrapbook** in the room controls, to open a larger reading view. Use the page buttons or keyboard arrow keys to turn through the spreads.

### 5. Personal notes

In the reading book, open the **MARGIN NOTES / A PLACE TO WRITE** spread. Add a title and a message, then select **Save to this page**. You can select a saved note to edit it, create a new one, or delete it. Notes remain in `localStorage` on the same browser and device. They are **not** synchronized between devices and are not sent to a server. Clearing browser site data removes the saved notes.

### 6. Replace the music

1. Put an MP3 or WAV file in `public/assets/audio/`.
2. Update `audio.src`, `audio.title` and `audio.artist` in `giftConfig.ts`.

Music starts only after the user presses **Press Play** (or uses the play control). If a file cannot load, the room and scrapbook still work and the player displays a small error message. A short original synthesized instrumental track is included at `public/assets/audio/a-little-tune.wav`; it loops by default. Set `audio.loop` to `false` for a one-shot track.

### 7. Edit the longer letter and messages

Update these fields in `giftConfig.ts`:

- `letter.title`
- `letter.eyebrow`
- `letter.paragraphs`
- `letter.closingMessage`
- `letter.scrollSpeed`
- `surpriseMessage`
- `stickyNoteMessage`
- `intro` and `title`

The longer letter opens from the small notebook or the room's **Letter** control. It scrolls like end credits, can be paused/resumed/restarted, has a speed control and remains manually readable.

## Main interactions

- **Envelope:** reveal the introductory note and flower bloom.
- **Continue:** transition into the room.
- **Press Play:** begin the memory experience and start the music after a user gesture.
- **Open scrapbook:** select the physical desk book or the **Scrapbook** quick control.
- **Photos on the left page:** open the photo album.
- **Cassettes on the right page:** select and drag a cassette toward the CRT.
- **CRT:** displays a cassette photo/video, loading state or fallback; use EJECT / BACK to stop playback.
- **Notebook:** open the longer letter.
- **Desk lamp:** toggle the lamp illumination.
- **Cake:** reveal the surprise message.
- **Sticky note:** reveal the short note.
- **Music capsule:** play/pause, restart and seek.
- **Escape:** close the current dialog.
- **Arrow Left / Arrow Right:** turn pages in the reading book (unless typing in an input/textarea).

## Project structure

```text
public/
  assets/audio/       original ambient WAV
  assets/images/      floral art; add personal photographs here
  assets/videos/      add your MP4/WebM memory videos here
  models/             custom GLB models (desk, CRT, brass lamp)
src/
  components/         3D room, 3D botanicals, physical book, reading book, gallery and UI
  data/giftConfig.ts  editable personal content and media paths
  hooks/              audio lifecycle and application state
  styles.css          scene chrome, opening, reading book and responsive styles
  App.tsx             top-level scene and dialog composition
```

## 3D assets and attribution

The following GLB files were custom modelled procedurally for this project and are bundled locally:

- `walnut-desk.glb` — desk top, legs, apron, drawer fronts and brass pulls.
- `retro-computer.glb` — CRT shell, bezel, glass, lower control panel, buttons, stand and vents.
- `brass-desk-lamp.glb` — base, articulated arms, joints, shade and diffuser.

They were exported from the included `create_models.py` using `trimesh`. The flowers, petals, leaves, book, cassettes, room dressing and procedural textures are authored as Three.js geometry and canvas textures. No third-party GLB model is silently substituted.

A possible future source for additional room dressing is [Kenney Furniture Kit](https://kenney.nl/assets/furniture-kit), which its source page lists as CC0. It is **not** bundled or used by the current scene because the external download could not be retrieved in this environment. Check the source and licence again before adding outside assets.

## Validation status

- The supplied video was inspected at multiple timestamps. The scene composition follows its tiled corner wall, central retro device, walnut desk, wall lights and small keepsakes.
- TypeScript/TSX syntax parsing and CSS structure checks were run after the scrapbook expansion.
- The included GLB files were checked for geometry and bounds during the previous project pass.
- A full Vite production build and browser interaction/screenshot pass could not be completed in this environment because npm package installation timed out while the package registry was unavailable. Run `npm install` and `npm run build` in an environment with registry access before publishing. Do not treat the source-level checks as a substitute for runtime QA.
#   m b u l l  
 