# Tideledger — Lantern Pier Fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/DrOooctopus/tideledger/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/DrOooctopus/tideledger/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A fishing game on a lantern-lit pier at the edge of a small harbour. Every fish you land is weighed, priced and written into the harbour ledger on the right of the screen, so the day always shows what it was worth. Fill the daily quota, spend the coins on better tackle, level up to open Reed Shallows and the Moon Channel, and hunt all twelve original species from Copper Sprat to the crowned Old Tideledger.

## Play it

Open `game/index.html` in a desktop browser. It plays offline from its own files, with no network request and no build step. Or serve it:

```sh
node serve.ts
# then open http://localhost:8080
```

How a catch works:

1. Aim with the mouse or the arrow keys, hold Space or the mouse button to charge the cast, and release on the white sweet-spot mark for a perfect throw.
2. Watch the bobber. A nibble dips it gently; the real bite flashes an exclamation mark and splashes. Hook inside the bite window, not before it.
3. Hold to reel and watch the line tension. Ease off while the fish surges, and lean the rod with A and D against the direction it runs. Hold tension in the red and the line snaps; let the fish run too long and it slips the hook.
4. The catch card shows species, weight, length, coins and XP, and the ledger records the day.

Depth, spot and hour all matter. Dawn, midday, dusk and night each bring different fish to Lantern Pier, Reed Shallows and Moon Channel. The tackle shop (B) sells four upgrade lines, rod, reel, line and bait, each changing how the next cast plays. The species ledger (L) tracks what you have found and your best weight for each. Sound is synthesised with WebAudio (M mutes), P pauses, and progress saves in the browser.

## Layout

- `game/` — the playable game as static files: `index.html` plus ES modules under `game/src/`, where `species.js` holds the fish, spots and hours, `render.js` draws the harbour, pier, angler and every fish with canvas shapes, `audio.js` synthesises all sound, and `main.js` runs the cast, bite, fight, ledger, shop and day cycle
- `screenshots/` — real renders of the game: the reel fight, a charged cast, a catch card, and the tackle shop
- `main.ts` — the hand-in program (Node 22): copies `game/` and `screenshots/` to the output and writes `dossier.json` via `vendor/makefun-game.ts`
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged

Hand in locally with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
