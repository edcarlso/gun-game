# Gun Game architecture

Browser first-person destruction game. TypeScript + three.js + Rapier (WASM physics). No backend, no asset files:
every model, texture and sound is generated in code. Things get destroyed; nothing living is ever a target.

The player starts with a plain 9mm in a backyard, then gets a .22 hunting rifle, and it escalates from there
(`PRICES` in `src/core/catalog.ts`: every gun is bought, one copy at a time) until whole guns are bolted onto other guns.

## Modules
| Path | Exports | Role |
|---|---|---|
| `src/core/types.ts` | contracts | All shared interfaces. Read this first. |
| `src/core/catalog.ts` | ids, `PRICES`, `LEVEL_GOAL`, `LEVEL_PAY`, `RANKS`, `clockOf` | Every content id and all the money numbers |
| `src/core/shop.ts` | `ownedOf`, `shortfall`, `costOf`, `CAMPAIGN`, `stepAfter`, `isOpen(save, id, act)`, `recordOf`, `nextUp` | Who owns what and what is open: pure functions on the save |
| `src/core/medals.ts` | `medalsFor`, `judge`, `medalPay`, `accuracyOf` | The table of medals and who has earned one: pure functions |
| `src/core/heft.ts` | `kilos`, `loadOf`, `heft` | What a build weighs and what that costs him. The only copy of either sum |
| `src/core/showoff.ts` | `showOff`, `MOST`, `SURPRISES`, `percent`, `discover` | What a silly gun earns on top, and why. The only copy of the sum |
| `src/game/tally.ts` | `Beats` | Accuracy and everything else a medal is judged by, during a run |
| `src/core/sculpt.ts`, `mats.ts` | `Sculpt`, `mats`, `signTexture` | Procedural modelling, shared materials |
| `src/core/engine.ts` | `Engine` | Renderer, sky, quality tiers, adaptive resolution, shader warm-up, context-loss recovery, two-pass viewmodel |
| `src/core/profiles.ts`, `store.ts` | `players`, `seated`, `addPlayer`, `saveKey` | Who plays in this browser and under which key each save lies; localStorage that never throws |
| `src/core/board.ts` | `credit`, `favourite`, `whereabouts` | What the list of players says about somebody: the tally of what was ruined with what, and where he has got to |
| `src/core/save.ts` | `loadSave(who)`, `writeSave(s, who)` | Save data of one player; turns pre-shop saves (`ladder` 1 and 2) into owned guns |
| `src/game/world.ts` | `World` | Physics, props, damage, fire, chain explosions, debris |
| `src/game/bots.ts`, `nav.ts` | `Mech`, `Nav` | Robot movers: batches, steering, trampling, attack turns; the 0.5 m floor grid and flow field |
| `src/props/city-fall.ts` | `CORNERS`, `condemn`, `corners` | The three corner buildings downtown: what they take, how they fall, what is left |
| `src/game/squad.ts` | `Squad`, `wits` | Act two: what the robots work out between them, and how much of it in which place |
| `src/game/hostile.ts`, `health.ts` | `Hostile`, `Health` | Bolts, rockets and floor warnings; the player's 100 points |
| `src/game/waves.ts`, `sky.ts` | `Invasion`, `SkyShift` | Calm, alarm, waves, arrivals; sky changes |
| `src/game/spores.ts` | `Spores` | Act three's holes in the floor, spore clouds, puddles and lobbed blobs |
| `src/core/words.ts` | `words(act)` | Every text that depends on the act (robots or fungus): use it, never write either in the UI |
| `src/game/gunner.ts` | `Gunner` | Firing, ammo, hitscan |
| `src/game/projectiles.ts` | `Projectiles` | Rockets, grenades, thrown fuel tanks, fireworks, the nuke and the little ones |
| `src/core/jet.ts`, `spill.ts` | `JET`, `altOf`, `bite` | Numbers of the flamethrower that rules, picture and shop share; what ALT does on a build |
| `src/game/shrooms.ts` | `Shrooms` | Act three's scenery as something that breaks. `w.shrooms`, made the first time anything grows |
| `src/game/fuel.ts` | `Fuel` | Liquid fire: globs in flight, puddles, what sticks to things. One per `World`, as `w.fuel` |
| `src/game/tinder.ts` | `Tinder` | Wooden and paper signs on fire: what lights them, how long they take. `w.tinder` |
| `src/fx/rope.ts` | `Rope` | Everything the flamethrower draws |
| `src/fx/nuke.ts`, `src/fx/nukelet.ts` | `Nukes`, `Nukelets` | The mushroom cloud, and the 1.5 m ones: all of those are one instanced draw, `SLOTS` at most, the oldest goes first |
| `src/game/game.ts` | `Game` | State machine, scoring, unlocks, implements `GameApi` |
| `src/core/tunes.ts` | `TUNES`, `Song`, `deal`, `WINDOW` | What the steel targets and every metal sign play, one note a hit |
| `src/props/steel.ts` | `play`, `musical`, `knell` | Who gets to play it, who is paid when, and which signs are metal |
| `src/props/sheet.ts` | `Sheet`, `toll` | How a sign bends, hangs and comes down, and how many rounds that takes |
| `src/audio/index.ts` | `createAudio()` | Synthesised sound and music. How to write a song: `src/audio/score.ts`; one per level in `src/audio/scores/` |
| `src/fx/index.ts` | `createFx(host, view)` | Particles, explosions, decals, tracers |
| `src/guns/builder.ts` | `buildGun(build)` | Turns a recursive `GunNode` tree into a `BuiltGun` |
| `src/guns/weapons/` | `WEAPONS: PartDef[]` | Weapons |
| `src/guns/attachments/` | `ATTACHMENTS: PartDef[]` | Attachments |
| `src/hands/index.ts` | `createViewModel(audio)` | Hands, stances, reload animation |
| `src/props/{boom,smash}/` | `BOOM`, `SMASH` | Destructible props |
| `src/props/robots/` | `SMALL`, `BOSSES`, `core.ts` helpers | Robots, bosses, drop pod |
| `src/props/{city,mars}.ts`, `src/levels/invasion.ts` | `INVASIONS` | Props of the two new places; who turns up where in act two |
| `src/props/fungus/` | `FUNGUS`, `kit.ts` helpers | The seven kinds of act three |
| `src/levels/outbreak.ts`, `outbreak-kit.ts` | `OUTBREAKS`, `Growth` | Who grows where in act three; mushrooms, shelves, threads and motes to dress a place with |
| `src/props/festive.ts`, `src/props/festive/`, `src/levels/festive.ts` | `FESTIVE`, `festoon`, `Festoon` | Holiday stuff, and how a place gets it |
| `src/props/extra.ts`, `src/levels/kit.ts` | `Thing`, `Frame.breaks` | Scenery that breaks: see below |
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
- The campaign is `CAMPAIGN`: act one is `ACT_ONE` (downtown last), act two is `ACT_TWO` (the same places with robots, mars last). `play(level, mode, act)`; act two has its own records in `save.invasion` and only opens by winning, never by money. "Unlock everything" opens it too, but only once the aliens have turned up downtown (`save.invasion.seen`); until then no menu mentions them. `'rampage'` in a place with robots becomes `'invasion'`; `'free'` there means the player cannot die.
- `clockOf(id, act)` is the only place that knows how long a run lasts: 90 s in the first two places, 80 s after that, null where nobody counts. Every text about the clock asks it.
- Act one places are never bought. The next in `ACT_ONE` opens at 90% destruction of the one before, or at `LEVEL_GOAL` career. A place put in between later gets a half `RUNG` (`catalog.ts`: pay in acts two and three and for medals goes by that, so nobody else's moves) and goes on `ADDED`: old saves that are past it find it open (`openAdded`), and PLAY only sends them there when nothing is waiting ahead. Release version: `package.json`, shown bottom left. Every release needs an entry in `core/changelog.ts` (the build checks); players see it once after updating (`ui/whatsnew.ts`).
- Ammo stays with a gun that is put away (`Gunner.stash`); a run starts with everything full. Built guns are cached in `Game.guns`, so never dispose one you were handed.
- `play()` is synchronous, but the clock and picture hold (`game.warming > 0`, loading screen up) until shaders have compiled. Direct `step()` calls ignore that.

## Show-off pay
A build pays up to twice its cash for being ridiculous: paint, parts, guns on guns, a grip that is not in the manual, and surprises. `showOff()` in `core/showoff.ts` does the sum for the workshop, the round and the wallet alike.
- **Cash only.** Never `score`, `career`, stars, medals or the clock: `earn` in `game.ts` hands `award` the extra by itself. Only things that break pay it, and tricks on them. Waves, winning, medals, aim and seconds left do not. Pops show the plain price, so they still add up to the score.
- It reads `kind`, `weapon`, `weight` and `underslung`, so a new gun or part needs no entry. A gun as sold is x1: what stands in `FACTORY` (`shop.ts`) is nobody's idea.
- Each ingredient flattens out towards its `MOST`. A second copy counts half, a third a quarter; a passenger counts by its weight (`BIG`), up to three times a feather, or a pile of cheap rifles would beat a gatling, and one that hangs under a barrel half. Too much money about: turn down `MOST`, not `LEVEL_PAY`.
- **It goes by the gun that fired, as it was then** (`pose`): what flies knows its build, and `worn` how silly that was at its last shot. A fire or a wall has no build and gets the plainest gun fired in the last `BLAME` seconds.
- On screen it is "+34%" in `#ff7ac0`, a pink nothing else on the HUD has. Never an x: that is the combo's.
- `SURPRISES` are found by building one, and pay `ODD` each, two at most. The id goes in `save.seen` as `odd:<id>`: never change one. Price tags leave them out, and the workshop only counts the rest. No name may hint at a later act.

## Players
Several people share a browser, up to eight. `gun-game-players` only says who there is (id, name, icon, who played last); everything they have done, settings included, is in a save each.
- The first player is `p1` and keeps `gun-game-save-v1`, the key from before there were players. Never move, copy or rename it. Everybody else's is `gun-game-save-v1:<id>`. Same pattern for the news they have read and for a save that was set aside. Ask `saveKey`, `newsKey` and `badKey`, never type a key.
- The registry may be broken or missing: whoever has a save is found again, under a new silly name. `registry()` reads it afresh each time and puts it right, because other tabs write to it too.
- `Game.who` is the player of this tab, kept in `sessionStorage` over a reload. `Game.commit()` writes to that key and no other, writes nothing for somebody who was deleted (`gone` in the registry), and nothing at all if this tab has nothing new, or an idle one would put back old progress (`known` in `save.ts`). `commit(true)` is for the red button: it counts whatever is there. If another tab got further with the same player, `catchUp` goes on from there, at the latest on the way back to the menu. What storage refuses (`store.ts`) is tried again at every commit and whenever somebody is deleted.
- `Game.become(id)` hands over without a reload, from the menu only. It replaces `game.save` with a new object: read `game.save` when you need it, never keep it. Anything new that remembers something about the player belongs in the save; if it lives in a module or in the UI, reset it there.
- A save that stops the game from starting goes the same way whether it is found at the start or in `become`: `main.ts` reloads once, in case it was only a hiccup, then sets it aside for its own player and tries once more.
- Up to three players stand on the front page (`whoList` in `ui/who.ts`): tap one to be them, tap yourself for the board. With more, three of them, MORE, and the game asks who it is when it opens. Icons are in `ui/faces.ts`: 64x64, one ink line, a tile colour nobody else has. A new one needs its id in `FACES`; an id stays for good. Two players never share one.
- That list is a scoreboard: by `career`, ties to whoever was there first, no places when alone. Whoever played last is lit and has the focus (`data-auto`), wherever he stands. A row has a face, name, rank, favourite gun, act and place, and things ruined (`destroyed`). One fact more and it is a form. `lay` sets the height of a row (`--h`) and the measure for what is in it (`--u`) and shrinks text until it fits; only if a long place still does not, the number is shortened to 12.3M.
- `save.ruined` is kills by build id, written next to `destroyed` by `credit` and nowhere else. It goes to the build in hand, except for what flies: a rocket or a nuke, and the barrels it sets off, remember theirs (`HitInfo.build`). Fires and whatever falls over later do not. At most `KEPT`, optional, and older saves have none: then the favourite is the gun in hand. A scrapped build gives way to the next best.
- `peekSave(id)` is the whole save of somebody who is not playing, put right in memory only: it never writes, and a broken one is a beginner's. What the list says about his place goes through `whereabouts(his, mine)`: an act that is ??? to the one looking stays ??? there.
- Names are what somebody typed: `textContent` only, by way of `say` in `who.ts`, which makes room for scripts taller than ours. `tidy` is the only way in. The invented ones are nobody real and nobody's country.

## Aim beats money
What keeps an expensive gun from playing the game by itself. Cheap guns must never notice any of it: `tests/skill.mjs` counts their hits.
- **Weak spots.** A `PartZone` with `weak: 'SHOUT'` and a `mult` (3 on robots). On robots it glows amber, and nothing else on them may. `shut: true` until `w.open(p, name)`.
- **Plate.** `plate: [hit, rate]` on a `BotDef`: bullets and fire that miss the soft spot do at most about `hit` each and `rate` a second together. The first 20 of any hit always count in full, and so does everything from one ordinary gun fired one pull at a time (`HitInfo.plain`, up to 350 a pull: pistols, pump, lever, hunting rifle; and the Uzi, whose rounds are smaller than that). Limbs and doors take raw damage. `World.damage` returning false means it clanged. `onHit` runs before plate. Bosses have none, they do their own sums (`soak` in `boss-kit.ts`: separate accounts for the outside, the core and the arms).
- **Aim rule.** Above 300 rounds a minute in total, a round counts for a soft spot only if the crosshair is within a degree of it (`HitInfo.aim`, set by `Gunner`). It goes by where he points (`Player.aimed`, climb included), not by the shaking camera. A hose has to be held there for 0.13 s first, and every round that hits the thing keeps that clock going, wherever it lands. No `aim`, no rule: tests and scripts are not affected.
- **Hoses.** Above 1,200 damage a second in total (`HOSE` in `gunner.ts`: minigun, .50, GAU-8 and what is built from them) he also has to stay on a soft spot for 0.13 s, or sweeping and climbing past hats kills a crowd nobody aimed at. What plate stops neither shoves nor stuns, or a minigun is a water cannon. A belt of grenades that misses the soft spot counts as going off far away.
- **His own blasts** pass `BlastOpts.core`: inside that share of the radius they do their worst, outside all of them share an allowance per target. Leave it out for anything in the level, so barrels stay worth shooting.
- **Small nukes** (`'nukelet'`: Davy Junior, sixty a minute) are grenades with a hat on. Everything that says `'nuke'` (half the radius as core, one hit for a building, setting fire to things, the white flash, slow motion) is for the big one only. Alone he is slower than the aim rule, so the ordinary core counts, as for a rocket; six on one gun and the aim rule applies like for any other. Whatever he is bolted to, an empty drum is full again within seconds (`few` in `gunner.ts`).
- **Style pay.** In a fight plain kills stop feeding the combo at 14 (x3); soft spots and mid-air kills (`World.airborne`, asked before the shot shoves it) go on to x5. SKEET, UNTOUCHED and the aim bonus come on top. The aim bonus and medals are cash, never score.
- **Accuracy** is counted in beats of a quarter second, so a minigun and a bolt action can be compared. In a wave only what fights back counts as a hit, between waves nobody counts. Always game time, or slow motion changes the number.
- **Weight.** Nothing up to 8 kg, then slower walking, aiming and swapping and more climb. Pace never goes under 0.83: that is what it takes to walk out of the last boss's rings. Damage, spread and turning stay out of it.

## Holiday stuff

`settings.festive`, on unless switched off, read when a place is loaded. `festoon` runs after a place has built itself, with its own random stream, so nothing else moves. Its props are `festive: true, counts: false`: plain money through `treat` in `game.ts`, and never percentage, combo, accuracy or medals. Trees, balls and lamps are drawn by one `Grove` per level (`festive/grove.ts`): a ball that breaks is one matrix set to nothing, and burning is one number per tree that the needle shader turns into a front climbing from below. A tree's fire goes one step further and stops. `__gg.dress(f => ...)` tries things out anywhere; `tests/festive.mjs` does.
- What each place gets is a row in `DRESS` (`levels/festive.ts`), in metres, floor heights by hand. A new place needs one: at least fifty balls, and a tree in sight from the start. `f.calm` is act one without a fight, where there is room for more; in acts two and three nothing within a metre of an arrival, and nothing in front of a notice. `tests/festive.mjs` goes through all of it.
- `wreath` and `lights` find out what they hang on with rays on the first tick, scenery before props (`hold`). If it is a prop and it goes, they come down, for nobody's money. A wreath on a slanting wall takes `lean`. `kinds` are the papers a place uses, one draw call each.
- Keep trees and presents clear of fuel and fireworks: a tree sets fire to what is within 2 m, a big one 3.5 m, a present reaches 1.5 m.
- A ball pays `TreeSpec.pay` once, whoever breaks it; `foe` on what a robot starts is handed on to balls, fire and presents, and pays nothing. Lead lights a tree only when three quarters of its glass is gone; the choke, blasts and flames light it at once, tracer rounds in two hits. Festive fires share the twelve of `LIT` with all others: that limit is for phones.
- `PropDef.aim` gives touch help a point on the prop (the nearest whole ball, a lit bulb), or says there is none.
- Cheap on purpose: a ball is ten triangles that turn to the camera, a snowman one mesh until he gets warm and then nine (`whole`, `parts`). Aim for a tenth more triangles than the bare place and fifteen more draw calls.

## An object breaks
Whatever a person could pick up, push over, drive away or smash, and can be walked up to, breaks. Scenery is the ground, walls, stairs, columns, whole buildings, terrain and what is beyond the fence. Prefer a real prop. For what is drawn by the level itself, put `breaks` round it:
```ts
f.breaks({ name: 'Rained Off', hp: 110, value: 6 }, (f) => { f.art((s) => ...); f.solid(2, 0.05, 0.78, 0, 0.71, 0, 'wood'); });
```
- Same look, same place, same dice, and no draw call: it stays in the level's mesh. When it goes, its corners are folded into one point and the pieces that fly are cut out of what was drawn. Props made this way have no `object`.
- `Thing` in `props/extra.ts` has the options. Only `name` is needed. `Sculpt.bit('lid')` names a piece, `throws` says how it flies; the rest is sorted into `bits` heaps by distance.
- A bay, a pole, a shirt each: what should go by itself gets a `breaks` of its own. One inside another comes down with it. What stands on it falls; what stands or hangs there and is `fixed` or on a hook breaks. Mushrooms and moss that `Growth` put on it go with it (`Shrooms.shed`); anything else of a later act is up to whoever put it there.
- `until: [plates]` for what holds steel up: bullets do nothing until the last of those is off.
- A metal sign inside a `breaks` takes its own bullets: a note each and no damage to the thing, a bullet anywhere else is a bullet. When the thing goes, the sign and its bell go (`World.unscrew`). When the sign goes first, the thing stays and breaks by its own rules, unless most of what is left of it is a solid with nothing drawn there (`hollow`): then it goes too. What the sign pays comes out of the price of the thing. So give it a body to hit, a post at least.
- `tied: [points]` for what hangs between things: wires, flags, a beam on two poles. When breakable scenery at one of those points goes, it comes down. What is tied or soft holds nothing up itself, except its `until`: if something big takes a pole early, its row comes down with it.
- One big box comes apart into one big box. `f.boards(n, ...)` is `box` in n lengths that look like one.
- `soft` for cloth and leaves: shot, but walked through. Without a collider of its own a thing gets a box round what was drawn. `shy` for what is behind everything else: no help, no auto-fire, and neither a hit nor a miss until it breaks.
- `hp` up to 40 (robots walk through it) or over 60 (they go round), never in between. Wood, cloth and paper burn, but light nothing else. Nor do signs.
- They are `extra: true, counts: false`: never percentage, stars or `total`; always money, combo, kills and accuracy. All of them in one place are worth 5% of it at most. They join `World.props` in `settle()`, so whoever dresses a place finds the same room as before, and `World.solids` keeps their colliders for the same reason (`lent`: the floor plan of the robots leaves those out).
- Something long goes in bays: `block` for the solid of each, one `shade` for the lot, or the ground gets darker. `boardFence` does it when given a `Thing`. A plain box is `panels`, or it lands as a plain box. A pipe or a cable is `hose` (`mars-land.ts`), in lengths, hit where it lies. What act two puts there has `Site.breaks`.
- Each place that has them gets a row in `tests/breaks.mjs`.

## Buildings that come down

`condemn(b)`, last thing in downtown, puts one invisible prop with `counts: false` on each corner building (`PLANS` in `props/city-fall.ts`: hp, value, line, way of falling). Until the first shot the building is the same merged scenery in the same draw calls.

- `w.claim(prop, box)` marks the static colliders in the box as `of` that prop, so bullets, shells and blasts on them reach `onHit`; `distTo` measures to the box. All rules about damage are in `Block.hit`: bullets are worth `SMALL`, a nuke within `BESIDE` of a wall finishes it, one further off counts half, robots, fire and falling things nothing.
- The first shot sorts out whose triangles are whose (about 3 ms), the last cuts them into lumps in slices of 2.4 ms a step. Then one mesh per material moves on the CPU. No bodies, except a few capped chunks.
- `strike` swaps house for heap: `w.raze` takes the colliders, `heap()` gives boxes that are drawn and solid from the same list, `w.replan` does that corner of the floor grid again (`Nav.redo`), robots under it are his, he is put outside. What is scattered on top for looks is ankle high and not solid.
- `w.detour` sends arrivals from a roof that is gone, or into the rubble, somewhere else.
- Mushrooms of the scenery that grow on one are handed over when it lets go (`World.bury`): in the book, no longer there for bullets, and down they come.
- Anything new that is fixed to one of them goes along if it is a prop, or scenery inside the footprint plus 1.3 m. Something of its own on a roof has to be a child of the scene there, like the trees of act three.
- **The cloud.** `fx.ground` and `fx.foot` are set by the `World`. `Nukes.stand` puts the foot of a mushroom cloud on the ground under the burst, or in the middle of the building that is about to go; the fireball starts where it went off and settles. Where the ground falls away the skirt goes on down.

## Steel that plays
Every hit on a steel target, or on anything that looks like a metal sign, is the next note of a tune (`core/tunes.ts`; the rules are `play` in `props/steel.ts`, the same for all). Never name one on screen, and no counting either.
- A hit within `WINDOW` (1.4 s of game time) of the last is the next note, a later one the first note of the same tune. The .22 fires every 0.63 s: one miss is forgiven, a reload is not. So no tune is longer than its magazine, ten.
- A plate is paid for and counted on the fifth hit, as before there were tunes. Then anything light (`LIGHT`) may play on: `w.encore(p, h, spent)` gives back the seconds on the clock (12 a plate at most), a third more for the rounds, never for more than the .22 needs between two (`PACE`), and keeps the combo. Only seconds since the last kill count, or a sign tapped now and then would stop the clock while he clears the shop. Heavy rounds, blasts and shotguns send it off as they always did; so does the next hit of somebody who never gets past three notes, or who starts again for the third time (`AGAIN`).
- **Signs that count** are listed in `SIGNS` with a pitch (low for big) and a wobble. `sings` wraps the prop: paid and counted on the hit that always felled it, whatever he shoots with, then it stands on one hit point, plays on, and comes down when it has had its twenty or thirty (below). So no star and no medal waits for that. What bends is its biggest flat collider; it still comes apart by its own `onDestroy`, from where it hangs. A blast or a robot takes it as ever. Lamps in it go out when it is paid for (`dim`). One that is let go of falls over by itself after `TIRED` seconds, for nothing, and `assist` leaves it alone. Big ones that take longer than a tune get another. The wobble only moves what is drawn (`lean`), so an instanced sign stays in its pool.
- **Signs that are scenery**: `Frame.sign` and `Site.sign` call `chime`, which adds a face bullets find and nobody walks into. A sheet of metal drawn some other way: `Frame.plate`. The two sides of a sign share a tune and one health. They pay a few dollars when they fall (`price`), as `extra` as anything in the chapter above, and never the clock.
- Wood says `dull: true`, paper and cloth `dull: 'paper'`: no tune, and down after five to eight rounds. A sign drawn in `Frame.art` without a `plate` is taken for wood. Only painted on something: `paint: true`, and nothing happens to it. Letters with no board (`bg: 'transparent'`) are neon: they fall like wood and do not burn.
- **Notices screwed to a machine**: its id goes in `PLATED`. Only the notice plays, the machine takes its damage as ever, and the notice comes off when it has had enough.
- **Every sign fails in the end** (`props/sheet.ts`). `toll` is damage, not hits: twenty rounds of the .22 for a small one, thirty for a big one, the rest by what they do. A third of the way a corner folds, after two a bolt goes and it hangs from the other and swings, then the last note and the clang. While it swings its faces swing along (`World.trail`), so a round at what is drawn is a hit. Grenades go off on a sign as on anything that breaks. A blast that does `SLAM` within half its radius takes it at once, at most two a frame.
- Nothing is prepared for that. The first time it bends, `Sheet.grab` looks in the level's meshes for whole shapes that lie within the sign and a hand's breadth round it: the face, its frame, its board. What reaches further is the wall and stays. Their corners are moved where they are, so no draw call; the bullet holes go along (`fx.carry`). So draw a frame as part of the sign's size and a support as something longer.
- When it falls (`World.fell`): the piece is cut out and thrown, its corners folded away, faces, bell and the solids that were only its own are gone, and what grew on it or was hooked to it goes too. A newer sign over an older one takes that along (`World.over`). Lit ones go out when the bolt goes.
- Hanging plates have a tune each, the rack and each tree share one between their plates. `deal` never gives neighbours the same.
- `steel_lo` and `steel_hi` are the only sounds with an exact pitch: one take, no wobble, one note at a time (`Sound.play`). `strike(midi)` says which and how fast.
- A new tune: public domain, known by its pitches alone in equal steps, ends where a phrase does. Type it into `tests/steel.mjs` as well.

## Medals
Three per place and act, rows in `core/medals.ts`. Saved in `LevelRecord.medals` by key, never by number: move a threshold whenever it is wrong, never swap a key, and never use one twice at a place.
- Not in mode `free`, which only the tests use. Act one takes a star (or what `stars` says), everywhere else every wave has to be beaten. Paid once each.
- A checkpoint carries the `Tally`. One from before there were any gives no medals that run, and the pause screen says so.
- Pass `save.invasion.seen` to `medalsFor`: until then one of downtown's is `???`. No medal text names who is in the way.
- On screen it is always `medalList` in `ui/medals.ts`: cards, pause, results. The open ones also stand in the bonus list for the first five seconds of a run.

## How to write a robot
A robot is a `PropDef` with a `bot` block (`BotDef` in `types.ts`), in `src/props/robots/`. Damage, blasts, debris, aim assist and money work as for any prop. Feet at y 0, facing +Z.
- `onUpdate(p, dt, w)` is the brain. It states wishes every frame (`w.walk`, `w.fly`, `w.face`); the core does walls, steps, gravity, keeping apart, trampling and getting unstuck. Never move the body yourself.
- Ask `w.mayAttack` before the wind-up. Show the wind-up for at least 0.4 s (`p.bot.tint`, a sound, `w.warn` for anything with an area). Drop the attack while `p.bot.stun > 0`.
- Hurt the player with `w.hurt` (claw about 10), `w.bolt` (5 to 9), `w.missile`, or `w.explode` with `hurt`. An explosion without `hurt` never touches the player.
- Named groups in the model are the moving parts: `node(p, 'claw_l').rotation.x`. Everything else fuses into one mesh. Robots draw in batches of 14 per type, one call per moving part: keep to about 5 named groups and 2500 triangles, 7000 for a boss. Shared `mats` only.
- `parts` are hit zones with their own hp, on any prop; `h.part` says which one was hit, `p.parts.arm_l.alive` whether it is still on. `node` falls off by itself. Set `follow` only if the zone swings.
- `ghost: true` on a zone: shot and blown up, never touched. For what moves on a fixed prop, a gondola or a train: draw it yourself and move the zone with `w.pose(p, 'car_3', m)`, twenty times a second, `m` being where it is now compared with where it was built. A blast counts by the distance to such a zone. `keep: true` in `DebrisOpts`: this piece goes last (a boulder that is still rolling).
- `onDestroy: (p, h, w) => scrap(p, h, w, ['claw_l'])` throws the named parts. Stop loops there; also hand them to `w.own`.
- Machines only: metal, glowing eyes, wires. Nothing that ever looked alive.

```ts
{ id: 'bot_claw', name: 'Manicurist', value: 90, hp: 90, material: 'metal', mass: 70, bot: { weight: 1, r: 0.42, h: 1.35, speed: 5 }, model, colliders,
  onUpdate(p, dt, w) {
    const s = p.state; s.cd = (s.cd ?? 0) - dt; if (p.bot!.stun > 0) { s.wind = 0; p.bot!.tint.setRGB(1, 1, 1); return; }
    const d = w.walk(p, undefined, { stop: 0.95 });
    if (s.wind > 0) { p.bot!.tint.setRGB(2.4, 1.4, 1.2); if ((s.wind -= dt) <= 0) { p.bot!.tint.setRGB(1, 1, 1); s.cd = 1.1; if (d < 1.75) w.hurt(11, p.center, { knock: 2 }); } }
    else if (d < 1.5 && s.cd <= 0 && w.mayAttack(p, 'melee', 1)) s.wind = 0.45;
  }, onDestroy: (p, h, w) => scrap(p, h, w, ['claw_l', 'claw_r']) }
```

## Robots with a plan
Act two only: `mech.squad` is null in acts one and three and in the backyard, and everything asks it with `?.`. `WITS` in `game/squad.ts` is the one table: `nerve` 0..1 per place, deliveries from 0.4 up, `lane` where nobody can be gone round.
- **Standing still.** `camp` counts the seconds within 2.2 m of one spot; leaving takes three off. `w.stood` (0..1) is the same for brains: Kevin charges on it, arrivals come in from the side, Desk Troopers fan out. Flanking alone never beat somebody who stands still with a good rifle. The deliveries do.
- **Deliveries.** A robot who sees him points, ring and whistle for 1.5 s, then a printer, a piano, a safe, each sooner than the last until he moves. The first of a level lands in front of him, so he knows what the ring means. Shot down, it pays a tip (`TREATS`), not what the thing is worth, or he would stand there ordering safes. His own feet are not on the screen: `fightHud.drop` puts it there. Never add a thing that lands on him without it.
- **Going round.** `Mech.walk` lets `Squad.steer` change the goal of a claw or roller that is walking to him: huddle, then left, right and one in front as bait, meet behind something, go together, or when he reloads. `bot.post.on` says where in that it is. The way there is a `Detour` in `nav.ts`, a flow field that keeps 5 m off him, 3000 cells a step.
- Two claws queue behind a Doorman. `w.cover(p)` is a step behind something after a volley.
- **Fair play.** What starts where he is not looking bleeps and takes `p.bot.late` seconds longer: add it to every new wind-up. Nothing arrives behind him on purpose.
- Measure with somebody who stands and somebody who walks, several runs each, before and after touching a number here.

## How to write an invasion level
Downtown and mars carry `invasion` on their `LevelDef`; the other places have an entry in `src/levels/invasion.ts`, and the ruins, the wall and the fair a file each, `src/levels/*-fights.ts`, with both acts in it. Only `waves` is required.
```ts
{ waves: [
  { title: 'WALK-INS', sub: 'No appointment.', groups: [{ bot: 'bot_claw', count: 4 }] },
  { title: 'BIG KEVIN', boss: true, groups: [{ bot: 'bot_boss_fat', count: 1 }, { bot: 'bot_claw', count: 4, delay: 10, gap: 5 }] } ],
  arrivals: [{ p: [0, 0, -12], how: 'walk' }], extras(b) { b.spawn('taxi', [4, 0, 2]); } }
```
- Without `arrivals` the core finds open, reachable floor away from the player (`w.arrivals`). Indoors robots beam in, outdoors they fall in pods of up to three. `at` in a group picks one arrival.
- `checkpoint: true` on a wave (mars, the final boss): reaching it saves `save.invasion.check`, and the next go in invasion mode starts there with the score it had. START OVER or a win forgets it.
- `calm` seconds of peace, then `alarm(b)`: change the sky with `b.skyTo`, crash something, return the seconds until wave one. Nothing on screen hints at robots before that.
- Trinkets with a use have a `perk` line on their `PartDef` and their rule in `src/guns/perks.ts` (flag: coloured fire; pie: `Health.guard`).
- Stars and the next place count robots killed by `weight`. Robots from `w.summon` count for nothing. Props pay as always, but what a robot breaks pays nobody.
- At most 8 robots at once on low, 10 medium, 12 high (`BOTS` in `game.ts`), the rest queue. 7 s between waves, in which the player heals.
- `bot_boss_big` is 5.6 m tall: not under a low ceiling. `sky` recolours a place for act two; fog only changes where the place has fog.
- Music per place: `src/audio/scores/`, by level id. How to write one: `src/audio/score.ts`. A place without one gets the general tune and no error, so `tests/places.mjs` asks.
- Robots walk no higher than 2.2 m above `bounds.min.y`. A level with stairs or slopes sets `climb`: a height, or a function of x and z for one that has roofs they must keep off (`-Infinity` = nobody walks here). One floor per half metre. With `climb`, rings, holes, puddles and the flamethrower's fuel lie along the ramps; without it nothing changes, however crooked the floor. Fuel does not lie on anything steeper than 29 degrees.
- `decks` keep the player on rectangles inside the bounds without a wall, so that bullets and boulders go over the edge and he does not. Rectangles that touch are one floor.

## Act three
`ACT_THREE` is the places on Earth again, downtown last. It opens by winning mars (old saves too), and keeps its records and checkpoint in `save.outbreak`. Its levels are entries in `OUTBREAKS`, same shape as above; downtown's own `invasion` is not used. `b.act` tells a level which act it is built for.
- Only objects and fungus. No people, no bodies, no animals, no blood: hits give spores, caps and goo. A soft arm is never debris (last argument of `splat`): on the floor it looks like a person's.
- Everything arrives as `'sprout'`: 1.5 s of cracking floor under a ring (2.6 s for a boss), then it grows out. While `bot.sink` is above 0.2 it cannot attack, above 0.9 it cannot be hurt. `soil` on the `InvasionDef` is the colour of the floor that breaks.
- Soft spots work as on robots, but look like caps instead of glowing. Hits there get their own marker and sound; kills there in a row (5 s) pay up to three times. `shut: true` keeps it closed until `w.open(p, name)`.
- Tuning: `PACE` in `outbreak-kit.ts` is how fast every wave comes. `soak(p, h, most)` in `kit.ts` is what a soft body takes from one volley and `muffle(p, h)` what it takes from a shell (the first counts in full, the next finds hardly anything left, and that grows back over `REGROW`, 3 s): they are why a dear gun fired at the belly does not win, so call one of them in `onHit`. `plate` then only limits how much a second gets through, so nothing is punished twice.
- `w.cloud` and `w.puddle` hurt inside their drawn edge only, and overlapping ones do not add up. `w.lob` shows a ring where it lands and can be shot down. `w.burrow(p, to)` goes under and comes up elsewhere with the full warning; `rooted: true` for what cannot walk. `w.heal(p, hp, by)` draws the thread.
- What walks wears `rimmed` materials (an ink line that gets heavier with distance, `core/mats.ts`), what only grows does not: that is how you tell them apart in a balloon factory. Whoever calls for help checks `w.bots.length < w.crowd` first.
- Dress a place with `Growth` in `extras`: `overrun()` does a decent job by itself, the rest is by hand. It adds about 10k to 25k triangles.
- Every mushroom of the scenery can be shot. It stays fused into two meshes per place: whatever draws one does it inside `s.own(() => ...)`, one `art()` for each mushroom, and `s.join(() => ...)` for what stands on it. `Growth` remembers whose vertices are whose, `Shrooms` moves them onto one spot. A new kind of mushroom outside `own` cannot be broken, and that is a bug.
- They have no body. The bullet code asks `w.prune(eye, dir, metres)` once it knows how far a round got, so they stop nothing, nobody aims at them, and a beat that only met a mushroom is no hit and no miss (`Beats.graze`). Blasts and fire come in by `explode` and `w.blaze`. No money, no combo, no percentage: only `credit`, through the `weed` hook.
- A giant with a stem to bump into has a collider in `stem`; `w.uproot(c)` takes it out of the physics, `w.solids` and `Nav`. What comes up `later()` is planted when it is up. Whoever moves or hides a mushroom himself calls `shrooms.drop` first (`Credits`), and what floats about says where it is with `follow`.
- Music is each place's own song gone off: `rot()` in `audio/score.ts` puts every note in the phrygian mode, `Band` plays it lower, slower and out of true. `node dev/tunes.mjs lint rotten` checks them, `museum~` is one by name. A sound that means "move" needs its message above 300 Hz (phones) and an entry in `CARRY` (`audio/index.ts`).

## The flamethrower
One idea: fuel is seconds of burning, wherever it is. In the air it is a glob, on the floor a puddle, on a thing a coat (`prop.coat`), and each is lit or only wet. Fire lights what is wet, wet never puts fire out.
- `Gunner` sends 20 globs a second into `w.fuel.spray`. Several guns share one supply (`JET.most`), so past two a glob stands for more (`load`), costs more and looks thicker. Pools are fixed: `GLOBS`, `PUDDLES`, `TORCHES` in `core/jet.ts`.
- ALT is decided in `altOf` and nowhere else: a launcher under the barrel keeps the button, otherwise it sprays unlit. `ammo[].altKind` tells the HUD and the touch button which.
- `Fuel` reports, `Rope` draws. `fx.rope` for every joint and `fx.nozzle` for every nozzle go out again each frame and are forgotten after it; `fx.puddle` gives a handle. Up to five metres out it stays a thin cord: he has to see what he is aiming at.
- An almost empty tank is thrown when the hands let go of it (`Act.tossed` in a reload style, before `loaded`). A style that never calls it throws at `loaded`.
- **Signs** of the scenery that are wood, paper or cloth burn (`game/tinder.ts`), metal and neon do not. A sign is no prop, so it has no coat: `Tinder` keeps the seconds of jet or puddle (0.4 for wood, 0.15 for paper), and what is only wet waits for any fire within a metre, a bullet or a bang, as everything does. The Dragon's Breath Choke, `fuel` and `nuke` blasts and a burning prop next to it light it too, a chair does not, and tracer rounds do in a few hits.
- **Tracer rounds** (`tracers`, the `ammo` socket on the left flank of everything that fires `bullet`, `sock.ammo`) set `WeaponStats.glow` on the gun they are strapped to and on no other. `World.singe` counts: three hits light what `burns`, two if it is paper, cloth or fir, more only above 1,800 rounds a minute (as many as come in a tenth of a second), one load of buckshot is one hit, and after five seconds without one it starts again. Never metal, not even a car. `incendiary` still does it with one. The light is `fx/glow.ts`: 64 rounds and 16 ricochets at once with lines of their own (`GLOWS`), so nothing else runs out. The line a round leaves is drawn with `seg`'s `cut`, because the picture fades out at both ends and from the hip he sees only the first two metres of it; the more of them there are, the fainter each, or a minigun hides what it is shooting at. Ricochets are only drawn. A new gun that fires bullets needs an `ammo` socket: a flat bit of the left side where no hand and no other attachment goes, and on a slide it needs `ride`.
- Fire wears a sign out like bullets do, by way of `Sheet.take`: 2.5 s for wood, 1 s for paper, less if he has shot it before. So it folds, hangs, falls and pays by the rules it had, both sides and whatever hangs on it included. The black that climbs over it (`Sheet.scorch`) is one mesh a side, there only while it burns, in a material that is compiled anyway.
- Signs light nothing, not even what is wet. At most `LIT` of them burn at once, whatever else does: they take no match away from what counts, nor the other way round. All flames drawn on props and signs together: fourteen, and props go first (`Tinder.yield`).
- One that is drawn inside a `breaks` is part of that and burns with it: one fire, one price.
- The tank he threw is gone (`Gunner.bare`): putting the gun away halfway does not grow another. In act one a thing has to be held in the jet for `SINGE` seconds before it catches, or one sweep from the door takes the shop.
- Fire touches objects, robots and fungus. The shop says "everything".

## Testing
- `tests/breaks.mjs` covers scenery that breaks, one row per place: nothing has moved, nothing counts, what it is worth, how many rounds, what was on it, and that signs on it play and go, before it or with it. Name a place to run only that.
- `tests/flame.mjs` covers the jet, puddles, wet and lit, the tank and how much of a shop one match may take. `signs` burns every wooden and paper sign of every place and act. `jet`, `floor`, `wet`, `tank`, `town` or `signs` runs one part.
- `tests/profiles.mjs` covers players: the front page, old saves, the scoreboard, switching, deleting, broken registries and saves, blocked storage, two tabs, and whether it all fits. `home`, `old`, `board`, `edit`, `burn`, `news`, `broken`, `blocked`, `tabs` or `fits` runs one part.
- `tests/skill.mjs` covers plate, the aim rule, blasts, beats and weight. Run it after touching any `plate`: it checks how many hits a cheap gun needs and prints what hosing takes.
- `tests/steel.mjs` covers the tunes, their pitch, the window and who gets paid when. `notes` needs no browser.
- `tests/signs.mjs` does the same for every metal sign, counts the notices on scenery and machines, and shoots every sign of every place and act until it comes down. `props` or `scenery` for part of it.
- `tests/showoff.mjs` covers show-off pay: a table of builds typed out, who gets paid for what, surprises, and whether it fits. `sum`, `shown` or `shapes` runs one part. Move the table along with `MOST`.
- `tests/medals.mjs` covers the table of medals, what each one is judged by and what is paid. Move its inputs along with a threshold.
- `tests/fungus.mjs rules` covers act three's campaign, saves and mechanics, `places` wins every place in it, `scenery` shoots the mushrooms that only stand about, `weeding` breaks every one of them in every place. Without an argument it does all four.
- `tests/smart.mjs` covers what the robots do together: deliveries, going round, queueing, notice from behind, and that acts one and three have none of it.
- `tests/buildings.mjs` covers the three buildings downtown (what it takes, what is left, who gets out, waves with all of them gone) and where the nuke's cloud stands. `ONLY=nukes`, `rockets`, `last`, `rubble`, `people`, `war`, `again` or `cloud` runs one part.
- `tests/junior.mjs` covers the small nukes: the rate, how high the clouds stand and how many, that none of them counts as the big one, and that six barrels leave nothing behind.
- `tests/tracers.mjs` covers tracer rounds: which guns take them, that each gun has its own, how many hits light what, ricochets, and the heaviest build with them on every barrel.
- `tests/robots.mjs` covers the invasion rules, `tests/smoke.mjs` every place in act one and five of them in act two.
- `tests/places.mjs` has the pay of every old place typed out, plays the ladder on paper, and tries `climb`, `decks`, `keep`, ghost zones and tilted rings on a hill of its own. It also asks every place for its own song and its waves in both later acts. `LEVEL_PAY` of a new place is measured: ten rounds, median near what its `RUNG` should bring.
- Set `save.settings.quality` explicitly in tests: on `auto` a slow software renderer steps the tier down after 5 s.
- `NO_HMR=1 npx vite --port <port> --strictPort` then `node tests/shot.mjs <url> .shots/x.png --eval "..."` (software GL: slow, keep viewports small).
- `window.__gg` is the `Game`. For deterministic runs: `__gg.engine.renderer.setAnimationLoop(null)` then `__gg.step(1/60, false)` in a loop, last call with `true` to draw.
