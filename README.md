# makefun-roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/koder-cok/makefun-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/koder-cok/makefun-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

**When the Mountain Calls** — a seeded ASCII roguelike. Cross nine connected
regions of one mountain pass, complete the seed's one quest (recover the relic /
break the curse / drive out the beast) by following its true clue, then return
through the changed pass — storm, rockfall, flooded ford, awakened beasts.
Enemies telegraph their strike tile; every encounter is a tactical choice
(strike / shove into hazard / gear / retreat), and gear gates danger:
crampons for ice, lantern for dark, bell for wolves, salt for curse,
rope for ford and scree, flask for altitude. Death ends the run.

Controls: arrows / WASD / vi-keys to move, `1`-`4` to choose in an encounter,
`g` take gear, `?` help, `r` restart seed, `n` new seed (after a run ends).
Seed via `?seed=anything`. Original ASCII art & code; no external assets.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>

## Design notes

Every ordinary encounter is a readable tactical choice: the foe telegraphs
the tile it will strike, and you answer with a strike, a shove into the
terrain hazard, the gear that counters that foe, or a retreat that trades
ground for safety. Gear is not stat padding — rope, bell, crampons, lantern,
salt and flask each answer one named danger of the pass, and the panel says
whether what you carry answers the danger of the region you stand in. The
quest clue is always true, and the way home is not the way you came: rockfall
closes the old trail, the ford floods, and sleeping beasts wake.
