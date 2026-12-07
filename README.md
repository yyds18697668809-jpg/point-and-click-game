# wick-and-tide

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/yyds18697668809-jpg/point-and-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/yyds18697668809-jpg/point-and-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**Wick & Tide — The Keeper's Last Night**: a complete original point-and-click adventure. You are Pip, the lighthouse keeper's apprentice, on the last night before the lamp is automated. The great lamp has gone out, and the supply ship *Meridian* is steaming toward the rocks with the tide. Relight the lamp before she reaches them: 2 rooms, 6 hotspots a room, 1 keeper who remembers what you did, a 3-item chain (oil, matches, a clean lens), and 1 ship, 1 night.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests: the game is plain static files under game/.

## How to play

- **Click** — walk somewhere, or walk to a hotspot and use it
- **Click an item, then a hotspot** — use the item there (oil on the lamp, matches on the lamp, rag on the lens)
- **Right-click an item** — read it (the note, the watch)
- **WASD / arrows** — walk · **E** — use the nearest hotspot · **Tab** — cycle hotspots · **M** — mute · **R** — restart

The puzzle is solved from the story, not by combining everything with everything: Marlow tells you what the lamp needs, the cat is asleep on the matches, and the lens wants a rag, not oil. Talk to Marlow twice and he answers differently — he remembers whether the lamp is oiled, lit, or burning bright. Every step you solve moves the *Meridian* one notch closer to the rocks; light the lamp and wipe the lens before she arrives.

## What's in it

- 2 hand-painted scenes (the keeper's cottage and the lamp room), all art drawn in code — no borrowed images, names, or music
- A walking hero with a hand-lantern, a seated keeper by the fire, and Brine the cat, who does her part
- A dialogue system with a keeper who remembers, a readable logbook, and a pocket watch that tells you how little time is left
- Synthesized WebAudio sound: waves, fire, footsteps, a match strike, the lamp waking, and a dawn chime — no audio files
- Dust motes, rain on the glass, a sweeping lamp beam, and a ship that creeps closer with every solved step

---

<sub>Entered on [make.fun](https://make.fun/?ref=0xe6ftdb&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
