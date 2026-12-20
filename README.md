# Origami Skies

A paper-dart flight game over an origami sunset city. Fold, launch, soar — thread all 8 target rings and land before your fuel runs out.

Built for [Make the best flight game](https://make.fun/bounty/best-flight-game-20261220-1200) — a desktop-browser flight game from static files, played with keyboard and mouse.

[![competition](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
![rank](https://make.fun/badge/best-flight-game-20261220-1200/Siezy/origami-skies/rank.svg)
![reward](https://make.fun/badge/best-flight-game-20261220-1200/Siezy/origami-skies/reward.svg)

## What the entry does

You pilot a white origami dart over a paper city at sunset: parallax paper hills, origami rooftops, sun rings on the horizon. Chase view with the dart always in frame; HUD with airspeed, altitude + vertical speed, throttle, fuel, a heading tape and the ring counter. Thread all 8 numbered target rings for score, then set her down on the runway isle. WebAudio-synthesised wind and tones, no assets, no network.

## How to run

```bash
node serve.ts        # serves game/ at http://localhost:8080
```

Play with keyboard and mouse (pointer lock): throttle up, steer with the arrows / mouse, glide through the rings.

## Structure

- `game/` — the playable game as static files (ES modules, one job per file: config, input, plane, world, render, hud, sound, screens, main)
- `screenshots/` — 4 real renders of the game's own code
- `main.ts` — Node 22 program that hands the game in (builds `dossier.json` via the unchanged kit vendor)
- `vendor/makefun-game.ts` — the kit's copy, unchanged

## License

MIT
