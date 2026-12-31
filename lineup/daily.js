// The Lineup: works out each day's puzzle from the date and the fact tables. No server, no key, nothing to run.
// Everyone gets the same five on the same date, and any past day can be worked out again.
import { TABLES } from "./tables.js?v=16";
import { dayNumber, addDays } from "/assets/forge.js?v=16";

export const FIRST = "2026-12-29"; // earlier days are files in /lineup/puzzles/

// Which tables take turns, and from which day number. To add tables later, add a new era with a future start. Never edit one that has begun.
export const ERAS = [
  { start: 209, order: ["speed", "pixar", "rivers", "inventions", "buildings", "toys", "planet-year", "albums", "countries", "novels", "sleep", "consoles", "islands", "presidents", "bridges", "marvel", "world-size", "olympics", "pregnancy", "companies", "capitals", "disney", "lake-depth", "social", "reigns", "video-games", "gravity", "childrens-books", "small-countries", "bond", "console-sales", "buildings-year", "states", "moons", "world-cups", "volcanoes", "mass", "bridges-year", "lake-area", "planet-day"] },
];

const TRIES = 400;
// How far apart the five are, Monday to Sunday: 1 is the widest (easiest) set the table can give, 0 the tightest.
const EASE = [.95, .85, .7, .6, .45, .3, .12];

function rng(seed) {
  let a = Math.imul(seed, 2654435761) | 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const comma = v => { const [a, b] = String(v).split("."); return a.replace(/\B(?=(\d{3})+$)/g, ",") + (b ? "." + b : ""); };
const FORMAT = {
  year: v => String(v), km: v => comma(v) + " km", m: v => comma(v) + " m", days: v => `about ${v} days`, edays: v => comma(v) + " Earth days",
  hours: v => comma(v) + " hours", ms2: v => v.toFixed(1) + " m/s²", mil: v => v + " million", kmh: v => v + " km/h",
  km2: v => (v >= 1e6 ? (v / 1e6).toFixed(2) + " million" : comma(v)) + " km²",
};
export const display = (table, item) => item[2] || FORMAT[table.fmt](item[1]);

// Distance between two neighbours, in the table's own terms. Below 1 is too close to be fair.
export function apart(table, a, b) {
  if (table.fmt === "year") return (a[1] - b[1]) / table.gap;
  return Math.min(Math.log(a[1] / b[1]) / table.gap, table.abs ? (a[1] - b[1]) / table.abs : Infinity);
}
const tightest = (table, five) => { let m = Infinity; for (let i = 1; i < 5; i++) m = Math.min(m, apart(table, five[i - 1], five[i])); return m; };

function turn(day) {
  let era = ERAS[0];
  for (const e of ERAS) if (day >= e.start) era = e;
  const i = day - era.start, n = era.order.length;
  return { era, id: era.order[((i % n) + n) % n] };
}

const memo = new Map();
// The five items for a day number. weekday: 0 is Monday.
function five(day) {
  if (memo.has(day)) return memo.get(day);
  const { era, id } = turn(day), table = TABLES[id], n = table.items.length, rand = rng(day);
  // what this table showed the last two times, so it does not show it again
  const before = [1, 2].map(k => day - k * era.order.length).filter(d => d >= era.start).map(d => new Set(five(d).map(i => i[0])));
  const seen = new Set(), sets = [];
  for (let t = 0; t < TRIES; t++) {
    const pick = new Set(); while (pick.size < 5) pick.add(Math.floor(rand() * n));
    const at = [...pick].sort((a, b) => a - b), key = at.join();
    if (seen.has(key)) continue; seen.add(key);
    const set = at.map(i => table.items[i]), room = tightest(table, set);
    if (room >= 1) sets.push({ set, room });
  }
  sets.sort((a, b) => a.room - b.room);
  const weekday = (day + 2) % 7, target = EASE[weekday] * (sets.length - 1), reach = Math.max(4, sets.length * .12);
  const near = sets.filter((s, i) => Math.abs(i - target) <= reach);
  const shared = s => before.reduce((sum, b, k) => sum + s.set.filter(i => b.has(i[0])).length * (k ? 1 : 2), 0);
  let best = near[0], low = Infinity;
  for (const s of near) { const c = shared(s); if (c < low) { best = s; low = c; } }
  memo.set(day, best.set);
  return best.set;
}

export function puzzleFor(date) {
  const day = dayNumber(date), { id } = turn(day), table = TABLES[id];
  return {
    table: id, category: table.cat, question: table.q, criteria: table.crit, order: "desc", src: table.src,
    items: five(day).map(i => ({ name: i[0], value: i[1], display: display(table, i) })),
  };
}
export const categoryFor = date => TABLES[turn(dayNumber(date)).id].cat;

// The two neighbours that were hardest to tell apart, for the line under the result.
export function closest(puzzle) {
  const table = TABLES[puzzle.table]; if (!table) return null;
  let pair = null, low = Infinity;
  const all = puzzle.items.map(i => [i.name, i.value, i.display]).sort((a, b) => b[1] - a[1]);
  for (let i = 1; i < 5; i++) { const d = apart(table, all[i - 1], all[i]); if (d < low) { low = d; pair = [all[i - 1], all[i]]; } }
  return pair;
}

// Every generated day before today, newest first.
export function daysBefore(today) { const out = []; for (let d = addDays(today, -1); d >= FIRST; d = addDays(d, -1)) out.push(d); return out; }
