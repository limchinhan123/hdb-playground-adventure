# HDB Playground Adventure

> A cute Singapore toy-world adventure sandbox for Rae and Zoe: playground quests, safe snap-building, neighborhood errands, moving rides, stickers, and a big cheerful world to explore.

![HDB Playground Adventure hero](docs/screenshots/01-third-person-start.png)

## What This Is

HDB Playground Adventure is a polished Three.js playground game built around two switchable child characters, Rae and Zoe. It started as a playground prototype and has grown into a bright local-neighborhood sandbox with quests, collectibles, rideable vehicles, and a clean child-friendly control scheme.

The style is intentionally cute and toy-like. It is not trying to be photorealistic. The goal is a joyful, readable world that feels like a playable diorama of familiar Singapore places.

## Highlights

- **Switchable Rae and Zoe**: press `Tab` to swap who you control while the other follows nearby.
- **Playground hub**: slides, swings, rope net, climbing wall, ladder, build pads, and sticker rewards.
- **Adventure loop**: complete quests, collect stars, unlock toy blocks, place safe snap-build pieces, and grow the sticker book.
- **Expanded HDB neighborhood**: sheltered walkway, garden, benches, NPCs, playground pets, Sheng Xiong, Koufu, Sparkle Tots, Holland Village, gymnastics school, Great World, bus stop, and zoo.
- **Rideable vehicles**: Rae and Zoe can board the bus and ride the Great World train loop.
- **Parent settings**: remappable keys, comfort camera, ambient sound toggle, reset progress, and a privacy-safe normal build.

## Screenshots

### Playground And Core Play

| Adventure Start | Map Panel | Switch To Zoe |
| --- | --- | --- |
| ![Adventure start](docs/screenshots/01-third-person-start.png) | ![Map panel](docs/screenshots/02-map-panel.png) | ![Switch to Zoe](docs/screenshots/03-switch-zoe.png) |

| Slide Quest | Rope Net Quest | Swing Activity |
| --- | --- | --- |
| ![Slide quest](docs/screenshots/04-slide-quest.png) | ![Rope net quest](docs/screenshots/05-rope-net-quest.png) | ![Swing activity](docs/screenshots/06-swing-activity.png) |

| Safe Snap Building | Collectible Stars | Parent Controls |
| --- | --- | --- |
| ![Snap build arch](docs/screenshots/07-snap-build-arch.png) | ![Star collectible](docs/screenshots/08-star-collectible.png) | ![Parent remap](docs/screenshots/21-parent-remap.png) |

### Neighborhood Expansion

| Sheng Xiong | Koufu | Sparkle Tots |
| --- | --- | --- |
| ![Sheng Xiong shopping](docs/screenshots/12-sheng-xiong-shopping.png) | ![Koufu food quests](docs/screenshots/13-koufu-food-quests.png) | ![Sparkle Tots school](docs/screenshots/14-sparkle-tots-school.png) |

| Holland Village | Gymnastics School | New Collectibles |
| --- | --- | --- |
| ![Holland Village](docs/screenshots/15-holland-village.png) | ![Gymnastics school](docs/screenshots/16-gymnastics-school.png) | ![New area collectibles](docs/screenshots/20-new-area-collectibles.png) |

### Rides And Zoo

| Bus Ride | Great World Train | Zoo Quests |
| --- | --- | --- |
| ![Bus stop and ride](docs/screenshots/17-bus-stop-and-ride.png) | ![Great World train](docs/screenshots/18-great-world-train.png) | ![Zoo quests](docs/screenshots/19-zoo-quests.png) |

## Gameplay Loop

1. Pick Rae or Zoe.
2. Follow the quest card or explore freely.
3. Play on equipment, talk to NPCs, shop, eat, ride, and visit new places.
4. Collect stars and sticker progress.
5. Earn rounded toy blocks.
6. Place blocks only on safe snap pads so the world stays child-friendly and never breaks routes.

## Controls

| Action | Default Key |
| --- | --- |
| Move forward / backward | `ArrowUp` / `ArrowDown` |
| Turn left / right | `ArrowLeft` / `ArrowRight` |
| Jump / interact / ride / build | `Space` |
| Switch Rae / Zoe | `Tab` |
| Choose block | `1` |
| Rotate block | `R` |
| Remove block | `Backspace` |
| Parent settings | Gear button or hold `Escape` |

All child controls can be remapped in the parent settings panel.

## Run Locally

```bash
npm install
npm run dev
```

Open:

```text
http://127.0.0.1:5182/
```

Private companion mode is available for local-only development:

```bash
npm run dev:private
```

## Build And QA

```bash
npm run build
npm run verify:privacy
npm run qa
npm run perf
```

`npm run build` runs TypeScript, creates the Vite production build, and then runs the privacy verifier.

## Deploying

This is a static Vite app, so it can be deployed to Vercel, Netlify, Cloudflare Pages, or a VPS that serves the `dist/` folder.

For Vercel:

- Framework preset: `Vite`
- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables: none required for the normal public build

Keep `npm run dev:private` and `.private/` local. Do not deploy private character assets.

## Privacy Boundary

Original photos and private character sources must never be copied into this repository. Private Blender files, textures, and exported `.glb` files belong under `.private/`, which is gitignored.

The normal production build excludes private companion assets and `npm run verify:privacy` fails if private files leak into tracked files, `public/`, or build output.

## Project Shape

```text
src/game/
  GameState.tsx             quests, stickers, inventory, settings
  PlayerController.tsx      movement, activities, rides, interactions
  PlaygroundEnvironment.tsx world geometry and landmarks
  NeighborhoodActors.tsx    NPCs and pet behavior
  Hud.tsx                   compact HUD, map, sticker book, parent panel
  runtime.ts                anchors, snap pads, collectibles, routes
```

## Status

This is a private family prototype with a growing sandbox world. It is designed to be readable, safe, colorful, and fun for a child to explore for short sessions.

Not affiliated with HDB, Sheng Siong/Sheng Xiong, Koufu, Sparkle Tots, Holland Village, Great World, or any referenced real-world place or brand.
