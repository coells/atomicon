# Atomicon

A hexagonal puzzle about connecting five creatures of the same kind. Groups can have any shape. Rainbow creatures are wild; the center is blocked. Moves without a match add new creatures.

## Run locally

Requires Node.js 22.12+ and pnpm 10.

```sh
pnpm install
pnpm dev
```

## Check changes

```sh
pnpm exec playwright install chromium webkit
pnpm typecheck
pnpm test
pnpm test:production
pnpm format:check
pnpm build
```

Tests cover desktop Chromium and touch-emulated Chromium and WebKit at phone and tablet sizes. They include full games, scoring, restart cancellation, keyboard controls, preferences, particle variation, visual feedback, idle canvas sleep, audio suspension, and crossfades through all four recorded music tracks. Screenshots and failure traces go to `test-results/`.

`pnpm test:production` builds and smoke-tests the deployed asset paths. `pnpm preview` serves the production build at `/atomicon/`, the existing GitHub Pages base path.

## Controls

- Click or tap a creature, then an empty destination. A clear path is required.
- Hover over an empty destination to preview the path. Tapping a valid destination lights the route during movement; no hover is required.
- Selecting a creature makes it jump and shows a steady halo. An unreachable destination fades amber while the creature shakes its head; the selection stays.
- Use arrow keys on the focused board to navigate, and Enter or Space to select. Escape deselects.
- Tap the music icon or press M to mute. The gear opens inline volume and motion controls.
- The restart arrow asks for inline confirmation. Settings and confirmation expand above the bottom toolbar. Nothing covers or locks the board.

Preferences, best scores, and the five-entry leaderboard stay in local storage. Audio starts after an interaction and suspends when the page is hidden or fully muted.

## Presentation and audio

The original hexagonal board fills phone width, bounded by available height in landscape. There is no circular frame. The default screen shows large scores, upcoming characters, and three icon controls. Move feedback remains available to screen readers without filling the screen with text.

The supplied character artwork is packed into one transparent WebP atlas. Sandstone replaces Water so Ice is the only blue character. A resting creature fits its well; jumps and exits may reach into neighboring wells. The supplied elemental background is static, with eight small CSS motes over it.

### Animation

- **Select:** a small 420 ms jump that settles slightly raised.
- **Move:** up to five low hops in 200 to 500 ms, with a light trail of the creature's own element and a small squash on landing.
- **Clear:** lightning charges the group, then each kind leaves in its own way. Play resumes after 620 ms, and the glow fades within about a second. Each clear has at most 96 particles.
- **Big clears:** six or more creatures add one thin shockwave. A combo counts as one extra creature.
- **Arrive:** new creatures fade and grow in together over 222 ms.

Reduced motion replaces all of this with steady markers and fades.

### Energy use

Saving battery takes priority over continuous animation.

- Nothing on the page moves at rest, including while a creature is selected.
- Creature movement runs at 60 fps. Fading trails and glows run at 30 fps. The pixel ratio is capped at 2.
- The motes and the upcoming strip are CSS animations, which redraw the screen at its full rate. They move only while the canvas runs at 60 fps.
- Hidden pages stop canvas work, CSS animations, and audio playback.

Shapes and halos are cached. Clear effects sample randomness before drawing rather than on every frame.

### Audio

`track1.m4a` through `track4.m4a` play in order with eight-second equal-power crossfades, including track4 → track1. The recordings total 14 minutes 18 seconds; a full loop is about 13 minutes 46 seconds with the overlaps. Two media elements stream AAC rather than decoding whole songs into JavaScript audio buffers. After each fade, the silent element loads the next song. Defaults are 10% music and 50% effects; saved choices are preserved. Effects-only audio suspends after seven seconds of inactivity.

Movement uses a rounded two-note cue lasting about 0.6 seconds before the room tail. There is no separate arrival cue. Match, selection, spawn, blocked-move, and game-over effects retain their original sounds.

Browser checks exercise touch input, phone layouts, audio overlap and suspension. Audio-policy tests also cover tap-completion unlock and recovery from an interrupted context. Playwright's mobile WebKit profile does not run iOS itself: verify audible music and effects on a physical iPhone or iPad, including after app switching and with Silent Mode on and off. These tests do not measure physical-device battery life.

## Regenerate supplied assets

Original images and music are preserved under `art/`. With uv installed:

```sh
uv run scripts/prepare_characters.py
uv run scripts/prepare_music.py
```

The image script normalizes transparent sprites, builds the atlas and a contact sheet, and compresses the background. The music script converts the supplied Opus-in-M4A files to AAC-in-M4A for Safari compatibility and trims leading near-silence. Both scripts pin their own dependencies.

The original soundtrack pair is now tracks 1 and 3. `Quiet Rain.m4a` is track 2; `Quiet Rain (1).m4a` is track 4. Unconverted originals are retained in `art/music/source/`.

- `src/game.ts`: original board, matching, pathfinding, and scoring rules.
- `src/renderer.ts`: board materials, creature sprites, touch feedback, path previews, and effects.
- `src/motion.ts`: poses and timing for jumps, hops, landings, and refusals.
- `src/connection-effect.ts`: match timing, lightning, creature exits, particle trajectories, and afterglow.
- `src/shockwave.ts`: the ring that marks big clears.
- `src/element-particles.ts`: cached elemental particle shapes and motion.
- `src/main.ts`: turns, inline controls, and frame scheduling.
- `src/characters.ts`: atlas loading and character identities.
- `src/playlist.ts`: streaming music and crossfade lifecycle.
- `src/music.ts`: legacy score and synthesis helpers (not the active soundtrack).
- `src/synth.ts`: synthesized board sound effects.
- `src/audio.ts`: audio graph, scheduling, volume, and lifecycle.
- `src/preferences.ts`: saved-data validation and legacy sound-mode migration.
- `src/style.css`: responsive layout and interface styling.

The UI uses system fonts and makes no third-party requests. Previously bundled font assets and their licenses remain in `public/fonts/` but are not loaded.
