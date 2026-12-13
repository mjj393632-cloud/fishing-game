# Duskline — a lantern fishing day

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/mjj393632-cloud/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/mjj393632-cloud/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Fish Lantern Lake from dawn to dark. Cast into three waters — the reed
shallows, the lily bay and the deep channel — each with its own fish, its
own hours and its own appetite. Watch the bobber: nibbles dip small and
lie, a real bite plunges with a splash and gives you one moment to strike.
Then the fight: hold to reel, keep the line tension inside the white
bracket, and lean against the run before the line strains and snaps.

Every catch is counted in the ledger beside the lake, weighed, valued and
logged by species. Sell the bucket at the pier shop, better your rod,
line, lure box and lantern, and chase the day's goal before the light
goes. Eight invented species wait, from the glass minnow to the dusk
sturgeon that only wakes in deep water after dark.

Hold Space (or the mouse) to charge the cast and release to throw; A/D
chooses the water and leans against a run; 1/2/3 chooses bait; B opens
the shop, L the species log, H help, M mute, P pause. All art is drawn on
canvas and every sound is synthesized with WebAudio — the game ships no
assets and loads nothing from the network.

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

`game/` is plain static files: any static HTTP server can serve it, and it
plays offline in desktop Chrome.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library in `vendor/makefun-game.ts`.

## Layout

- `game/src/species.js` — the eight fish, their waters, hours and tempers
- `game/src/world.js` — zones, baits, the turning day, gear the shop sells
- `game/src/fishart.js` — each species drawn on canvas paths
- `game/src/render.js` — lake scene, angler and line, ledger, overlays
- `game/src/audio.js` — procedural WebAudio: cast, splash, bite, reel
- `game/src/main.js` — state, input, cast, bite, fight, shop and log
- `game/src/rng.js` — seeded randomness so a day can repeat exactly

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
