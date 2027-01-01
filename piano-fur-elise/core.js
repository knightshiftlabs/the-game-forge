// A Piano für Elise: the rules, with no drawing in them, so the tests can play too.
// One control. Hold: the rope runs. Let go: you grab it. The piano swings on its own; you only choose when it drops.
export const FLOOR = 3, GROUND = 5, FLOORS = 14, PW = 2.6, PH = 1.7, VMAX = 7.5, DT = 1 / 120, KEYS = 88, LAST = 55; // LAST: the E she keeps if the rope goes
export const TOP = GROUND + FLOORS * FLOOR, PIVOT = TOP + 3.4, START = TOP - .2, INSET = .14, SUNDAY = 7;

export const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// What can stick out of the wall, by how hard the building is (1 is a Monday, 7 a Sunday; Endless goes on past that).
// bal: a balcony. awn: an awning. win: a neighbour opens up. crd: a window cleaner. gap: washing both sides. flg: a flag swinging across. pair: balconies both sides.
const POOL = [
  ["awn", "win", "bal", "awn", "bal", "win"],
  ["awn", "win", "crd", "bal", "awn", "win"],
  ["awn", "win", "crd", "gap", "bal", "win"],
  ["flg", "win", "crd", "gap", "awn", "bal"],
  ["flg", "win", "crd", "gap", "bal", "flg"],
  ["flg", "win", "crd", "gap", "pair", "awn"],
  ["flg", "win", "crd", "pair", "crd", "flg"],
];

// The same number and level always give the same building and the same wind.
export function building(seed, level = 1) {
  const r = rng(Math.imul(seed + 17, 2654435761)), d = clamp((level - 1) / 6, 0, 1), more = Math.max(0, level - SUNDAY + 1) * .045, bag = [...POOL[clamp(level, 1, SUNDAY) - 1]], rows = []; let side = r() < .5 ? -1 : 1;
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  const kinds = ["bal", r() < .5 || level < 3 ? "bal" : "awn", ...bag.slice(0, 5)]; // the first two only ever reach from one side
  kinds.forEach((kind, i) => {
    const y = GROUND + (FLOORS - 2 - i * 2) * FLOOR + .5, far = clamp(.3 + i * .08 + d * .34 + more + (r() - .5) * .25, 0, 1.15), o = { kind, y, i, hit: false }, p = r(), q = r(), s = r();
    if (s < .78) side = -side;
    if (kind === "bal") Object.assign(o, { side, edge: -1.05 + far * (1.5 + d * .35), h: 1.15 }); // how far past the middle it reaches
    if (kind === "awn") Object.assign(o, { side, edge: -1.15 + far * (1.5 + d * .35), h: .8 });
    if (kind === "win") Object.assign(o, { x: [-1, 0, 1][Math.floor(p * 3)] * 3.5, w: 1.9, h: 1.5, open: 0, since: -1, y: y + .5 });
    if (kind === "crd") Object.assign(o, { w: 2.5, h: 1.25, period: 5.6 - d * 1.3, phase: p * 6.28 });
    if (kind === "gap") Object.assign(o, { gap: 5.9 - d * .5 - more * 1.2, h: 1.1 });
    if (kind === "pair") Object.assign(o, { gap: 5.75 - d * .4 - more * 1.2, h: 1.15 });
    if (kind === "flg") Object.assign(o, { reach: 2.7 + d * .3, h: 1.1, period: 6.4 - d * 1.2, phase: q * 6.28 });
    rows.push(o);
  });
  const gusts = []; let t = 0; while (t < 90) { const len = 3.4 + r() * 3, k = r(); gusts.push({ t, a: k < .2 ? 1.75 + d * .2 : k < .72 ? 2.6 + d * .25 : 3.25 + d * .3 }); t += len; }
  return { seed, level, rows, gusts, rope: Math.max(26, 44 - d * 7 - more * 16), phase: r() < .5 ? -1 : 1, hitSeed: Math.floor(r() * 1e9) };
}

export const period = len => 2.35 + len / 50 * 1.5;
export const cradle = (o, t) => 3.5 * Math.sin(t * 2 * Math.PI / o.period + o.phase);
export const flag = (o, t) => Math.PI / 2 * Math.sin(t * 2 * Math.PI / o.period + o.phase); // the angle of the pole it hangs from: 0 points at you
// The boxes that are in the way right now: [left, right, bottom, top]
export function boxes(o, t) {
  const b = o.y, c = o.y + o.h;
  if (o.kind === "bal" || o.kind === "awn") return [o.side < 0 ? [-6.4, o.edge, b, c] : [-o.edge, 6.4, b, c]];
  if (o.kind === "gap" || o.kind === "pair") return [[-6.4, -o.gap / 2, b, c], [o.gap / 2, 6.4, b, c]];
  if (o.kind === "crd") { const x = cradle(o, t); return [[x - o.w / 2, x + o.w / 2, b, c]]; }
  if (o.kind === "flg") { const x = o.reach * Math.sin(flag(o, t)); return [[Math.min(0, x) - .1, Math.max(0, x) + .1, b, c]]; }
  return o.open > .55 ? [[o.x - o.w / 2, o.x + o.w / 2, b, c]] : [];
}

export class Drop {
  // needed: the keys today's music uses. keys and cents: a piano that has already been through something. none: it can lose every key.
  constructor(b, { needed = [], keys, cents, none = false } = {}) {
    this.b = b; this.t = 0; this.y = START; this.v = 0; this.x = b.phase * 1.2; this.vx = 0; this.wind = 1.4; this.going = false; this.rope = 1; this.strands = 3; this.over = null; this.snapped = false; this.events = []; this.hits = 0; this.fast = 0; this.n = 0; this.log = []; this.was = false; this.shirt = 0;
    this.rows = b.rows.map(o => ({ ...o })); this.keys = keys ? keys.slice() : new Array(KEYS).fill(true); this.cents = cents ? cents.slice() : new Array(KEYS).fill(0); this.r = rng(b.hitSeed); this.clock = 0; this.needed = new Set(needed); this.none = none; this.began = this.left;
  }
  get left() { return this.keys.reduce((n, k) => n + (k ? 1 : 0), 0); }
  say(type, more) { this.events.push({ type, t: this.t, ...more }); }
  lose(n, where, hard) { // where: -1 the low end, 1 the high end
    const gone = [], mid = 43.5 + where * 30, keep = i => !this.none && i === LAST; n = Math.min(n, this.none ? this.left : this.left - 1);
    for (let k = 0; k < n; k++) {
      let sum = 0; const w = this.keys.map((a, i) => { const q = a && !keep(i) ? Math.exp(-(((i - mid) / 30) ** 2)) * (this.needed.has(i) ? 2.2 : 1) + .03 : 0; sum += q; return q; });
      let u = this.r() * sum, i = 0; while (i < 87 && (u -= w[i]) > 0) i++; if (!this.keys[i] || keep(i)) { i = this.keys.findIndex((a, j) => a && !keep(j)); if (i < 0) break; } this.keys[i] = false; gone.push(i);
    }
    for (const i of this.needed) if (this.keys[i] && this.r() < .4) this.cents[i] = clamp(this.cents[i] + (this.r() < .5 ? -1 : 1) * (8 + this.r() * 26 * hard), -48, 48); // what's left goes out of tune
    return gone;
  }
  step(hold) {
    if (this.over) return;
    if (hold !== this.was) { this.was = hold; this.log.push(this.n); } this.n++; // enough to play the same run again, exactly
    const dt = DT, b = this.b; this.t += dt; if (hold && !this.going) { this.going = true; this.t = 0; this.say("go"); }
    // the rope gives you a fixed time from your first touch
    if (this.going && !this.snapped) {
      this.clock += dt; this.rope = Math.max(0, 1 - this.clock / b.rope); const s = Math.ceil(this.rope * 3);
      if (s < this.strands) { this.strands = s; if (s) this.say("strand", { left: s }); else { this.snapped = true; this.say("snap"); } }
    }
    if (this.snapped) this.v += 26 * dt;
    else if (hold) this.v = Math.min(VMAX, this.v + 10 * dt);
    else if (this.v > 0) { this.v = Math.max(0, this.v - 24 * dt); if (!this.v) { if (this.fast > 2.5) this.say("grab", { v: this.fast }); this.fast = 0; } }
    this.fast = Math.max(this.fast, this.v); this.y -= this.v * dt;
    // the swing: a pendulum that gets slower as the rope gets longer, kept going by the wind
    const w = 2 * Math.PI / period(PIVOT - this.y); let g = b.gusts[0]; if (this.going) for (const q of b.gusts) if (q.t <= this.t) g = q;
    if (g !== this.gust) { if (this.gust) this.say("gust", { a: g.a }); this.gust = g; }
    this.wind += (g.a - this.wind) * dt * .9;
    const amp = Math.hypot(this.x, this.vx / w) || .01;
    this.vx += (-w * w * this.x + (Math.min(this.wind, .4 + .3 * (PIVOT - this.y)) - amp) * 1.1 * this.vx / Math.max(amp, .4)) * dt;
    this.x += this.vx * dt;
    for (const o of this.rows) {
      if (o.kind === "win") this.neighbour(o, dt);
      if (o.hit) continue; const hw = PW / 2 - INSET, hh = PH / 2 - INSET * .6;
      if (this.y - hh > o.y + o.h + .1) continue;
      if (this.y + hh < o.y) { if (!o.past) { o.past = true; this.say("past", { row: o.i, near: o.near ?? 9 }); } continue; }
      for (const q of boxes(o, this.t)) if (this.x + hw > q[0] && this.x - hw < q[1] && this.y + hh > q[2] && this.y - hh < q[3]) { this.bump(o, q); break; } else if (this.y + hh > q[2] && this.y - hh < q[3]) o.near = Math.min(o.near ?? 9, Math.max(q[0] - this.x - hw, this.x - hw - q[1]));
    }
    if (this.y <= PH / 2) { this.y = PH / 2; this.land(); }
  }
  // Somebody hears a noise, puts the light on, and throws the window open. They get bored and close it again.
  neighbour(o, dt) {
    const near = this.y - o.y; if (o.since < 0) { if (this.going && near < 7.5 && near > -1) { o.since = this.t; this.say("light", { row: o.i }); } return; }
    const a = (this.t - o.since) % 5.4, to = a > .75 && a < 3.3 && !o.hit ? 1 : 0; if (to && !o.was) this.say("open", { row: o.i }); o.was = to; o.open += clamp(to - o.open, -dt * 6, dt * 7); o.lit = !o.hit || a < 3;
  }
  bump(o, q) {
    o.hit = true; this.hits++; const hard = Math.hypot(this.v, this.vx * .8), f = { bal: 1, awn: .62, win: .9, crd: 1, gap: .7, flg: .75, pair: 1 }[o.kind], mid = (q[0] + q[1]) / 2, where = clamp((mid - this.x) / 2, -1, 1);
    const n = this.snapped ? 10 : clamp(Math.round((2 + hard * 1.35) * f), 2, 13), gone = this.lose(n, where, clamp(hard / 7, .3, 1)); if (o.kind === "gap" && !this.shirt) this.shirt = where > 0 ? 1 : -1;
    this.say("hit", { row: o.i, kind: o.kind, x: clamp(this.x + where * 1.1, q[0], q[1]), y: clamp(this.y, q[2], q[3]), hard, gone, where });
    if (this.snapped) { this.v *= .9; return; }
    this.v *= .35; const side = Math.sign(this.x - mid) || 1; if (Math.abs(where) > .35) this.vx = side * Math.max(Math.abs(this.vx) * .6, 1.2);
  }
  land() {
    const v = this.v; this.v = 0; let gone = [];
    if (this.snapped) { for (let i = 0; i < KEYS; i++) if (this.keys[i] && (this.none || i !== LAST)) { this.keys[i] = false; gone.push(i); } this.cents[LAST] = -18; }
    else if (v > 2.6) gone = this.lose(Math.round((v - 2.6) * 6), 0, clamp(v / 7, .3, 1));
    this.over = { snapped: this.snapped, v, left: this.left, time: this.clock, hits: this.hits }; this.say("land", { v, gone, snapped: this.snapped });
  }
  // Carry on from where a run was left: play the same touches again, without showing them.
  replay(log, n) { let i = 0, hold = false; while (this.n < n && !this.over) { if (i < log.length && log[i] === this.n) { hold = !hold; i++; } this.step(hold); } this.events.length = 0; return this; }
}
