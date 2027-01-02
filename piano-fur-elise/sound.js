// A Piano für Elise: sound. The notes are a recorded concert grand (see licences.txt); the bangs, creaks and wind are made here.
import { clamp } from "./core.js?v=18";
const NAMES = { C: 0, Ds: 3, Fs: 6, A: 9 }, BASE = {}; for (let o = 1; o < 8; o++) for (const n in NAMES) { const m = 12 * (o + 1) + NAMES[n]; if (m >= 33 && m <= 99) BASE[n + o] = m; }
const file = (typeof window !== "undefined" && typeof window.SND === "function" && window.SND) || (n => fetch(new URL(`./snd/${n}.mp3`, import.meta.url)).then(r => r.arrayBuffer()));
let ctx, bus, room, hiss, wind, run, on = true, raw = null, bufs = {};

// Fetch the notes quietly once the page is up, so they are there by the time she plays.
export function load() { raw ||= Promise.all(Object.keys(BASE).map(n => file(n).then(b => [n, b]).catch(() => null))); if (ctx) decode(); }
// On a first visit the notes arrive before the site's offline helper is ready. Ask for them once more when it is, so it can save them.
export const keep = () => { for (const n in BASE) Promise.resolve(file(n)).catch(() => {}); };
let decoding = false; async function decode() {
  if (decoding || !raw) return; decoding = true; for (const q of await raw) if (q) ctx.decodeAudioData(q[1].slice(0), b => { const d = b.getChannelData(0); let i = 0; while (i < 4000 && Math.abs(d[i]) < .004) i++; bufs[q[0]] = { b, from: i / b.sampleRate }; }, () => {});
}
// Browsers only allow sound after a touch or a key, so this runs on each of them.
export function wake() { try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); build(); load(); } if (ctx.state !== "running") ctx.resume().catch(() => {}); } catch { /* no sound here; the game still works */ } }
export const mute = v => { on = !v; if (bus) bus.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .03); };
// An iPhone on silent mutes web pages. Someone who opened a friend's link asked to hear it, so for that visit it counts as music. Has to be set before the first sound.
export const aloud = () => { try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* not this browser */ } };
export const rest = () => { if (ctx) ctx.suspend().catch(() => {}); };
export const awake = () => !!ctx && ctx.state === "running" && on;

function build() {
  const out = ctx.createDynamicsCompressor(), trim = ctx.createGain(); out.threshold.value = -14; out.ratio.value = 5; trim.gain.value = .72; out.connect(trim).connect(ctx.destination); bus = ctx.createGain(); bus.gain.value = on ? 1 : 0; bus.connect(out);
  const sr = ctx.sampleRate, d = (hiss = ctx.createBuffer(1, sr * 2, sr)).getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = ctx.createBuffer(2, sr * 1.9, sr); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let l = 0; for (let i = 0; i < q.length; i++) { const t = i / q.length; l += ((Math.random() * 2 - 1) - l) * (.5 - t * .35); q[i] = l * (1 - t) ** 3.2; } } const cv = ctx.createConvolver(); cv.buffer = ir; room = ctx.createGain(); room.gain.value = .5; room.connect(cv).connect(bus);
  const loop = (type, f, q) => { const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const k = ctx.createBiquadFilter(); k.type = type; k.frequency.value = f; k.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(k).connect(g).connect(bus); s.start(); return { k, g }; }; wind = loop("lowpass", 300, .4); run = loop("bandpass", 1100, 1.1);
}
export function note(midi, { when = 0, vel = .8, cents = 0, dur = 1.4, pan = 0 } = {}) {
  if (!awake()) return; let best, far = 99; for (const k in bufs) if (Math.abs(BASE[k] - midi) < far) { far = Math.abs(BASE[k] - midi); best = k; } if (!best) return;
  const t = ctx.currentTime + Math.max(0, when), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), w = ctx.createGain(); s.buffer = bufs[best].b; s.playbackRate.value = 2 ** ((midi - BASE[best]) / 12 + cents / 1200); f.type = "lowpass"; f.frequency.value = 800 + 7500 * vel; g.gain.setValueAtTime(vel, t); g.gain.setTargetAtTime(0, t + dur, .16); w.gain.value = .5; s.connect(f).connect(g);
  if (ctx.createStereoPanner && pan) { const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -.6, .6); g.connect(p).connect(bus); } else g.connect(bus); g.connect(w).connect(room); s.start(t, bufs[best].from); s.stop(t + dur + 1.1);
}
function burst({ type = "bandpass", f = 800, to, q = 1, dur = .1, vol = .3, when = 0, wet = .3 }) {
  if (!awake()) return; const t = ctx.currentTime + when, s = ctx.createBufferSource(), k = ctx.createBiquadFilter(), g = ctx.createGain(), w = ctx.createGain(); s.buffer = hiss; k.type = type; k.Q.value = q; k.frequency.setValueAtTime(f, t); if (to) k.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); w.gain.value = wet; s.connect(k).connect(g); g.connect(bus); g.connect(w).connect(room); s.start(t, Math.random()); s.stop(t + dur + .02);
}
function tone({ f = 90, to = 45, dur = .25, vol = .6, when = 0, type = "sine" }) { if (!awake()) return; const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(bus); o.start(t); o.stop(t + dur + .02); }

export const air = (w, v) => { if (!ctx) return; const t = ctx.currentTime; wind.g.gain.setTargetAtTime(.02 + w * .028, t, .5); wind.k.frequency.setTargetAtTime(180 + w * 130, t, .6); run.g.gain.setTargetAtTime(v * .011, t, .03); run.k.frequency.setTargetAtTime(700 + v * 170, t, .05); };
export const hush = () => { if (!ctx) return; const t = ctx.currentTime; wind.g.gain.setTargetAtTime(.012, t, .6); run.g.gain.setTargetAtTime(0, t, .03); };
export const grab = v => { const k = clamp(v / 7, .2, 1); tone({ f: 120, to: 62, dur: .16, vol: .28 * k }); for (let i = 0; i < 5; i++) burst({ f: 420 + i * 60 + Math.random() * 120, q: 16, dur: .05, vol: .55 * k, when: .03 + i * .034 + Math.random() * .012, wet: .15 }); };
const wood = (vol = .5, f = 620, when = 0) => { burst({ f, q: 3.5, dur: .07, vol, when }); tone({ f: 190, to: 110, dur: .07, vol: vol * .5, when }); };
export const tok = (when = 0) => { burst({ f: 900, q: 5, dur: .045, vol: .75, when, wet: .5 }); tone({ f: 240, to: 150, dur: .05, vol: .32, when }); }; // a key that isn't there
export function crash(kind, hard, gone) {
  const k = clamp(hard / 8, .25, 1), glass = kind === "win" || kind === "crd", cloth = kind === "awn" || kind === "gap" || kind === "flg"; tone({ f: 105, to: 38, dur: .38, vol: .75 * k }); burst({ type: "lowpass", f: 900, to: 120, dur: .3, vol: .55 * k });
  if (glass) for (let i = 0; i < 7; i++) burst({ type: "highpass", f: 3200 + Math.random() * 3000, dur: .05 + Math.random() * .1, vol: .12 * k, when: Math.random() * .22 }); if (cloth) burst({ type: "lowpass", f: 1800, to: 300, dur: .22, vol: .32 });
  gone.forEach((i, n) => note(i + 21, { vel: .34 + .3 * k - n * .014, when: n * .021 + Math.random() * .03, dur: .5, cents: (Math.random() - .5) * 50, pan: (i - 44) / 70 })); [33, 37, 40, 44].forEach(m => note(m, { vel: .3 * k, dur: .8 })); // every key you lose sounds its own note as it goes
}
export const latch = () => { wood(.35, 900); wood(.3, 620, .07); burst({ f: 380, q: 14, dur: .16, vol: .35, when: .08 }); };
export const flutter = () => { for (let i = 0; i < 11; i++) burst({ f: 500 + Math.random() * 500, q: 1.4, dur: .035, vol: .1 * (1 - i / 14), when: i * .047 + Math.random() * .012, wet: .5 }); };
export const twang = last => { burst({ type: "highpass", f: 2400, dur: .12, vol: .4 }); tone({ f: 620, to: 90, dur: .3, vol: .3, type: "triangle" }); if (last) tone({ f: 300, to: 40, dur: .6, vol: .4, type: "sawtooth" }); };
export const gust = a => burst({ type: "bandpass", f: 260, to: 620, q: .7, dur: 1.5, vol: .1 * a, wet: .2 });
export const thump = v => { tone({ f: 82, to: 40, dur: .3, vol: clamp(.3 + v * .1, .3, .95) }); burst({ type: "lowpass", f: 500, to: 90, dur: .2, vol: clamp(.2 + v * .08, .2, .7) }); [33, 45, 52, 57].forEach((m, i) => note(m, { vel: clamp(.1 + v * .05, .1, .5), when: .01 * i, dur: 1.3 })); };
export const grumble = () => { wood(.16, 520); [33, 40, 45, 52, 57].forEach((m, i) => note(m, { vel: .2, when: i * .018, dur: .9 })); };
export const wreck = () => { for (let i = 0; i < 26; i++) { note(28 + Math.floor(Math.random() * 64), { vel: .5 - i * .012, when: i * .048 * Math.random(), dur: .7, cents: Math.random() * 80 - 40 }); wood(.5, 300 + Math.random() * 900, i * .03); } tone({ f: 90, to: 28, dur: .9, vol: 1 }); burst({ type: "lowpass", f: 1400, to: 90, dur: .8, vol: .9 }); };
export const clap = (n, len = 2.4) => { for (let i = 0; i < n; i++) { const t = .1 + Math.random() * len; burst({ f: 1000 + Math.random() * 900, q: 1.6, dur: .03 + Math.random() * .02, vol: .1 + Math.random() * .1 * (1 - t / len / 1.4), when: t, wet: .9 }); } };
// Every button plays the next note of the tune.
const TAPS = [76, 75, 76, 75, 76, 71, 74, 72, 69, 60, 64, 69, 71, 64, 68, 71, 72]; let tapI = 0;
export const tap = () => note(TAPS[tapI++ % TAPS.length], { vel: .3, dur: .35 });
