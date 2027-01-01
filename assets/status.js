// Two separate questions: are today's games on our server, and can this browser run them? Runs in the visitor's browser, against this same site.
import { localDate, addDays, dayNumber } from "/assets/forge.js?v=17";
import { can3d } from "/assets/today.js?v=17";

const list = document.getElementById("checks");
const row = (state, label, note, to = list) => {
  const li = document.createElement("li"); li.className = state;
  const dot = document.createElement("span"); dot.className = "dot";
  const t = document.createElement("span"); t.textContent = label;
  const n = document.createElement("small"); n.textContent = note || "";
  li.append(dot, t, n); to.appendChild(li); return state;
};
const get = async url => { const r = await fetch(url, { cache: "no-store" }); if (!r.ok) throw new Error(r.status); return r.json(); };

const today = localDate();
const results = [];
try {
  const { puzzleFor, FIRST } = await import("/lineup/daily.js?v=17");
  for (const [label, date] of [["The Lineup today", today], ["The Lineup tomorrow", addDays(today, 1)]]) {
    const p = date >= FIRST ? puzzleFor(date) : await get(`/lineup/puzzles/${date}.json`);
    const ok = Array.isArray(p.items) && p.items.length === 5;
    results.push(row(ok ? "ok" : "bad", label, ok ? `#${dayNumber(date)} ready` : "Looks wrong"));
  }
} catch { results.push(row("bad", "The Lineup", "Unavailable")); }

try {
  const { today: chaiDay, plan, ROUNDS } = await import("/cutting-chai/daily.js?v=17");
  const n = chaiDay(), ok = plan(n).length === ROUNDS && (await fetch("/cutting-chai/game.js", { cache: "no-store" })).ok;
  results.push(row(ok ? "ok" : "bad", "Cutting Chai", ok ? `Chai #${n} ready` : "Looks wrong"));
} catch { results.push(row("bad", "Cutting Chai", "Unavailable")); }

try {
  const { today: day, pair } = await import("/slightly-bigger/daily.js?v=17");
  const n = day(), ok = pair(n).every(Boolean) && (await fetch("/slightly-bigger/things.js", { cache: "no-store" })).ok;
  results.push(row(ok ? "ok" : "bad", "Slightly Bigger", ok ? `Day ${n} ready` : "Looks wrong"));
} catch { results.push(row("bad", "Slightly Bigger", "Unavailable")); }

try {
  const ok = (await Promise.all(["engine.js", "daily.js", "lib/three.min.js"].map(f => fetch("/clean-deck/" + f, { cache: "no-store" })))).every(r => r.ok);
  results.push(row(ok ? "ok" : "bad", "Clean Deck Daily", ok ? "Today's deal ready" : "Looks wrong"));
} catch { results.push(row("bad", "Clean Deck Daily", "Unavailable")); }

try {
  const { today: day, plan } = await import("/piano-fur-elise/daily.js?v=17");
  const n = day(), ok = plan(n).level > 0 && (await Promise.all(["stage.js", "score.js", "lib/three.js"].map(f => fetch("/piano-fur-elise/" + f, { cache: "no-store" })))).every(r => r.ok);
  results.push(row(ok ? "ok" : "bad", "A Piano für Elise", ok ? `Day ${n} ready` : "Looks wrong"));
} catch { results.push(row("bad", "A Piano für Elise", "Unavailable")); }

const bad = results.includes("bad");
document.getElementById("overall").textContent = bad ? "Something is wrong on our side." : "Today's games are in place.";
document.getElementById("when").textContent = "Checked " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// This browser: what is missing, and what that means for each game
const device = document.getElementById("device"), has3d = can3d();
let keeps = false; try { localStorage.setItem("tgf_test", "1"); keeps = localStorage.getItem("tgf_test") === "1"; localStorage.removeItem("tgf_test"); } catch { /* storage is blocked */ }
row(has3d ? "ok" : "bad", "3D graphics", has3d ? "On" : "Off", device);
row(keeps ? "ok" : "bad", "Saving your progress", keeps ? "On" : "Blocked", device);
document.getElementById("fits").textContent = [
  has3d ? "This browser can open all five games." : "3D graphics are off or missing in this browser, so A Piano für Elise and Clean Deck Daily won’t open here. The other three will: Slightly Bigger shows flat pictures instead of its 3D scene.",
  keeps ? "" : "It is also blocking saved data, so results and streaks will be forgotten when you leave.",
].filter(Boolean).join(" ");
