# Tests

## Quick tests

Needs Node 20 or newer and nothing else:

```
node --test tests/*.test.mjs
```

| File | What it protects |
| --- | --- |
| `lineup-daily.test.mjs` | The Lineup's days: none that has begun may change |
| `scoring.test.mjs` | The Lineup's scores, streaks and share text |
| `chai-daily.test.mjs` | Cutting Chai's days |
| `bigger.test.mjs` | Slightly Bigger's word list, rules and days |
| `today.test.mjs` | Today's Forge: what counts as finished, the shared streak, the next game, damaged records |
| `stamp.test.mjs` | One `?v=` number everywhere, a complete offline list, and a changelog entry for the current version |

## Browser tests

Plays every game in Chrome on a pretend date, at phone size, with the real security policy:

```
npm i -D playwright
npx playwright install chromium
node tests/e2e.cjs
```

## Not covered

- Safari and Firefox
- Real phones, vibration, and the phone's own share sheet
- Screen readers in use, and colour contrast
- Clean Deck Daily's rules. They are tested in its private repository
