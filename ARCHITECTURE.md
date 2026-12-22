# Gun Game architecture

Browser first-person destruction game. TypeScript + three.js + Rapier (WASM physics). No backend, no asset files:
every model, texture and sound is generated in code. Things get destroyed; nothing living is ever a target.

The player starts with a plain 9mm in a backyard, then gets a .22 hunting rifle, and it escalates from there
(`PRICES` in `src/core/catalog.ts`: every gun is bought, one copy at a time) until whole guns are bolted onto other guns.

## Modules
| Path | Exports | Role |
|---|---|---|
| `src/core/types.ts` | contracts | All shared interfaces. Read this first. |
| `src/core/catalog.ts` | ids, `PRICES`, `LEVEL_GOAL`, `LEVEL_PAY`, `RANKS` | Every content id and all the money numbers |
| `src/core/shop.ts` | `ownedOf`, `shortfall`, `costOf`, `openLevels` | Who owns what: pure functions on the save |
| `src/core/sculpt.ts`, `mats.ts` | `Sculpt`, `mats`, `signTexture` | Procedural modelling, shared materials |
| `src/core/engine.ts` | `Engine` | Renderer, sky, quality tiers, adaptive resolution, shader warm-up, context-loss recovery, two-pass viewmodel |
| `src/core/save.ts` | `loadSave` | Save data; turns pre-shop saves (`ladder` 1 and 2) into owned guns |
| `src/game/world.ts` | `World` | Physics, props, damage, fire, chain explosions, debris |
| `src/game/gunner.ts` | `Gunner` | Firing, ammo, hitscan |
| `src/game/projectiles.ts` | `Projectiles` | Rockets, grenades, flame, fireworks, the nuke |
| `src/game/game.ts` | `Game` | State machine, scoring, unlocks, implements `GameApi` |
| `src/audio/index.ts` | `createAudio()` | Synthesised sound and music. How to write a song: `src/audio/score.ts`; one per level in `src/audio/scores/` |
| `src/fx/index.ts` | `createFx(host, view)` | Particles, explosions, decals, tracers |
| `src/guns/builder.ts` | `buildGun(build)` | Turns a recursive `GunNode` tree into a `BuiltGun` |
| `src/guns/weapons/` | `WEAPONS: PartDef[]` | Weapons |
| `src/guns/attachments/` | `ATTACHMENTS: PartDef[]` | Attachments |
| `src/hands/index.ts` | `createViewModel(audio)` | Hands, stances, reload animation |
| `src/props/{boom,smash}/` | `BOOM`, `SMASH` | Destructible props |
| `src/levels/index.ts` | `LEVELS` | Levels |
| `src/ui/index.ts` | `createUi(root, game)` | Menus, HUD, touch controls |
| `src/gunsmith/index.ts` | `createGunsmith(root, game)` | Gun customiser |

## Conventions
- Metres, seconds, radians. Weapon space: barrel -Z, up +Y, right +X, origin at the palm of the pistol grip. Prop space: origin bottom centre, front +Z.
- Realistic real-world dimensions (9mm pistol about 0.19 long, AR about 0.9, barrel drum 0.88 tall). Eye height 1.66.
- Colour is baked into vertices; materials are the shared `mats`. Never mutate shared materials/geometries. Never create a material per prop.
- `explosive.force` / `explode().force` is roughly m/s given to a 10 kg object at the centre (6 = shove, 14 = violent).
- `World` default destruction does explosion + sound + shatter + bursts; `onDestroy` returning true replaces all of it.
- Damage scale: 9mm 20, .22 14, .357 65, AR 34, .50 cal 450, rocket splash 700. HP: bottle 1, crate 30, fuel barrel 60, car 400, tank 2500 with armor ~60.
- `World.near`, `spawn`, `explode` allocate; fine for events, not for per-frame `onUpdate` on dozens of props.
- Per-frame code must avoid allocation and work at 60 fps on a phone. Cap every pool.

- `Game` calls `World.settle()` after `build()`: stacks are registered in one weightless step and sleep until hit. Collider mass is split by volume.
- Anything that must not outlive the level (audio loops, private geometry) goes through `w.own(handle)`. Geometry and unshared materials given to `statics` are freed on unload.
- Economy: a kill pays `(value + (multiplier - 1) * min(value, 120)) * LEVEL_PAY[level]`, multiplier 1 to 5. The combo gains at most 3 at once and 3.5 per second. A bonus label pays once per 0.35 s. Damage adds to `career` (never spent: rank, opening places) and `cash` (spent in the shop).
- Shop: a build is legal when `shortfall(save, tree)` is empty. Builds are loadouts, so one Uzi may be in several of them, but each copy on one gun must be owned; akimbo needs two of everything. Gunsmith edits go through `Smith.pay()`: free if owned, otherwise the first tap names the price and the second pays. "Unlock everything" makes every count infinite; builds it leaves behind wait in `save.shelved`.
- Places are never bought. The next in `LEVEL_IDS` opens at 90% destruction of the one before, or at `LEVEL_GOAL` career. Release version: `package.json`, shown bottom left. Every release needs an entry in `core/changelog.ts` (the build checks); players see it once after updating (`ui/whatsnew.ts`).
- Ammo stays with a gun that is put away (`Gunner.stash`); a run starts with everything full. Built guns are cached in `Game.guns`, so never dispose one you were handed.
- `play()` is synchronous, but the clock and picture hold (`game.warming > 0`, loading screen up) until shaders have compiled. Direct `step()` calls ignore that.

## Testing
- Set `save.settings.quality` explicitly in tests: on `auto` a slow software renderer steps the tier down after 5 s.
- `NO_HMR=1 npx vite --port <port> --strictPort` then `node tests/shot.mjs <url> .shots/x.png --eval "..."` (software GL: slow, keep viewports small).
- `window.__gg` is the `Game`. For deterministic runs: `__gg.engine.renderer.setAnimationLoop(null)` then `__gg.step(1/60, false)` in a loop, last call with `true` to draw.
