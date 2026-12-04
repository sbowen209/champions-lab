# Mega Heatran Lab

A study tool for CybertronVGC's Mega Heatran team (Team ID `W9GY2UQ8G6`) in **Pokémon Champions, Regulation M-D** (2 Dec 2026 – 3 Mar 2027).

Static site, no build step: open `index.html` or serve the folder (`python -m http.server`). Works on GitHub Pages as-is.

## What's in it

| Tab | What it does |
| --- | --- |
| Team | In-game style team sheet (Moves & More / Stats), editable sets, live speed benchmarks and biggest hits dealt/taken per Pokémon |
| Speed tiers | Your Pokémon vs every meta set, with Tailwind, Icy Wind, Trick Room, Unburden, Battle Bond and a custom checker |
| Damage calc | Full two-way calculator: Champions stat points, weather, terrain, screens, spread, crits, Helping Hand, multi-hit, KO odds with Sitrus/Sash |
| Matchups | Heatmap of all ~60 meta sets vs your six, both directions; click a cell to open the calc |
| Team preview | Enter their six: flags (weather, Trick Room, Ghosts, priority blockers…), scores Cybertron's four leads, shows who answers what |
| Game plan | His four lead combinations, watchouts, Mega Heatran notes, bring rates |
| Meta | Pikalytics Reg M-D top 50, cores, winning teams |
| His 11 games | Opponents and picks from the video; send any to the advisor |

## Mechanics

- Stats (level 50, IVs fixed): `HP = base + SP + 75`, `other = floor((base + SP + 20) × nature)`; 66 SP total, 32 max per stat.
- Damage: Gen 9 doubles formula with Smogon-style 4096 rounding. Checked against Cybertron's slide: Water Shuriken into Mega Heatran = 18.2–60.6% (slide: 18–60%).
- Mega Heatran: Fire/Steel, 91/120/106/175/141/67, Water Compaction (+2 Def per Water hit).

## Data sources

- Base stats and abilities: Serebii's Pokémon Champions dex (Dec 2026).
- Usage: Pikalytics, Champions VGC 2026 Reg M-D, read 4 Dec 2026.
- Game plan: CybertronVGC's video slides.
- Opposing spreads are estimates (usage sites don't publish them); edit them in the calc.

## Files

```
index.html     layout + styles
js/data.js     roster (314 forms), moves, type chart, items
js/meta.js     team, meta sets, usage, game log, game plan
js/calc.js     damage + speed engine
js/app.js      views
tests/         node smoke test (node tests/smoke.js)
```
