# Moonmere Ledger — 14 species, 6 baits, 8 quests, 5 rods, one dawn-to-dusk day

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/RealOverGrow/makefun-moonmere-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/RealOverGrow/makefun-moonmere-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete fishing day on Lake Moonmere, kept as a ledger. It auto-starts
mid-fight — a Moon Trout already on the line, tension meter live, seven fish
in the creel — and any click hands you the rod. Aim with the mouse, click to
cast, strike on the bobber dip, then hold to reel while keeping line tension
in the green: red snaps the line, slack shakes the hook free.

Fourteen named species swim labelled with behaviour and depth — Dawn Perch
surface sippers, a Reed Pike in deep ambush, the bell-tower Old Bell Catfish,
and the legendary Queen of Moonmere who rises at dusk and night. Fish feed
by the clock across a dawn→day→dusk→night cycle, and by bait depth: mayfly
skims the surface, glow grub sinks to the deep hunters.

Every catch is counted, weighed, priced and written into the Day Ledger log;
the shop beside it shows exactly what the day is worth — sell the creel,
buy 5× bait (keys 1–6 choose), upgrade through 5 rods from Hazel Twig to the
Moonmere Master, and chase 8 quests ending with the Queen (+500c). Sounds are
synthesised with WebAudio; there are no assets and no network requests.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` statically).
Mouse aims and casts, hold mouse/SPACE to reel, 1–6 bait, S sell, B buy bait,
R upgrade rod, H help, P pause.

## Run the entry program

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Writes `out/dossier.json` plus copies of `game/` and `screenshots/`
(4 screenshots, 1280×720, real headless renders of the game).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
