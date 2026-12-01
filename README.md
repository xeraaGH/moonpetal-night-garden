[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/xeraaGH/moonpetal-night-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/xeraaGH/moonpetal-night-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# Moonpetal — a night garden

A walled garden that only wakes up after dark. You tend twelve beds under the moon for
28 nights, four seasons of seven. Plant by lamplight, water before the soil dries, pick
before the crop spoils — and watch the moon, because the moonpetal only grows while it
is lit.

## How it plays

- **Six crops, six schedules.** Quick Sprout pays in two days; Moonpetal takes seven and
  only grows on bright-moon nights, but it is worth 80 coins a head.
- **Soil remembers.** Every bed carries its own moisture and nutrients from one day to the
  next. Watering adds moisture, nights dry it out, and a crop only grows on damp, fed soil.
  Harvesting eats nutrients; compost puts them back.
- **Seasons choose for you.** Each season pays double for one crop — carrots in spring,
  tomatoes in summer, melons in autumn, moonpetal in winter. Plant now, or hold the bed
  for the bonus.
- **Spoilage is a resource.** A ripe crop left two nights too long spoils. Compost it, and
  the rot becomes the food the next planting needs.
- **A day ends cleanly.** One button, one summary: what grew, what you picked, what you
  earned, what spoiled, and how the season stands.

## Controls

Mouse and keyboard. Click a seed in the seed box (or press 1–6), click a bed to plant.
Watering can (W) waters a bed; compost (C) feeds one or clears a spoiled crop. Click a
ripe crop — the ones glowing gold — to pick it. Enter ends the day.

## Running it

Serve `game/` with any static server — `node serve.ts` puts it on
http://localhost:8080 — and open it in desktop Chrome. No network, no build step, no
assets beyond the files here. All art is drawn in code; all sounds are synthesised in
the browser.

## Layout

- `game/index.html` + `game/css/style.css` — the page and its frame
- `game/js/crops.js` — the six crops, their prices, the season bonus
- `game/js/calendar.js` — seasons, moon phases, the full-moon count
- `game/js/soil.js` — moisture, nutrients, compost, spoilage
- `game/js/state.js` — the rules: planting, watering, harvest, the day's end
- `game/js/render.js` — every pixel: beds, plants, seed box, calendar
- `game/js/input.js` — mouse and keyboard
- `game/js/audio.js` — small synthesised sounds
- `game/js/shots.js` — the four staged screenshot scenes
- `game/js/main.js` — boot and the frame loop
- `main.ts` — copies `game/` and `screenshots/` to `/output`, writes `dossier.json`

Built for the [Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200)
bounty on make.fun. License: MIT.
