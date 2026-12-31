# How The Game Forge is built

There is no server, no account and no build step. The site is plain HTML, CSS and JavaScript on GitHub Pages, behind Cloudflare, and a push to `main` publishes it. Each game works out its day from the date, so nothing has to be generated and nothing can run out.

## Rules every page follows

- A strict security policy: scripts, styles, pictures and fonts come only from this site. The one exception is Cloudflare's cookie-free visit counter.
- Results are kept in the browser's local storage and never sent anywhere. A page must still work when storage is empty, damaged or blocked.
- Days already played never change. Each game has a test that fails if one does.

## The Lineup

- `lineup/daily.js` turns the date into a puzzle: 40 fact tables take turns, and five things are picked from the day's table. Nothing has to be generated, and there is no key or scheduled job.
- The five are far apart on Mondays and close together on Sundays. A table avoids the things it showed the last two times.
- `lineup/tables.js` holds the facts, each table with the page it came from. They were gathered by Claude on 27 December 2026. Most never change; recheck consoles sold, buildings and moons once a year.
- Fixing a wrong number is fine. Adding or removing things in a table, or changing an era that has begun, rewrites days people have already played. To add tables, add a new era with a future start in `daily.js`. `tests/lineup-daily.test.mjs` fails if a day moves.
- Days before 29 December 2026 are files in `lineup/puzzles/`.
- Stats and streaks live in the browser's local storage. Nothing about players is sent anywhere.

## Cutting Chai

- `cutting-chai/daily.js` turns the day number into five rounds with a seeded formula, so everyone gets the same day and nothing has to be generated or committed.
- Day 1 is `LAUNCH` in that file (months count from 0). Changing it, the glasses, the round formula or the pour timing rewrites days people have already played. `tests/chai-daily.test.mjs` fails if a day moves.
- The stall's Holi and Diwali looks are dated per year in `FEST` in `game.js`, and are set for 2027 only.
- Results, streaks and unlocks live in local storage under keys that start with `chai_`.

## Slightly Bigger

- `slightly-bigger/things.js` holds every thing the game knows: picture, longest side in metres, a number, then its names. In the number, 1 means the size is fixed (landmarks, planets, countries, standard sizes) and 2 means it is understood when typed but never suggested.
- Countries, US states and most cities are measured from [Natural Earth](https://www.naturalearthdata.com) maps. Everyday sizes are typical figures, shown with "about". Corrections are welcome: change the number, keep the list in order of size, and run the tests.
- `daily.js` turns the date into a pair. Day 1 is `LAUNCH` (months count from 0). Changing it, or either list in that file, rewrites days people have already played. `tests/bigger.test.mjs` fails if a day moves.
- `lib/three.js` is [three.js](https://threejs.org) 0.188.0 cut down to the parts the game uses. The pictures are Microsoft's [Fluent Emoji](https://github.com/microsoft/fluentui-emoji), enlarged with Real-ESRGAN. Licences are in `slightly-bigger/licences.txt`.
- Results live in local storage under keys that start with `sb_`.

## Clean Deck Daily

- `clean-deck/` is a finished build, all rights reserved (see `clean-deck/LICENCE.txt`). Don't edit it here: its source is kept in a private repository, and the next build would undo the change.
- Results live in local storage under `cleandeckdaily.v1`. The hub reads that key to show today's result.

## Today's Forge

- `assets/today.js` reads the four games' own records and works out what was finished today, a streak that any one game keeps going, and the next game to suggest. Each game's result screen shows its card (`panel()`); the hub shows the full version.
- `tgf_days` remembers which games were finished on which day, as one small number per day (The Lineup 1, Cutting Chai 2, Slightly Bigger 4, Clean Deck Daily 8, added together). `tl_days` keeps The Lineup's score for each day, because that game only remembers its latest. Both drop days older than 400.
- Only the day's own game, finished on the day, counts. Past days, practice and Endless do not.
- Clean Deck Daily is never suggested in a browser that cannot draw 3D.

## Where things are

| Path | What it is |
| --- | --- |
| `index.html`, `assets/` | The hub and the shared design system (`forge.css`, `forge.js`) |
| `assets/feel.js` | Small touches the games share: hold to confirm, a button that leans towards a mouse, and a highlight that glides |
| `assets/today.js`, `today.css` | Today's Forge: what was finished today, the shared streak, the next game, and the picture to share |
| `assets/friends.js` | The cast both games share, and how to draw them |
| `lineup/` | The Lineup: page, styles, the queue (`line.js`), scoring, sound, facts (`tables.js`), day (`daily.js`) |
| `cutting-chai/` | Cutting Chai: page, styles, game, and the day generator |
| `slightly-bigger/` | Slightly Bigger: page, styles, game (`app.js`), 3D world (`world.js`), rules (`core.js`), word list (`things.js`), day (`daily.js`), pictures (`art/`) |
| `clean-deck/` | Clean Deck Daily: the finished build |
| `lineup/puzzles/` | The Lineup's days before 29 December 2026, plus `index.json` (their list) |
| `scripts/` | The version stamp |
| `tests/` | Automated tests (see `tests/README.md`) |
| `docs/` | This page, accessibility, and browsers and known limits |
| `privacy.html`, `terms.html`, `status.html` | Privacy, terms, and a page that checks two things separately: today's games are in place, and this browser can open them |
| `sw.js` | Service worker (lets the site open offline) |
| `fonts/` | Inter, hosted here (SIL Open Font License). Apple devices use their own system font instead |

## Changing a style or a script

Browsers and Cloudflare keep old copies of `.css` and `.js` files for a while. After changing one, run:

```
node scripts/stamp.mjs
```

It raises the `?v=` number on every link and import (and in `sw.js`), so everyone gets the new files at once. A test fails if the numbers don't match.
