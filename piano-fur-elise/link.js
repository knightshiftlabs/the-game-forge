// A piano in a link. Everything a friend needs to hear it, and to play the same building, fits in about 30 letters after the #.
// Nothing is stored anywhere: whoever has the link has the piano. What comes after a # is never sent to the website.
import { KEYS, clamp } from "./core.js?v=18";
import { needed, PARTS } from "./score.js?v=18";

const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", TUNED = [-40, -27, -14, 0, 0, 14, 27, 40], END = "e"; // ends in a letter, so no chat app trims it
const near = c => { let b = 3; TUNED.forEach((v, i) => { if (Math.abs(v - c) < Math.abs(TUNED[b] - c)) b = i; }); return b; };
export const roughly = c => TUNED[near(c)];
const check = bits => { let a = 7; for (const b of bits) a = (a * 31 + b + 1) % 251; return a; };

// p: { day } or { seed, level }, part, keys, cents, snapped, x, time, hits, shirt
export function pack(p) {
  const bits = [], put = (v, n) => { v = clamp(Math.round(v) || 0, 0, 2 ** n - 1); for (let i = n - 1; i >= 0; i--) bits.push(Math.floor(v / 2 ** i) % 2); };
  put(1, 3); put(p.day ? 0 : 1, 1); if (p.day) put(p.day, 14); else { put(p.seed, 30); put(p.level, 5); }
  put(p.part, 4); put(p.snapped ? 1 : 0, 1); put((clamp(p.x, -6, 6) + 6) * 5, 6); put(p.time, 7); put(p.hits, 4); put((p.shirt || 0) + 1, 2);
  for (let i = 0; i < KEYS; i++) put(p.keys[i] ? 1 : 0, 1); for (const k of needed(p.part)) if (p.keys[k]) put(near(p.cents[k] || 0), 3);
  put(check(bits), 8); while (bits.length % 6) bits.push(0); let s = ""; for (let i = 0; i < bits.length; i += 6) s += ABC[bits.slice(i, i + 6).reduce((a, b) => a * 2 + b, 0)]; return s + END;
}

// Anything damaged, cut short or made up gives null.
export function unpack(s) {
  if (typeof s !== "string" || !/^[\w-]{20,70}e$/.test(s)) return null; const bits = []; for (const c of s.slice(0, -1)) { const v = ABC.indexOf(c); for (let i = 5; i >= 0; i--) bits.push(v >> i & 1); }
  let at = 0, short = false; const get = n => { if (at + n > bits.length) { short = true; return 0; } let v = 0; for (let i = 0; i < n; i++) v = v * 2 + bits[at++]; return v; };
  if (get(3) !== 1) return null; const p = get(1) ? { seed: get(30), level: get(5) } : { day: get(14) };
  p.part = get(4); p.snapped = !!get(1); p.x = get(6) / 5 - 6; p.time = get(7); p.hits = get(4); p.shirt = get(2) - 1; if (short || p.part >= PARTS.length || p.shirt > 1 || p.day === 0 || p.level === 0) return null;
  p.keys = Array.from({ length: KEYS }, () => !!get(1)); p.cents = new Array(KEYS).fill(0); for (const k of needed(p.part)) if (p.keys[k]) p.cents[k] = TUNED[get(3)];
  const want = check(bits.slice(0, at)), ok = get(8) === want; if (short || !ok || bits.length - at > 5) return null; p.left = p.keys.filter(Boolean).length; return p;
}
