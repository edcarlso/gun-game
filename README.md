# Gun Game

A loud first-person destruction game for phones and desktop browsers. Real guns only: you start with a plain 9mm in a
backyard, earn a .22, and keep going until whole guns are bolted onto other guns. Everything you shoot at is an object.

It is a static site. No backend, no accounts, no asset files: models, textures and sound are all generated in code.
Progress is saved in the browser.

## Controls

| | Desktop | Phone |
|---|---|---|
| Walk / run | WASD / hold Shift | Drag on the left / push to the edge |
| Look | Mouse | Drag on the right |
| Fire | Left button | Big orange button (drag it to aim while firing) |
| Aim | Right button | AIM |
| Under-barrel launcher | T or middle button | BOOM |
| Reload | R | LOAD |
| Pick a gun | Tab for the rack, or Q, E, wheel, 1-9 | SWAP for the rack (hold for the last gun) |
| Change grip | V | GRIP |
| Show off | F | Spin button |
| Choose which guns fire | X | ALL / MAIN / REST |
| Gunsmith | G | Pause, then GUNSMITH |
| Pause | P or Esc | Pause button |

No sound? Turn up the phone's volume, and tap TAP FOR SOUND if it shows. On iPhone, Share > Add to Home Screen gives
you full screen.

## Blob Family

A second, separate game in one file, `public/blob/index.html`, served at `blob/index.html` beside Gun Game. Pick a
herbivore or carnivore family with a look of its own, then hatch as a blob with two parents, eat to grow, find a partner and have babies; each time they hatch you go on as one of them. Move with
the mouse, WASD or a drag; Space dashes, E lays eggs. Babies are born a little, very or not at all different, and generation 5
moves onto land. Ten generations later the family founds a tribe: F throws spears, B builds. Camps hold ten people; extended family starts new ones, and grown-ups go hunting feral animals. Bodies stay behind: stand on one to eat, Q takes meat, C eats, R carries the body. Ten more and the whole family moves into a city that trains an army (G gives orders) to take over four rival cities. `node tests/blob.mjs` tests it (`SHOTS=dir` keeps
pictures); `node dev/blob.balance.mjs` lets a simple bot play eight families to show how hard it is.

## Run it

Needs Node 22.

```
npm ci
npm run dev        # play while editing; also reachable from a phone on the same network
npm run build      # type check, then write dist/
npm run preview    # serve dist/
```

## Test it

The browser tests use the build in `dist/` and need Playwright with Chromium, which is not a dependency of this project:
`npm install -g playwright && npx playwright install chromium`.

```
npm run build
npm test                       # plays every level once, about half a minute
node tests/audio-start.mjs     # breaks audio the way phones do and checks it recovers, about two minutes
node tests/audio-render.mjs    # renders and measures every sound
node dev/tunes.mjs lint        # checks every song: bars that do not add up, wrong notes, clashes
node dev/tunes.mjs mars --heat 0.1,0.9 --mode both --png .shots  # renders a song and measures it, with a piano roll
```

`tests/shot.mjs` takes screenshots; see `ARCHITECTURE.md`, which also explains how the code is laid out.

## Put it on GitHub Pages

1. The repository must be public, or on a paid GitHub plan.
2. In the repository: Settings > Pages > Source: **GitHub Actions**.
3. Push to `main`. `.github/workflows/deploy.yml` builds and publishes it; the address appears on that run's page under
   the Actions tab, normally `https://<user>.github.io/<repo>/`.

Any other static host works too: upload the contents of `dist/`.
