# THORNWARD — Leaf & Steel

![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600.svg)
![rank](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/helloESA/thornward-tactics/rank.svg)
![reward](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/helloESA/thornward-tactics/reward.svg)

A painterly turn-based tactics campaign built for the
[make.fun "best turn-based tactics game" bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261214-1600).

**Plant living thorn hedges — terrain you grow yourself.** Every hedge starts
as a seedling, grows into a thorn wall that blocks movement and bites back at
attackers beside it, then blooms into a ward that heals your wardens. The
Ashen Court is coming through the dying Dusk Hedge; hold sixteen stands
against it, from the first goblin spearhands to the Hedge-Eater itself.

## What's inside

- **16 warden classes**, each with a signature skill (Rain of Barbs, Duri
  Lindung thorn shield, root snares, dawn heals, and more)
- **16 campaign missions** — rout, defend, escape, seize, and boss stands,
  each with its own intro card and enemy force
- **48 wares** in the travelling hedge-market: weapons, armour, consumables
- **44 named foes** with intents, skills, and a planning AI that targets the
  weak, heals its own, and chops through your hedges when blocked
- **12 terrains** — thornwood, moss, ruins, rivers, bridges, hills, poison
  bog, ember fields, frozen mere, dunes, hedge altars — with move costs,
  defence/avoid bonuses, and end-of-activation effects
- Initiative turn order, full damage forecast before you strike (damage, hit,
  crit, counter, thorn reflect), danger-zone overlay, enemy intent icons
- Deploy your squad, level up, promote at level 5, optional permadeath
- Painted storybook look: parchment panels, gold stitching, Cinzel logo,
  Fredoka/Nunito UI, procedural WebAudio music and effects
- Mouse + full keyboard (arrows/WASD, Enter/Z, Esc/X, Tab, Shift+D danger,
  E wait), progress saved in your browser, reduced-motion respected

## Play

Open `game/index.html` in a desktop browser — fully offline, no build step —
or serve the folder: `node serve.ts` then http://localhost:8080.

## Layout

- `game/` — the static game (ES modules split by job: data, engine, AI,
  board/sprite rendering, panels, audio, assets)
- `screenshots/` — four renders of the game itself
- `main.ts` — hands the entry in (copies `game/` + `screenshots/` to
  `/output`, writes `dossier.json` via `vendor/makefun-game.ts`)

Painted prop and icon art adapted from the JaySpiffy medieval-fantasy asset
packs (commercial use permitted; resized to webp). Fonts: Cinzel, Fredoka,
Nunito (SIL OFL). Code MIT — see `LICENSE`.
