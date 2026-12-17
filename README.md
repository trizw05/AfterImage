# Tai Kwong Cinema · 大光戲院 — v2

*A map is older than a territory.* In this first-person hauntology game, a former cinema worker with dementia returns to an abandoned cinema to load one last reel. They find that the building has become the ghost of the future it once promised.

> **v1 is backed up** next to this folder in `../TaiKwongCinema_v1_backup/`. To go back, run that folder instead (same instructions).

---

## Run it

```bash
cd TaiKwongCinema
python3 -m http.server 8137
```

Open **http://localhost:8137** in Chrome, Edge or Firefox. You need internet access for three.js (CDN) and Google Fonts. Use `?skip` (http://localhost:8137/?skip) to go straight past the title and intro.

## Controls

| Key | Action |
|---|---|
| Mouse | Look (click the game to capture the mouse) |
| W A S D / arrow keys | Walk (leather shoes; the view rocks gently with each step) |
| **Shift** (hold) | **Walk faster** (the Shift hint lights up and the view widens slightly) |
| E | Inspect (an evidence opens a paper card; other things whisper a line) |
| **T** | **Torch on / off.** The stairs, upper corridor and back rooms are dark |
| **M** | **Fold / unfold the map.** The map is open by default in the top-right corner |
| Esc | Pause (Resume, Restart, Language, Reduce effects, Volume) |

## What changed in v2

- **The floor plan follows your annotated map** (`assets/map_present.jpg`). It is bigger: about 36 × 40 m.

  | Map mark | Room | What it is in the game |
  |---|---|---|
  | ✕ blocked | Box office | Boarded shut. The torn seat chart (Evidence 1) is pinned on the boards |
  | ✕ blocked | Snack bar | A ruin: broken curved counter, toppled shelves, cold popcorn machine, litter |
  | ✕ blocked | South "to balcony" stair | Collapsed halfway, with rubble, tape and a DANGER sign |
  | ✕ blocked | Proscenium arch | A fallen gold beam and rubble, taped off |
  | ✕ blocked | Grand circle | Tiers of broken seats with a collapsed hole. You can look over the taped parapet but not cross |
  | ✕ blocked | Projection room | Boarded. Light, beams, dust and a turning reel behind the planks. Evidence 3 is on the boards |
  | ✕ blocked | Right (south) stair landing | Boarded and full of rubble |
  | — empty | Dressing rooms | Dead mirror bulbs, an empty rail, litter |
  | — empty | Motorbike bay | Oil stains, a tyre, one helmet, leaves |
  | ▬ replanning | Stalls → film & equipment usage area | 20 light stands, a dolly, cases, the last seats. Evidence 2 is here |
  | ▬ replanning | Screen → green screen | |
  | ▬ replanning | Film runner passage → abandoned prop room | Mannequins, fake columns, painted flats, chairs, a fake tree |
  | ▬ replanning | Film vault → waste paper room | |
  | normal | Posters, toilets, props storage, side door | Still there |

- **Name:** "Tai Kwong Cinema / 大光戲院" everywhere (signs, marquee, newspapers, booking chart).
- **Torch [T]:** a warm spotlight that trails your gaze a little (searching, being watched), a faint beam cone, a vintage flashlight in hand and the odd battery stutter. Dark rooms remind you to use it once.
- **Corner map:** the "map with hope" (`assets/map_hope.jpg`, the cinema as I still hope to find it) with a blinking **red light** that follows you (on whichever floor you're on), a pulsing **yellow shine** on the projection room, and a handwritten note for each evidence found. The building itself follows the annotated present-day map (`assets/map_present.jpg`).
- **Hong Kong posters** from `hkposters.zip` are used in every poster frame and case. They are aged in code: yellowed, faded, stained, creased and torn.
- **More real, more vintage:**
  - leather-shoe footsteps: a heel click, then the sole, different on tile, wood, carpet, paper and debris
  - walking roll
  - glossy old tiles, red cinema carpet, hanging ceiling tiles, litter and rubble
  - a moodboard palette (rust, orange, mustard, olive, green tile)
- **UI after your concept deck:** brown cloth background, yellow display type (Rye), EB Garamond body text, double rules with dots. Every paper (objective, prompt, slots, hints, toasts, pause, each evidence card, ending) is a different generated sheet with torn edges, coffee rings, water tide marks, foxing, folds and darkened edges. Opening and closing a paper plays a paper sound.
- **One language at a time.** English mode is fully English and 中文 mode is fully Chinese. The signs in the 3D world stay as they are.
- **Ending after the deck:**
  1. "The reel cannot be loaded." (the instruction is crossed out)
  2. The Space / Memory / Hope / Ghost / Interaction summary, in the deck's colours
  3. "A map is not only a record of what exists…"
  4. "This is not the cinema as it is. This is the cinema as I still hope to find it."
  5. **Walk in again**

## Game loop

1. Title → typed intro.
2. Street → foyer. The glowing broken line leads into the stalls and up the **north (left) stairs**, which are dark (use the torch). From there it goes along the upper corridor to the **boarded projection room**: **Evidence 3, The Hope**.
3. The line fades and faint pink lines point back downstairs:
   - **box office**: **Evidence 1, The Memory**
   - **equipment area / green screen**: **Evidence 2, The Space** (a ghost audience appears)
4. With all three found, the ending plays.

## Files

```
index.html  style.css  README.md
assets/
  map_hope.jpg            the map shown in the game (internal legibility: memories, hope, stories)
  map_present.jpg         the annotated present-day map the 3D floor plan follows (reference)
  map_annotated_full.jpg  the original, with legend
  poster1-5.jpg           Hong Kong posters (from hkposters.zip)
  cinema.blend.glb        Cinema.blend cube (building shell)
  vintage_chair.glb       Cinema.blend chair (decimated) — the remaining seats + prop room chairs
src/
  main.js, config.js
  data/rooms.js           ALL geometry: rooms, floors, walls, props, lights, guide lines, map layout
  data/evidence.js        3 evidences + ~25 whispered inspectables
  data/text.js            all UI text (EN / 中文), intro, area whispers, ending slides
  world/build.js, helpers.js, materials.js (textures + aged posters), lights.js (light pool), litter.js (ruins/litter/tape/rubble)
  world/rooms/            exterior, lobby (foyer, box office, snack bar, toilets), backrooms, auditorium, upper, paperRoom
  player/controls.js      walking, collisions, ramps, head-bob + roll, footsteps
  player/torch.js         the torch
  systems/                interact, evidence, mapUI (corner map), memory, audio, postfx
  ui/                     title, hud, modal, pause, ending, paper (aged paper generator)
```

## Tuning

- **Torch:** `CONFIG.torch` (intensity, angle, lag, default on/off).
- **Map:** `CONFIG.assets.map`, `CONFIG.mapCalibration` (world → map pixels, per floor), `CONFIG.minimap.openByDefault`.
- **Lights:** the `lights` array in `data/rooms.js`. Only `CONFIG.lighting.pool` real lights exist; they go to the nearest practical lights each frame. Raising the pool looks better and runs slower.
- **Text:** `data/text.js`, `data/evidence.js`.
- **Posters:** `CONFIG.assets.posters`. Any JPG/PNG works.

## Known limitations

- Pointer lock needs a real browser tab. Embedded previews show "Click to return to the cinema".
- No real shadows. Lights can bleed slightly through thin walls; their distances are kept short to hide it.
- The grand circle is seen, not walked.
- The `cinema.blend.glb` cube has inward normals, so it is drawn back-faced (`side: 'back'`).
