# Contributing to The Game Forge

Bug reports, wrong facts and ideas are all welcome.

## Reporting something

- A bug or an idea: open an issue. Say which game, which browser and device, and what [the status page](https://thegameforge.win/status.html) says under "This browser".
- A wrong fact or size: say which one, and link to a source.
- A security problem: don't open a public issue. Write to [hello@thegameforge.win](mailto:hello@thegameforge.win).

## Rules every change follows

- Nothing about a player's results leaves their device, and nobody has to sign in.
- A day people have already played never changes.
- No scripts, fonts or pictures from other sites.
- `clean-deck/` is a finished build. Changes made there are lost, so open an issue instead.

## Before you send a change

- `node --test tests/*.test.mjs` passes, and `node tests/e2e.cjs` if you changed a page (see [tests/README.md](tests/README.md)).
- After changing a style or a script, run `node scripts/stamp.mjs`.
- Add a plain-language line to `CHANGELOG.md` for anything a player would notice.
- Update `privacy.html` if what is stored or shared changes, and [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md) or [docs/BROWSERS.md](docs/BROWSERS.md) if what they say does.
- Work on a branch and open a pull request into `main`.

## Changing how something big works

When a game is added or removed, or the way puzzles are made changes, update these in the same change, because search engines and link previews keep old copies: each page's title, description and `og:` tags, `og.jpg`, `manifest.json`, `sitemap.xml`, `README.md`, the repository's description on GitHub, and `docs/ARCHITECTURE.md`. Then ask Google to index the front page again in Search Console.

## Licence and AI

Most of the code was written by Claude (an AI assistant made by Anthropic) and is reviewed and released by KnightShift Labs. AI-assisted contributions are welcome if you say so and understand what you send.

By opening a pull request you confirm that you have the right to submit the work, that you license it under the AGPL-3.0-or-later, and that KnightShift Labs may also license it under other terms, including commercial ones.
