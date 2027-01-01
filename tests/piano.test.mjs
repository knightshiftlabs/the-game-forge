// A Piano für Elise: its days, its rules, the music, and the piano in a link.
import test from "node:test";
import assert from "node:assert/strict";
import { building, Drop, KEYS, DT, PH, LAST, rng } from "../piano-fur-elise/core.js";
import { plan, dayOf, dateOf, weekday, LAUNCH } from "../piano-fur-elise/daily.js";
import { BARS, PARTS, NOTES, LENGTH, part, needed, through } from "../piano-fur-elise/score.js";
import { pack, unpack, roughly } from "../piano-fur-elise/link.js";

// A player who looks a second ahead and never misjudges it.
const clear = d => {
  const c = Object.assign(Object.create(Drop.prototype), d); c.rows = d.rows.map(o => ({ ...o })); c.keys = d.keys.slice(); c.cents = d.cents.slice(); c.events = []; c.log = []; c.r = rng(1); const n = c.hits, next = c.rows.find(o => !o.past && !o.hit);
  for (let i = 0; i < 1 / DT && next; i++) { c.step(c.y + PH / 2 > next.y - .3); if (c.hits > n) return false; if (next.past && !c.v) break; } return !next || !!next.past;
};
function perfect(d) {
  let go = null, look = 0, hold = false; for (let i = 0; !d.over && i < 120 * 90; i++) {
    if (i % 4 === 0) { const n = d.rows.find(o => !o.past && !o.hit), h = d.y - PH / 2; if (!n) hold = h > 1.9 || !d.v && h > 0 || d.v < 1.3 && h < .9; else if (go === n) hold = true; else if (h - (n.y + n.h) > 2.2) hold = true; else { hold = false; if (d.t >= look) { look = d.t + .05; if (clear(d)) { go = n; hold = true; } } } }
    d.step(hold);
  } return d;
}
const DAYS = 3670118142; // what the first 60 days add up to
const sum = s => { let a = 0; for (const c of s) a = (a * 31 + c.charCodeAt(0)) >>> 0; return a; };

test("days that have been played never change", () => {
  assert.deepEqual(LAUNCH, [2027, 0, 1]); assert.equal(dayOf(new Date(2027, 0, 1, 23, 59)), 1); assert.equal(dayOf(new Date(2027, 0, 2, 0, 1)), 2); assert.equal(dateOf(18).getDate(), 18);
  const days = Array.from({ length: 60 }, (_, i) => { const p = plan(i + 1); return building(p.seed, p.level); });
  assert.equal(sum(JSON.stringify(days)), DAYS);
});

test("Mondays are gentle and Sundays are nasty", () => { for (let n = 1; n < 30; n++) { assert.equal(plan(n).level, weekday(n) + 1); assert.equal(weekday(n), (dateOf(n).getDay() + 6) % 7); } assert.equal(plan(4).level, 1); assert.equal(plan(3).level, 7); });

test("every day can be finished without losing a key", () => { for (let n = 1; n <= 56; n++) { const p = plan(n), d = perfect(new Drop(building(p.seed, p.level))); assert.equal(d.over.left, KEYS, `day ${n}`); assert.ok(d.over.time < 36, `day ${n} takes ${d.over.time}`); } });

test("just holding on wrecks it, and waiting for ever leaves one key", () => {
  const p = plan(1), a = new Drop(building(p.seed, p.level)); while (!a.over) a.step(true); assert.ok(a.over.left < 30 && a.over.hits > 2);
  const b = new Drop(building(p.seed, p.level)); b.step(true); while (!b.over) b.step(false); assert.ok(b.over.snapped); assert.equal(b.left, 1); assert.ok(b.keys[LAST]); const c = new Drop(building(p.seed, p.level), { none: true }); c.step(true); while (!c.over) c.step(false); assert.equal(c.left, 0);
});

test("a run left halfway carries on exactly where it was", () => {
  const p = plan(6), one = new Drop(building(p.seed, p.level), { needed: needed(3) }), touch = i => i % 130 > 40 && i % 130 < 75; for (let i = 0; i < 700; i++) one.step(touch(i));
  const two = new Drop(building(p.seed, p.level), { needed: needed(3) }).replay(one.log, one.n); for (const k of ["x", "y", "v", "vx", "t", "clock", "left", "hits"]) assert.equal(two[k], one[k], k); assert.deepEqual(two.keys, one.keys); assert.deepEqual(two.cents, one.cents);
  for (let i = 700; i < 9000 && !one.over; i++) { one.step(touch(i)); two.step(touch(i)); } assert.deepEqual(two.over, one.over); assert.deepEqual(two.keys, one.keys);
});

test("the music: 103 bars that all add up, in 14 parts with nothing missing and nothing twice", () => {
  assert.equal(BARS.length, 104); BARS.forEach((bar, i) => bar.forEach(line => { const n = line.split(" ").filter(w => w[0] !== "~").reduce((a, w) => a + (+w.split(":")[1] || 12), 0); assert.equal(n, i === 0 ? 24 : i === 103 ? 48 : 72, `bar ${i}`); }));
  assert.ok(NOTES.every(n => n.k >= 0 && n.k < KEYS && n.len > 0 && n.at < LENGTH)); assert.equal(PARTS.length, 14); const all = through(0, PARTS.length); assert.equal(all.reduce((a, p) => a + p.notes.length, 0), NOTES.length); assert.deepEqual(all.flatMap(p => p.notes.map(n => n.at)).sort((a, b) => a - b), NOTES.map(n => n.at).sort((a, b) => a - b));
  assert.deepEqual(part(0).filter(n => n.hand).slice(0, 9).map(n => n.k + 21), [76, 75, 76, 75, 76, 71, 74, 72, 69]); for (let p = 0; p < PARTS.length; p++) { const last = Math.max(...part(p).map(n => n.at)) / 12 * .208; assert.ok(last > 7 && last < 15, `part ${p + 1} lasts ${last}`); assert.ok(part(p, false).length < part(p).length); }
});

test("a piano survives being sent as a link", () => {
  const r = rng(5); for (let i = 0; i < 400; i++) {
    const keys = Array.from({ length: KEYS }, () => r() < .7), cents = keys.map(k => (k && r() < .5 ? roughly(r() * 96 - 48) : 0)), p = { part: Math.floor(r() * 14), keys, cents, snapped: r() < .1, x: Math.round(r() * 30 - 15) / 5, time: Math.floor(r() * 50), hits: Math.floor(r() * 7), shirt: Math.floor(r() * 3) - 1, ...(i % 2 ? { day: 1 + Math.floor(r() * 3000) } : { seed: Math.floor(r() * 2 ** 29), level: 1 + Math.floor(r() * 12) }) };
    const s = pack(p), q = unpack(s); assert.match(s, /^[\w-]{24,64}$/); assert.match(s, /e$/); assert.ok(q, s); assert.deepEqual(q.keys, keys); for (const k of needed(p.part)) assert.equal(q.cents[k], keys[k] ? cents[k] : 0); for (const k of ["part", "snapped", "time", "hits", "shirt", "day", "seed", "level"]) assert.equal(q[k], p[k], k); assert.ok(Math.abs(q.x - p.x) < 1e-9); assert.equal(q.left, keys.filter(Boolean).length);
  }
});

test("damaged, shortened and made-up links are refused", () => {
  const p = { day: 9, part: 2, keys: new Array(KEYS).fill(true), cents: new Array(KEYS).fill(0), x: 0, time: 14, hits: 1 }, s = pack(p); assert.ok(unpack(s)); let through_ = 0;
  for (let i = 0; i < s.length - 1; i++) for (const c of "Aq9-_") { if (s[i] === c) continue; if (unpack(s.slice(0, i) + c + s.slice(i + 1))) through_++; } assert.ok(through_ <= 4, `${through_} slipped through`);
  for (const bad of ["", "e", "hello", s.slice(1), s.slice(0, -4) + "e", s + s, "A".repeat(40) + "e", null, undefined, 7, "<script>alert(1)</script>e"]) assert.equal(unpack(bad), null);
});
