# The Game Forge

Small daily games. **A Piano für Elise**: lower a grand piano down a building on one rope, and hear Für Elise played on whatever’s left of it. **The Lineup**: five friends arrive one at a time, and you rank them without knowing who's next. **Cutting Chai**: two friends, two odd glasses, pour them the same chai. **Slightly Bigger**: how many things fit between a grain of rice and the Moon? **Clean Deck Daily**: one solitaire deal a day on a 3D table. All are new every day. Play them at [thegameforge.win](https://thegameforge.win).

Published by [KnightShift Labs](https://byknightshift.com). The code was written mostly by Claude (an AI assistant made by Anthropic) and is reviewed and released by KnightShift Labs. Licensed under the GNU AGPL-3.0-or-later (see `LICENSE`); the names, logos, The Lineup's puzzles and the `clean-deck/` folder are not covered by it, and work by other people keeps its own licence (see `piano-fur-elise/licences.txt`, `slightly-bigger/licences.txt` and `fonts/LICENSE-fonts.txt`).

## Documents

| Page | What it covers |
| --- | --- |
| [CHANGELOG.md](CHANGELOG.md) | What changed in each release |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the site and each game are built, and where things are |
| [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md) | Keyboard, screen reader and display support, game by game, with the gaps |
| [docs/BROWSERS.md](docs/BROWSERS.md) | Which browsers work, and the known limits |
| [tests/README.md](tests/README.md) | How to run the tests, and what they don't cover |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Reporting problems and sending changes |

## Run it

Nothing to install. From this folder, start any static file server, for example:

```
python3 -m http.server 8000
```

then open `http://localhost:8000`.

## Versions

The version is in `package.json` and at the top of the changelog: the first number for a change that breaks something players rely on (such as losing a streak), the second for something new, the third for fixes. The `?v=` number on files is separate. It only tells browsers to fetch new copies, and goes up with every release.

## Honest limits

The Lineup's facts were collected by an AI from public pages and not checked one by one by a person, so a few may be wrong. The repository is public, so future days of A Piano für Elise, The Lineup, Cutting Chai and Slightly Bigger can be worked out from it. The rest are in [docs/BROWSERS.md](docs/BROWSERS.md).
