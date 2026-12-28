// Today's Forge: what this player has finished today across all four games, a streak they share, and what to play next.
// Everything is worked out from the records the games already keep on this device.
import { store, localDate, LINEUP_STATS_KEY } from "/assets/forge.js?v=15";

const DAY = 864e5, CHAI_FIRST = Date.UTC(2026, 11, 24) / DAY, BIGGER_FIRST = Date.UTC(2026, 11, 25) / DAY; // day 1 of each, counted in days
const KEY = "tgf_days", KEEP = 400;
export const dayOf = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
const obj = v => (v && typeof v === "object" && !Array.isArray(v) ? v : {}), many = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`, name = x => (x && x.name) || x;

// Each game: where it lives, which days it was finished on (as day counts), and today's result in a few words.
export const GAMES = [
  { id: "lineup", name: "The Lineup", url: "/lineup/", bit: 1,
    days: () => { const s = obj(store.get(LINEUP_STATS_KEY)), t = Date.parse(`${s.lastPlayed}T00:00:00Z`); return Number.isFinite(t) ? [t / DAY] : []; },
    result: () => { const s = obj(store.get(LINEUP_STATS_KEY)), a = s.lastPlayerOrder, b = s.lastCorrect; return Array.isArray(a) && Array.isArray(b) ? `${a.filter((n, i) => name(n) === name(b[i])).length} of 5` : "Played"; } },
  { id: "chai", name: "Cutting Chai", url: "/cutting-chai/", bit: 2,
    days: () => Object.entries(obj(store.get("chai_days"))).filter(([, d]) => d && d.t && Array.isArray(d.o) && d.o.length >= 5).map(([n]) => CHAI_FIRST + +n - 1),
    result: day => { const o = obj(store.get("chai_days"))[day - CHAI_FIRST + 1].o, n = o.reduce((a, b) => a + (+b || 0), 0); return n ? `${n} ml off` : "Not a drop out"; } },
  { id: "bigger", name: "Slightly Bigger", url: "/slightly-bigger/", bit: 4,
    days: () => Object.entries(obj(store.get("sb_days"))).filter(([, d]) => d && !d.p && Array.isArray(d.c)).map(([n]) => BIGGER_FIRST + +n - 1),
    result: day => many(obj(store.get("sb_days"))[day - BIGGER_FIRST + 1].c.length, "thing") },
  { id: "deck", name: "Clean Deck Daily", url: "/clean-deck/", bit: 8,
    days: () => Object.entries(obj(obj(store.get("cleandeckdaily.v1")).days)).filter(([, d]) => d && d.s >= 1).map(([n]) => +n),
    result: day => many(Math.min(3, obj(store.get("cleandeckdaily.v1")).days[day].s), "star") },
];
const ALL = 15;

// Clean Deck Daily can only be drawn with 3D graphics. Some browsers have them switched off, so it is never suggested there.
let three; // worked out once
export function can3d() {
  if (three === undefined) try { const g = document.createElement("canvas").getContext("webgl2"); three = !!g; g?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { three = false; }
  return three;
}

// The shared record: for each day, which games were finished. Built from the games' own records, so days played before this existed count too.
export function look(now = new Date()) {
  const today = dayOf(now), log = {}, saved = obj(store.get(KEY));
  for (const [d, m] of Object.entries(saved)) if (+d > today - KEEP && +d <= today && m & ALL) log[+d] = m & ALL;
  for (const g of GAMES) { let days = []; try { days = g.days(); } catch { /* a damaged record counts as nothing */ } for (const d of days) if (Number.isInteger(d) && d > today - KEEP && d <= today) log[d] = (log[d] || 0) | g.bit; }
  if (JSON.stringify(log) !== JSON.stringify(saved)) store.set(KEY, log);
  const games = GAMES.map(g => { let done = !!((log[today] || 0) & g.bit), text = ""; if (done) try { text = g.result(today); } catch { text = "Played"; } return { id: g.id, name: g.name, url: g.url, open: g.id !== "deck" || done || can3d(), icon: `${g.url}mark-icon.svg`, done, text }; });
  let streak = 0; for (let d = log[today] ? today : today - 1; log[d]; d--) streak++;
  return { today, date: now, games, count: games.filter(g => g.done).length, streak };
}

// When someone erases one game's progress, its marks go too.
export function forget(id) { const g = GAMES.find(x => x.id === id), log = obj(store.get(KEY)); for (const d in log) if (!(log[d] &= ~g.bit)) delete log[d]; store.set(KEY, log); }

// The next unplayed game, going round from the one just finished.
export function next(state, from) { const i = Math.max(0, state.games.findIndex(g => g.id === from)); for (let k = from ? 1 : 0; k < 5; k++) { const g = state.games[(i + k) % 4]; if (!g.done && g.open && g.id !== from) return g; } return null; }

const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k !== null && k !== undefined)); return e; };
export function marks(state) {
  const row = el("span", "tf-marks"); row.setAttribute("role", "img"); row.setAttribute("aria-label", `${state.count} of 4 games played today`);
  for (const g of state.games) { const i = el("img"); i.src = g.icon; i.alt = ""; i.width = i.height = 30; row.append(el("span", g.done ? "on" : "", i)); }
  return row;
}

// The card on each game's result screen.
export function panel(from, state = look()) {
  const n = next(state, from), text = el("span", "tf-text"), a = el("a", "tf");
  if (n) { a.href = n.url; text.append("Want to play ", el("b", "", n.name), " next?"); a.append(marks(state), text, el("span", "tf-go", "Play")); }
  else { a.href = "/"; text.append(el("b", "", state.count === 4 ? "That’s all four today." : "That’s every game this browser can open today."), " Share the lot?"); a.append(marks(state), text, el("span", "tf-go", "Go")); a.classList.add("full"); }
  a.addEventListener("keydown", e => e.stopPropagation()); // the games listen for Enter and Space
  return a;
}

export function shareText(s) {
  const d = s.date.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  return [`The Game Forge, ${d}`, ...s.games.map(g => (g.done ? `\u2705 ${g.name}: ${g.text}` : `\u2B1C ${g.name}`)), ...(s.streak > 1 ? [`\u{1F525} ${s.streak}-day streak`] : []), "https://thegameforge.win"].join("\n");
}

const picture = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
export async function card(s) {
  const W = 1080, H = 1350, c = el("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"), F = '-apple-system, BlinkMacSystemFont, "Inter", system-ui, sans-serif', track = v => { try { x.letterSpacing = v; } catch { /* older browsers */ } };
  const g = x.createLinearGradient(0, 0, W * .5, H); g.addColorStop(0, "#2a1636"); g.addColorStop(.55, "#1a1022"); g.addColorStop(1, "#3a1a10"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const glow = x.createRadialGradient(W * .85, H, 40, W * .85, H, 800); glow.addColorStop(0, "rgba(255,122,46,.5)"); glow.addColorStop(1, "rgba(255,122,46,0)"); x.fillStyle = glow; x.fillRect(0, 0, W, H);
  const [mark, ...icons] = await Promise.all([picture("/assets/mark.svg"), ...s.games.map(k => picture(k.icon))]);
  if (mark) x.drawImage(mark, 80, 78, 66, 64); x.fillStyle = "#fff"; x.textBaseline = "middle"; x.font = `650 42px ${F}`; track("-1px"); x.fillText("The Game Forge", 166, 112);
  x.textAlign = "right"; x.font = `500 36px ${F}`; x.globalAlpha = .75; x.fillText(s.date.toLocaleDateString("en-GB", { day: "numeric", month: "long" }), W - 80, 112); x.globalAlpha = 1; x.textAlign = "left";
  x.font = `750 108px ${F}`; track("-5px"); x.fillText(s.count === 4 ? "All four today" : `${s.count} of 4 today`, 76, 272);
  s.games.forEach((k, i) => {
    const y = 376 + i * 186; x.globalAlpha = k.done ? 1 : .45; x.fillStyle = "rgba(255,255,255,.1)"; x.beginPath(); if (x.roundRect) x.roundRect(80, y, W - 160, 162, 40); else x.rect(80, y, W - 160, 162); x.fill();
    if (icons[i]) { x.save(); x.beginPath(); if (x.roundRect) x.roundRect(108, y + 28, 106, 106, 25); else x.rect(108, y + 28, 106, 106); x.clip(); x.drawImage(icons[i], 108, y + 28, 106, 106); x.restore(); }
    x.fillStyle = "#fff"; x.font = `650 44px ${F}`; track("-1.2px"); x.fillText(k.name, 246, y + 82); x.textAlign = "right"; x.font = `600 42px ${F}`; x.fillStyle = k.done ? "#ffc39a" : "#fff"; x.fillText(k.done ? k.text : "Not yet", W - 116, y + 82); x.textAlign = "left"; x.globalAlpha = 1;
  });
  x.fillStyle = "#fff"; x.font = `600 40px ${F}`; track("-.8px"); if (s.streak > 1) x.fillText(`${s.streak}-day streak`, 80, 1214); x.globalAlpha = .8; x.font = `500 38px ${F}`; x.textAlign = s.streak > 1 ? "right" : "left"; x.fillText("thegameforge.win", s.streak > 1 ? W - 80 : 80, 1214);
  const b = await new Promise(ok => c.toBlob(ok, "image/png")); return b ? new File([b], "the-game-forge-today.png", { type: "image/png" }) : null;
}

// Shares the picture and text where the device can, and copies the text where it can't. Says what happened.
export async function share(s, file) {
  const text = shareText(s);
  if (navigator.share && matchMedia("(pointer: coarse)").matches) try { await navigator.share(file && navigator.canShare && navigator.canShare({ files: [file] }) ? { files: [file], text } : { text }); return ""; } catch (e) { if (e && e.name === "AbortError") return ""; }
  try { await navigator.clipboard.writeText(text); return "Copied. Paste it anywhere."; } catch { return "Couldn’t copy it on this browser."; }
}

// For The Lineup, which only remembers its latest result: keeps each day's score, ready for a weekly summary.
export function keepLineup(right) { const all = obj(store.get("tl_days")), t = Date.parse(`${localDate()}T00:00:00Z`) / DAY; for (const d in all) if (+d < t - KEEP) delete all[d]; all[t] = right; store.set("tl_days", all); }
