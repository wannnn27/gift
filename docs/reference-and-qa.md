# Reference and QA Notes

## Visual reference

The supplied reference clip was inspected at multiple timestamps. The main room cues carried into the implementation are:

- three-quarter / slightly elevated camera on a small desk diorama;
- tiled warm-neutral wall corner;
- walnut tabletop as the main horizontal plane;
- central retro CRT / media device;
- books and shelves as left-side visual weight;
- framed keepsakes on the wall and right-side decoration;
- string lights and a warm nighttime lighting setup;
- personal objects on the desk rather than generic web cards.

The later creative expansion changes the emotional progression into: envelope → letter → organic bloom → room → physical scrapbook → cassette-to-CRT playback → reading book → personal notes.

## Implemented structure

- `FloralIntroduction.tsx`: envelope, paper note, flower reveal and transition control.
- `BloomingBotanicals.tsx`: custom 3D blossom petals, stems and leaves.
- `BedroomScene.tsx`: real Three.js room geometry, custom GLB furniture, book object, physical cassette geometry, drag interaction, CRT loading and image/video texture display.
- `BookExperience.tsx`: larger scrapbook reading view, page spreads, photo view, cassette index and note CRUD.
- `useGiftExperience.ts`: audio lifecycle, modal flow, slideshow state, cassette playback state and restart behavior.
- `giftConfig.ts`: personal content and media paths.

## QA performed

- Source TypeScript/TSX files were parsed with the TypeScript compiler transpilation API after the scrapbook work.
- CSS brace structure and `package.json` JSON syntax were checked.
- Configuration and docs were reviewed against the implemented interactions.
- Previously, the desk, CRT and brass-lamp GLBs were opened and checked for geometry and bounds.

## QA not completed

- `npm install` timed out while package registry access was unavailable.
- Therefore `npm run build`, live browser rendering, desktop/mobile screenshots, keyboard testing, mouse/touch cassette drag testing and actual media playback testing were not completed in this environment.
- The project should be installed and run locally before public deployment. Do not assume syntax parsing is equivalent to runtime validation.

## Known configuration behavior

- `book.photoPages` takes precedence over `gallery.photos` when non-empty.
- The 3D scrapbook displays up to two photo prints and up to three cassette objects; the larger photo spread shows up to four photos.
- Default cassettes intentionally have empty `src` fields and show a configuration message until replaced with real media paths.
- Video cassettes are muted by default; the separate ambient music player is the main sound source.
- Personal notes are stored in browser `localStorage`, not a remote backend.
