// Checks that the puzzle files the games need are really there. Runs in the visitor's browser, against this same site.
import { localDate, addDays, dayNumber } from "/assets/forge.js?v=11";

const list = document.getElementById("checks");
const row = (state, label, note) => {
  const li = document.createElement("li"); li.className = state;
  const dot = document.createElement("span"); dot.className = "dot";
  const t = document.createElement("span"); t.textContent = label;
  const n = document.createElement("small"); n.textContent = note || "";
  li.append(dot, t, n); list.appendChild(li); return state;
};
const get = async url => { const r = await fetch(url, { cache: "no-store" }); if (!r.ok) throw new Error(r.status); return r.json(); };

const today = localDate();
const results = [];
try {
  const { puzzleFor, FIRST } = await import("/lineup/daily.js?v=11");
  for (const [label, date] of [["The Lineup today", today], ["The Lineup tomorrow", addDays(today, 1)]]) {
    const p = date >= FIRST ? puzzleFor(date) : await get(`/lineup/puzzles/${date}.json`);
    const ok = Array.isArray(p.items) && p.items.length === 5;
    results.push(row(ok ? "ok" : "bad", label, ok ? `#${dayNumber(date)} ready` : "Looks wrong"));
  }
} catch { results.push(row("bad", "The Lineup", "Unavailable")); }

try {
  const { today: chaiDay, plan, ROUNDS } = await import("/cutting-chai/daily.js?v=11");
  const n = chaiDay(), ok = plan(n).length === ROUNDS && (await fetch("/cutting-chai/game.js", { cache: "no-store" })).ok;
  results.push(row(ok ? "ok" : "bad", "Cutting Chai", ok ? `Chai #${n} ready` : "Looks wrong"));
} catch { results.push(row("bad", "Cutting Chai", "Unavailable")); }

try {
  const { today: day, pair } = await import("/slightly-bigger/daily.js?v=11");
  const n = day(), ok = pair(n).every(Boolean) && (await fetch("/slightly-bigger/things.js", { cache: "no-store" })).ok;
  results.push(row(ok ? "ok" : "bad", "Slightly Bigger", ok ? `Day ${n} ready` : "Looks wrong"));
} catch { results.push(row("bad", "Slightly Bigger", "Unavailable")); }

try {
  const ok = (await Promise.all(["engine.js", "daily.js", "lib/three.min.js"].map(f => fetch("/clean-deck/" + f, { cache: "no-store" })))).every(r => r.ok);
  results.push(row(ok ? "ok" : "bad", "Clean Deck Daily", ok ? "Today's deal ready" : "Looks wrong"));
} catch { results.push(row("bad", "Clean Deck Daily", "Unavailable")); }

const bad = results.includes("bad");
document.getElementById("overall").textContent = bad ? "Something needs attention." : "All good. Today's games are ready.";
document.getElementById("when").textContent = "Checked " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
