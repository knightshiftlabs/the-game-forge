// Für Elise, WoO 59, by Ludwig van Beethoven (1810): all 103 bars, without the repeats.
// Taken from the Mutopia Project's edition by Stelios Samelis, after Breitkopf & Härtel, 1888. It is free of copyright (CC0).
// One line per bar: the right hand, then the left. A note lasts one sixteenth, or the number after the colon (a sixteenth is 12).
// "-" is a rest, "+" joins a chord, and "~" is a quick note just before the next one. Bar 0 is the two notes before bar 1.
export const BARS = [
  ["e5 d#5", "-:24"], // 0
  ["e5 d#5 e5 b4 d5 c5", "-:72"],
  ["a4:24 - c4 e4 a4", "a2 e3 a3 - -:24"],
  ["b4:24 - e4 g#4 b4", "e2 e3 g#3 - -:24"],
  ["c5:24 - e4 e5 d#5", "a2 e3 a3 - -:24"],
  ["e5 d#5 e5 b4 d5 c5", "-:72"], // 5
  ["a4:24 - c4 e4 a4", "a2 e3 a3 - -:24"],
  ["b4:24 - e4 c5 b4", "e2 e3 g#3 - -:24"],
  ["a4:24 - b4 c5 d5", "a2 e3 a3 - -:24"],
  ["e5:36 g4 f5 e5", "c3 g3 c4 - -:24"],
  ["d5:36 f4 e5 d5", "g2 g3 b3 - -:24"], // 10
  ["c5:36 e4 d5 c5", "a2 e3 a3 - -:24"],
  ["b4:24 - e4 e5 -", "e2 e3 e4 - - e4"],
  ["- e5 e6 - - d#5", "e5 - - d#5 e5 -"],
  ["e5:24 - d#5 e5 d#5", "- d#5 e5 - -:24"],
  ["e5 d#5 e5 b4 d5 c5", "-:72"], // 15
  ["a4:24 - c4 e4 a4", "a2 e3 a3 - -:24"],
  ["b4:24 - e4 g#4 b4", "e2 e3 g#3 - -:24"],
  ["c5:24 - e4 e5 d#5", "a2 e3 a3 - -:24"],
  ["e5 d#5 e5 b4 d5 c5", "-:72"],
  ["a4:24 - c4 e4 a4", "a2 e3 a3 - -:24"], // 20
  ["b4:24 - e4 c5 b4", "e2 e3 g#3 - -:24"],
  ["a4:24 - e4+c5 f4+c5 e4+g4+c5", "a2 e3 a3 a#3+c4 a3+c4 g3+a#3+c4"],
  ["~f4 ~a4 c5:48 f5:18 e5:6", "f3 a3 c4 a3 c4 a3"],
  ["e5:24 d5:24 a#5:18 a5:6", "f3 a#3 d4 a#3 d4 a#3"],
  ["a5 g5 f5 e5 d5 c5", "f3 e4 f3+g3+a#3 e4 f3+g3+a#3 e4"], // 25
  ["a#4:24 a4:24 ~a#4 a4:6 g4:6 a4:6 a#4:6", "f3 a3 c4 a3 c4 a3"],
  ["c5:48 d5 d#5", "f3 a3 c4 a3 c4 a3"],
  ["e5:36 e5 f5 a4", "e3 a3 c4 a3 d3+d4 f3"],
  ["c5:48 d5:18 b4:6", "g3 e4 g3 e4 g3 f4"],
  ["c5:6 g5:6 g4:6 g5:6 a4:6 g5:6 b4:6 g5:6 c5:6 g5:6 d5:6 g5:6", "c4+e4:24 - f4+g4 e4+g4 d4+f4+g4"], // 30
  ["e5:6 g5:6 c6:6 b5:6 a5:6 g5:6 f5:6 e5:6 d5:6 g5:6 f5:6 d5:6", "c4+e4+g4:24 f3+a3:24 g3+b3:24"],
  ["c5:6 g5:6 g4:6 g5:6 a4:6 g5:6 b4:6 g5:6 c5:6 g5:6 d5:6 g5:6", "c4:24 - f4+g4 e4+g4 d4+f4+g4"],
  ["e5:6 g5:6 c6:6 b5:6 a5:6 g5:6 f5:6 e5:6 d5:6 g5:6 f5:6 d5:6", "c4+e4+g4:24 f3+a3:24 g3+b3:24"],
  ["e5:6 f5:6 e5:6 d#5:6 e5:6 b4:6 e5:6 d#5:6 e5:6 b4:6 e5:6 d#5:6", "g#3+b3:24 -:24 -:24"],
  ["e5:36 b4 e5 d#5", "-:72"], // 35
  ["e5:36 b4 e5 d#5", "-:72"],
  ["e5 d#5 e5 d#5 e5 d#5", "-:72"],
  ["e5 d#5 e5 b4 d5 c5", "-:72"],
  ["a4:24 - c4 e4 a4", "a2 e3 a3 - -:24"],
  ["b4:24 - e4 g#4 b4", "e2 e3 g#3 - -:24"], // 40
  ["c5:24 - e4 e5 d#5", "a2 e3 a3 - -:24"],
  ["e5 d#5 e5 b4 d5 c5", "-:72"],
  ["a4:24 - c4 e4 a4", "a2 e3 a3 - -:24"],
  ["b4:24 - e4 c5 b4", "e2 e3 g#3 - -:24"],
  ["a4:24 - b4 c5 d5", "a2 e3 a3 - -:24"], // 45
  ["e5:36 g4 f5 e5", "c3 g3 c4 - -:24"],
  ["d5:36 f4 e5 d5", "g2 g3 b3 - -:24"],
  ["c5:36 e4 d5 c5", "a2 e3 a3 - -:24"],
  ["b4:24 - e4 e5 -", "e2 e3 e4 - - e4"],
  ["- e5 e6 - - d#5", "e5 - - d#5 e5 -"], // 50
  ["e5 - - d#5 e5 d#5", "- d#5 e5 - -:24"],
  ["e5 d#5 e5 b4 d5 c5", "-:72"],
  ["a4:24 - c4 e4 a4", "a2 e3 a3 - -:24"],
  ["b4:24 - e4 g#4 b4", "e2 e3 g#3 - -:24"],
  ["c5:24 - e4 e5 d#5", "a2 e3 a3 - -:24"], // 55
  ["e5 d#5 e5 b4 d5 c5", "-:72"],
  ["a4:24 - c4 e4 a4", "a2 e3 a3 - -:24"],
  ["b4:24 - e4 c5 b4", "e2 e3 g#3 - -:24"],
  ["a4:24 -:24 -:24", "a2 a2 a2 a2 a2 a2"],
  ["e4+g4+a#4+c#5:72", "a2 a2 a2 a2 a2 a2"], // 60
  ["f4+a4+d5:48 c#5+e5 d5+f5", "a2 a2 a2 a2 a2 a2"],
  ["g#4+d5+f5:48 g#4+d5+f5:24", "a2 a2 a2 a2 a2 a2"],
  ["a4+c5+e5:72", "a2 a2 a2 a2 a2 a2"],
  ["f4+d5:48 e4+c5 d4+b4", "d2+a2 d2+a2 d2+a2 d2+a2 d2+a2 d2+a2"],
  ["c4+f#4+a4:48 c4+a4:24", "d#2+a2 d#2+a2 d#2+a2 d#2+a2 d#2+a2 d#2+a2"], // 65
  ["c4+a4:24 e4+c5:24 d4+b4:24", "e2+a2 e2+a2 e2+a2 e2+a2 e2+g#2 e2+g#2"],
  ["c4+a4:72", "a1+a2 a2 a2 a2 a2 a2"],
  ["e4+g4+a#4+c#5:72", "a2 a2 a2 a2 a2 a2"],
  ["f4+a4+d5:48 c#5+e5 d5+f5", "a2 a2 a2 a2 a2 a2"],
  ["d5+f5:48 d5+f5:24", "a2 a2 a2 a2 a2 a2"], // 70
  ["d5+f5:72", "a#2 a#2 a#2 a#2 a#2 a#2"],
  ["g4+d#5:48 f4+d5 d#4+c5", "a#2 a#2 a#2 a#2 a#2 a#2"],
  ["d4+f4+a#4:48 d4+f4+a4:24", "a#2 a#2 a#2 a#2 a#2 a#2"],
  ["d4+f4+g#4:48 d4+f4+g#4:24", "b2 b2 b2 b2 b2 b2"],
  ["c4+e4+a4:48 -:24", "c3:48 -:24"], // 75
  ["e4+b4:24 -:24 -:24", "e3+g#3:24 -:24 -:24"],
  ["a3:8 c4:8 e4:8 a4:8 c5:8 e5:8 d5:8 c5:8 b4:8", "a1:24 -:24 a3+c4+e4:24"],
  ["a4:8 c5:8 e5:8 a5:8 c6:8 e6:8 d6:8 c6:8 b5:8", "a3+c4+e4:24 -:24 a3+c4+e4:24"],
  ["a5:8 c6:8 e6:8 a6:8 c7:8 e7:8 d7:8 c7:8 b6:8", "a3+c4+e4:24 -:24 a3+c4+e4:24"],
  ["a#6:8 a6:8 g#6:8 g6:8 f#6:8 f6:8 e6:8 d#6:8 d6:8", "a3+c4+e4:24 -:24 -:24"], // 80
  ["c#6:8 c6:8 b5:8 a#5:8 a5:8 g#5:8 g5:8 f#5:8 f5:8", "-:72"],
  ["e5 d#5 e5 b4 d5 c5", "-:72"],
  ["a4:24 - c4 e4 a4", "a2 e3 a3 - -:24"],
  ["b4:24 - e4 g#4 b4", "e2 e3 g#3 - -:24"],
  ["c5:24 - e4 e5 d#5", "a2 e3 a3 - -:24"], // 85
  ["e5 d#5 e5 b4 d5 c5", "-:72"],
  ["a4:24 - c4 e4 a4", "a2 e3 a3 - -:24"],
  ["b4:24 - e4 c5 b4", "e2 e3 g#3 - -:24"],
  ["a4:24 - b4 c5 d5", "a2 e3 a3 - -:24"],
  ["e5:36 g4 f5 e5", "c3 g3 c4 - -:24"], // 90
  ["d5:36 f4 e5 d5", "g2 g3 b3 - -:24"],
  ["c5:36 e4 d5 c5", "a2 e3 a3 - -:24"],
  ["b4:24 - e4 e5 -", "e2 e3 e4 - - e4"],
  ["- e5 e6 - - d#5", "e5 - - d#5 e5 -"],
  ["e5 - - d#5 e5 d#5", "- d#5 e5 - -:24"], // 95
  ["e5 d#5 e5 b4 d5 c5", "-:72"],
  ["a4:24 - c4 e4 a4", "a2 e3 a3 - -:24"],
  ["b4:24 - e4 g#4 b4", "e2 e3 g#3 - -:24"],
  ["c5:24 - e4 e5 d#5", "a2 e3 a3 - -:24"],
  ["e5 d#5 e5 b4 d5 c5", "-:72"], // 100
  ["a4:24 - c4 e4 a4", "a2 e3 a3 - -:24"],
  ["b4:24 - e4 c5 b4", "e2 e3 g#3 - -:24"],
  ["a4:24 -:24", "a1+a2:24 -:24"],
];

// She gets a little further with every piano delivered on its day: 14 parts, two weeks for the whole piece.
// Each part starts at [bar, place in the bar] and runs up to the next. `lead` means she plays the tune everyone knows first.
export const PARTS = [[0, 0], [8, 36, 1], [14, 36], [22, 36, 1], [30, 0, 1], [38, 0], [45, 36, 1], [51, 36], [59, 12, 1], [67, 12, 1], [77, 0, 1], [82, 0], [89, 36, 1], [95, 36]];
export const SIX = .208; // seconds in a sixteenth

const STEP = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, LOW = 21; // the lowest key on a piano
const key = s => { const m = /^([a-g])(#?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + STEP[m[1]] + (m[2] ? 1 : 0) - LOW; };
const start = bar => (bar ? 24 + (bar - 1) * 72 : 0), from = p => start(PARTS[p][0]) + PARTS[p][1];
export const LENGTH = start(BARS.length - 1) + 48;

// every note: { at, k: which of the 88 keys, len, hand: 1 right, 0 left }, with times in twelfths of a sixteenth
export const NOTES = BARS.flatMap((bar, b) => bar.flatMap((line, h) => {
  const out = [], quick = []; let t = start(b);
  for (const w of line.split(" ")) {
    if (w[0] === "~") { quick.push(w.slice(1)); continue; }
    const [n, d] = w.split(":"), len = d ? +d : 12; quick.splice(0).forEach((q, i, all) => out.push({ at: t - (all.length - i) * 4, k: key(q), len: 4, hand: 1 - h }));
    if (n !== "-") for (const q of n.split("+")) out.push({ at: t, k: key(q), len, hand: 1 - h, of: n.split("+").length }); t += len;
  }
  return out;
})).sort((a, b) => a.at - b.at || a.k - b.k);

const cut = (a, b, shift) => NOTES.filter(n => n.at >= a && n.at < b).map(n => ({ ...n, at: n.at - a + shift }));
const TUNE = cut(0, 132, 0), BREATH = 156;
const made = new Map();
// What she plays for a part. `whole` is all of it; otherwise just enough to hear what you did to the piano.
export function part(p, whole = true, lead = true) {
  const id = `${p}|${whole}|${lead}`; if (made.has(id)) return made.get(id);
  const a = from(p), b = p + 1 < PARTS.length ? from(p + 1) : LENGTH, first = lead && PARTS[p][2], all = [...(first ? TUNE : []), ...cut(a, whole ? b : Math.min(b, a + (first ? 216 : 276)), first ? BREATH : 0)];
  made.set(id, all); return all;
}
// the keys she needs for a part: these go a little more often when something hits the piano, so you hear it
export const needed = p => [...new Set(part(p).map(n => n.k))].sort((a, b) => a - b);
// Parts p to q - 1 in one go, without stopping, for the recital: [{ p, notes }], timed from the start of part p.
export const through = (p, q) => Array.from({ length: q - p }, (_, i) => p + i).map(i => ({ p: i, notes: cut(from(i), i + 1 < PARTS.length ? from(i + 1) : LENGTH, from(i) - from(p)) }));
