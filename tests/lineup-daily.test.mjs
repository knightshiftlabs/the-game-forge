// The Lineup's facts and its day picker. Run with:  node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
// the game imports with site paths and ?v= numbers; point those at the files
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n) { const p = s.split("?")[0]; return n(p.startsWith("/assets/") ? ${JSON.stringify(new URL("..", import.meta.url).href)} + p.slice(1) : p, c); }`));
const { puzzleFor, FIRST, ERAS, apart, closest, daysBefore, display } = await import("../lineup/daily.js");
const { TABLES } = await import("../lineup/tables.js");
const { cleanPuzzle, scaleOf, arrivalOrder } = await import("../lineup/scoring.js");
const { addDays, dayNumber } = await import("../assets/forge.js");
// Some of the days players will get. If this fails after an edit, the edit has changed days that may already have been played.
const PINNED = [
  ["2026-12-29","Hare, Pet cat, Gentoo penguin, Sloth, Garden snail"],
  ["2026-12-30","Lightyear, Soul, Up, A Bug's Life, Toy Story"],
  ["2026-12-31","Amazon, Yellow River, Niger, Volga, Indus"],
  ["2027-01-01","Hovercraft, Television, Vacuum cleaner, Dishwasher, Telephone"],
  ["2027-01-02","Merdeka 118, Lotte World Tower, One World Trade Center, Petronas Towers, Empire State Building"],
  ["2027-01-03","Furby, Matchbox cars, Scrabble, Slinky, Teddy bear"],
  ["2027-01-04","Uranus, Saturn, Jupiter, Earth, Mercury"],
  ["2027-01-18","Nairobi, Kathmandu, Madrid, Prague, Paris"],
  ["2027-02-07","Peregrine falcon, Greyhound, Zebra, Fastest human, Chicken"],
  ["2027-02-08","Elemental, Finding Dory, Toy Story 3, Cars, Finding Nemo"],
  ["2027-04-03","Eternals, Avengers: Infinity War, Doctor Strange, Age of Ultron, Guardians of the Galaxy"],
  ["2027-07-17","Kangaroo, Giraffe, African elephant, Giant tortoise, Garden snail"],
  ["2028-02-02","Golden eagle, Cheetah, Fastest human, Gentoo penguin, Pig"],
];
const span = n => Array.from({ length: n }, (_, i) => addDays(FIRST, i));

test("facts: every table is complete, in order, sourced, and short enough to show", () => {
  assert.equal(Object.keys(TABLES).length, 40);
  for (const [id, t] of Object.entries(TABLES)) {
    assert.ok(t.items.length >= 8, id); assert.match(t.src, /^https:\/\//, id);
    assert.equal(new Set(t.items.map(i => i[0])).size, t.items.length, id);
    t.items.forEach((i, k) => {
      assert.ok(i[0].length <= 24, i[0]); assert.ok(Number.isFinite(i[1]) && i[1] > 0, i[0]);
      if (k) assert.ok(t.items[k - 1][1] >= i[1], `${id}: ${i[0]}`);
      if (t.fmt === "year") assert.ok(Number.isInteger(i[1]) && i[1] >= 1600 && i[1] <= 2026, i[0]);
      assert.doesNotMatch(display(t, i), /undefined|NaN/, i[0]);
    });
    assert.match(t.q, t.fmt === "year" ? /from newest to oldest$/ : /^Rank these 5 .* (from .* to|to) /, id);
  }
});

test("four years of days: always five fair, different things, and the same answer every time", () => {
  for (const d of span(1461)) {
    const p = puzzleFor(d), t = TABLES[p.table], c = cleanPuzzle(p);
    assert.ok(c, d);
    const at = p.items.map(i => t.items.find(x => x[0] === i.name));
    for (let i = 1; i < 5; i++) assert.ok(apart(t, at[i - 1], at[i]) >= 1, `${d} ${p.table}`);
    assert.equal(scaleOf(c).kind, t.fmt === "year" ? "time" : "bar", d);
    assert.equal(arrivalOrder(c.items, dayNumber(d)).length, 5);
    assert.ok(closest(p));
  }
  assert.deepEqual(puzzleFor("2027-03-03"), puzzleFor("2027-03-03"));
});

test("a topic rests for 40 days, never follows its own kind, and rarely shows the same things again", () => {
  const all = span(400).map(puzzleFor);
  all.forEach((p, i) => { if (i) assert.notEqual(p.category, all[i - 1].category, addDays(FIRST, i)); if (i >= 40) assert.equal(p.table, all[i - 40].table); });
  let same = 0, shared = 0, n = 0;
  for (let i = 40; i < 400; i++) { const a = new Set(all[i - 40].items.map(x => x.name)), k = all[i].items.filter(x => a.has(x.name)).length; if (TABLES[all[i].table].items.length >= 15) { shared += k; n++; if (k === 5) same++; } }
  assert.equal(same, 0); assert.ok(shared / n < 1, `shared on average: ${shared / n}`);
});

test("Mondays are easier than Sundays", () => {
  const room = {};
  for (const d of span(1400)) { const p = puzzleFor(d), t = TABLES[p.table], c = closest(p).map(x => t.items.find(i => i[0] === x[0])); (room[new Date(d + "T00:00Z").getUTCDay()] ||= []).push(apart(t, ...c)); }
  const mid = a => [...a].sort((x, y) => x - y)[a.length >> 1], m = [1, 2, 3, 4, 5, 6, 0].map(k => mid(room[k]));
  assert.ok(m[0] > m[3] && m[3] > m[6] && m[0] > m[6] * 1.5, m.join());
});

test("days that have been given out never move", () => {
  assert.equal(FIRST, "2026-12-29"); assert.equal(ERAS[0].start, dayNumber(FIRST));
  const got = Object.fromEntries(PINNED.map(([d]) => [d, puzzleFor(d).items.map(i => i.name).join(", ")]));
  assert.deepEqual(got, Object.fromEntries(PINNED));
});

test("past days: everything from the first one up to yesterday", () => {
  assert.deepEqual(daysBefore("2026-12-27"), []); assert.deepEqual(daysBefore("2026-12-31"), ["2026-12-30", "2026-12-29"]);
});
