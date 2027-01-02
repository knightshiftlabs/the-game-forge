// A Piano für Elise: screens, days, saves, links and sharing. The rules are in core.js, the show is in stage.js.
import { panel as nextUp, forget } from "/assets/today.js?v=18";
import { hold, magnet, glide } from "/assets/feel.js?v=18";
import { building, Drop, KEYS, clamp } from "./core.js?v=18";
import { today, dateOf, plan, weekday, WEEK, MOOD } from "./daily.js?v=18";
import { PARTS, part, needed, through } from "./score.js?v=18";
import { pack, unpack, roughly } from "./link.js?v=18";
import { dark, whites } from "./things.js?v=18";
import { LOOKS } from "./world.js?v=18";
import { Stage } from "./stage.js?v=18";
import * as snd from "./sound.js?v=18";

const $ = id => document.getElementById(id), body = document.body, SITE = "https://thegameforge.win/piano-fur-elise/";
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v === null || typeof v !== typeof d || Array.isArray(v) !== Array.isArray(d) ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage is off: the game still works */ } }, del(k) { try { localStorage.removeItem(k); } catch { /* fine */ } },
};
const still = matchMedia("(prefers-reduced-motion: reduce)"), coarse = matchMedia("(pointer: coarse)").matches, el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k !== null && k !== undefined && k !== false)); return e; };
const set = { snd: true, hap: true, calm: false, ...store.get("mp_set", {}) }, num = n => n.toLocaleString("en"), many = (n, w) => `${num(n)} ${w}${n === 1 ? "" : "s"}`, keysOf = n => (n ? many(n, "key") : "no keys"), cap = s => s[0].toUpperCase() + s.slice(1);
let days = store.get("mp_days", {}), best = store.get("mp_best", {}), lost = store.get("mp_lost", 0), plays = store.get("mp_plays", 0);
const buzz = p => { if (set.hap) try { navigator.vibrate && navigator.vibrate(p); } catch { /* fine */ } };
let toastT = 0, early = ""; const toast = t => { if (!body.classList.contains("open")) { early = t; return; } $("toast").textContent = t; $("toast").classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => $("toast").classList.remove("on"), 2600); };
const again = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); }, tell = t => { $("live").textContent = t; };

// ── what has been delivered ──
const good = d => d && typeof d.s === "string" && Number.isInteger(d.l), result = n => { const d = days[n]; if (!good(d)) return null; const p = d.p2 || (d.p2 = unpack(d.s)); return p ? { ...p, late: !d.t } : null; };
Object.values(days).forEach(d => { if (d && typeof d === "object") Object.defineProperty(d, "p2", { value: null, writable: true, enumerable: false }); });
const delivered = () => Object.keys(days).map(Number).filter(n => n > 0 && good(days[n]) && days[n].t === 1).sort((a, b) => a - b); // on their own day, oldest first
function streak() { const t = today(), ok = n => good(days[n]) && days[n].t === 1; let n = ok(t) ? t : t - 1, k = 0; while (n > 0 && ok(n)) { k++; n--; } return k; }
const upTo = n => { const got = delivered(), i = got.indexOf(n); return (i < 0 ? got.length : i) % PARTS.length; }; // which part of the piece a day's piano plays

// ── the keyboard along the bottom ──
const row = $("row"), K = Array.from({ length: KEYS }, (_, i) => { const e = el("i", dark(i) ? "b" : "w"); e.style.left = (dark(i) ? whites[i] - .31 : whites[i]) / 52 * 100 + "%"; e.style.setProperty("--r", Math.random() * 100 - 50 + "deg"); row.append(e); return e; });
function setKeys(keys, quick = true) { row.classList.toggle("still", quick); K.forEach((e, i) => { e.style.transitionDelay = ""; e.classList.toggle("gone", !keys[i]); e.classList.remove("hit", "off"); }); if (quick) { void row.offsetWidth; row.classList.remove("still"); } }
function zoomTo(notes) { const w = notes.map(n => whites[n.k]), a = Math.max(0, Math.min(...w) - 1.2), b = Math.min(52, Math.max(...w) + 2.2), z = clamp(52 / (b - a), 1, 2.3), from = clamp((a + b) / 2 - 26 / z, 0, 52 - 52 / z); row.style.setProperty("--zoom", z); $("strip").style.setProperty("--zoom", z); row.style.setProperty("--from", -from / 52 * z * 100 + "%"); }
const thud = i => { const q = el("u"); q.style.left = (whites[i] + (dark(i) ? 0 : .5)) / 52 * 100 + "%"; q.onanimationend = () => q.remove(); row.append(q); if (still.matches) setTimeout(() => q.remove(), 300); };
const strike = (i, ok, off) => { if (ok) { K[i].classList.toggle("off", !!off); again(K[i], "hit"); } else thud(i); };
let shown = KEYS, tickT = 0; const count = n => { shown = n; $("count").firstElementChild.textContent = n; $("count").lastElementChild.textContent = n === 1 ? "key" : "keys"; };

// ── the show ──
let run = null, stage = null, at = "load", panel = null, sent = null, photo = null, hinted = plays > 1;
const go = s => { at = body.dataset.at = s; $("home").inert = s !== "home"; $("play").inert = !["ready", "drop", "down"].includes(s); $("show").inert = s !== "concert"; $("over").inert = s !== "over"; $("sent").inert = s !== "sent"; if (stage) { stage.lift = s === "over"; stage.focus = s === "ready" || s === "drop" ? 1 : 0; } };
const near = (t, x, y) => { const e = $("near"); e.textContent = t; e.style.left = x === undefined ? "50%" : clamp(x, 60, innerWidth - 60) + "px"; e.style.top = y === undefined ? "26%" : y + "px"; again(e, "on"); setTimeout(() => e.textContent === t && e.classList.remove("on"), 1400); };
const say = {
  up() { if (at === "load") arrive(); },
  left() { K.forEach((e, i) => { if (!run.drop.keys[i] && !e.classList.contains("gone")) { e.style.transitionDelay = Math.random() * 180 + "ms"; e.classList.add("gone"); } }); again($("count"), "dip"); },
  note: strike, part(i) { const it = recital && recital[i]; if (it) { setKeys(it.piano.keys); $("for").textContent = it.label; } }, finished: () => over(true),
  event(e) {
    if (e.type === "go") { go("drop"); lit = 9; } if (e.type === "grab") buzz(8); if (e.type === "hit") { buzz([18, 30, 26]); if (run.drop.hits === 1 && !run.drop.snapped) near("Mind the piano!", innerWidth / 2, Math.max(104, innerHeight * .145)); }
    if (e.type === "past" && e.near < .28 && !run.drop.snapped) { const [x, y] = stage.onGlass(run.drop.x, run.drop.y, 3.9); near(Math.max(1, Math.round(e.near * 58)) + " cm", x, y - 96); }
    if (e.type === "strand") { buzz(30); near(e.left > 1 ? "Two strands left" : "One strand left"); tell(e.left > 1 ? "Two strands of rope left" : "One strand of rope left"); } if (e.type === "snap") buzz([40, 40, 60]); if (e.type === "land") { buzz(e.snapped ? [80, 40, 120] : e.v > 2.6 ? 40 : 12); landed(); }
  },
};

// ── getting a piano ready ──
// kind: daily, past, again (practice), friend, endless. Everything else about a run follows from that.
function ready(r, { text, resume = null, carry = null } = {}) {
  r.b = building(r.seed, r.level); r.need = needed(r.part);
  r.drop = new Drop(r.b, { needed: r.need, none: r.kind === "endless", ...(carry ? { keys: carry.keys, cents: carry.cents } : {}) }); if (resume) r.drop.replay(resume.log, resume.n);
  const put = () => { run = r; recital = null; stage.place(r.b, r.drop, { look: r.look, intro: r.intro }); body.dataset.look = LOOKS[r.look].name; setKeys(r.drop.keys); count(r.drop.left); rope(); stage.waiting = !!resume; if (text) lead(...text); go("ready"); lift(); };
  $("veil").classList.add("on"); setTimeout(put, still.matches ? 30 : 270);
}
// The first picture of a new street takes a moment, so it is drawn while the screen is still dark. Nobody sees the pause.
const lift = () => { stage.tick(0); stage.prime(); requestAnimationFrame(() => requestAnimationFrame(() => $("veil").classList.remove("on"))); };
const lead = (a, b) => { $("big").textContent = a; $("sub").textContent = b; $("how").hidden = hinted; tell(`${a}. ${b} Hold to let the rope run, let go to grab it.`); };
const daily = (n, extra = {}) => { const p = plan(n), old = n !== today(); return { kind: old ? "past" : "daily", day: n, ...p, look: weekday(n), part: old ? 0 : upTo(n), ...extra }; };
const mood = n => `${WEEK[weekday(n)]}: ${MOOD[weekday(n)]}`;
const half = () => { const r = store.get("mp_run", {}); return r.day === today() && Array.isArray(r.log) && r.log.every(Number.isInteger) && r.n > 0 && r.n < 2e4 && !result(r.day) ? r : null; };
const save = () => { if (run && run.kind === "daily" && run.drop.going && !run.drop.over) store.set("mp_run", { day: run.day, log: run.drop.log, n: run.drop.n }); };

// ── home ──
let shownDay = 0;
function paintHome() {
  const n = shownDay = today(), d = result(n), s = streak(), h = half(), run_ = s > 1 ? ` · ${s}-day streak` : "";
  $("ask").textContent = d ? "She’s still playing it." : h ? "Your piano is still hanging there." : "Elise is waiting in the street."; $("status").textContent = d ? `${d.left} of 88 keys today${run_}` : `${mood(n)}${run_}`; $("b-daily").textContent = d ? "Hear today’s piano" : h ? "Carry on" : "Deliver today’s piano";
}
function home({ back, veil = true, intro = false } = {}) {
  if (at !== "home" && at !== "load" && !back) unpush(); save(); stage.queue = []; stage.show = null; const put = () => { const n = today(), r = daily(n, { intro }); r.b = building(r.seed, r.level); r.need = needed(r.part); r.drop = new Drop(r.b, { needed: r.need }); run = r; recital = null; photo = null; stage.waiting = false; stage.place(r.b, r.drop, { look: r.look, intro }); body.dataset.look = LOOKS[r.look].name; const d = result(n); setKeys(d ? d.keys : r.drop.keys); count(KEYS); if (!intro) go("home"); paintHome(); };
  if (!veil) return put(); $("veil").classList.add("on"); setTimeout(() => { put(); lift(); }, still.matches ? 30 : 270);
}
const arrive = () => { go("home"); paintHome(); };
$("b-daily").onclick = () => {
  snd.tap(); const n = today(), d = result(n), h = half(); if (d) { push(); return hear(daily(n), d); } push();
  if (h) return ready(daily(n), { text: ["Carry on", "Hold when you’re ready."], resume: h });
  // the piano swinging behind the title is already today's, so it just carries on
  if (run && run.day === n && !run.drop.going) { setKeys(run.drop.keys); count(KEYS); rope(); lead(WEEK[weekday(n)] + "’s building", `${cap(MOOD[weekday(n)])}, and you only get one go.`); go("ready"); } else ready(daily(n), { text: [WEEK[weekday(n)] + "’s building", `${cap(MOOD[weekday(n)])}, and you only get one go.`] });
};

// ── landing ──
function landed() {
  const d = run.drop, o = d.over, fell = d.began - o.left; go("down"); plays++; store.set("mp_plays", plays); lost += fell; store.set("mp_lost", lost); if (plays > 1) hinted = true; if (run.kind === "daily") store.del("mp_run");
  for (let i = 0; i < KEYS; i++) d.cents[i] = d.keys[i] ? roughly(d.cents[i]) : 0; // rounded the way the link rounds it, so a friend hears exactly the same
  const p = run.piano = { day: run.kind === "daily" || run.kind === "past" ? run.day : 0, seed: run.seed, level: run.level, part: run.part, keys: d.keys.slice(), cents: d.cents.slice(), snapped: o.snapped, x: clamp(d.x, -4, 4), time: o.time, hits: o.hits, shirt: d.shirt, left: o.left };
  if (run.kind === "endless") { run.done = (run.done || 0) + (o.left && !o.snapped ? 1 : 0); if (o.left && !o.snapped) { stage.after(1, () => { const k = run.done; ready({ ...run, seed: Math.floor(Math.random() * 2 ** 29), level: run.level + 1, look: (run.look + 1) % 7 }, { carry: d, text: [`Building ${k + 1}`, `${cap(keysOf(o.left))} left. No repairs.`] }); }); return; } run.was = best[run.from] || 0; if (run.done > run.was) { best[run.from] = run.done; store.set("mp_best", best); } }
  if (p.day && !good(days[p.day])) { const e = { s: pack(p), l: o.left, t: run.kind === "daily" ? 1 : 0 }; Object.defineProperty(e, "p2", { value: null, writable: true, enumerable: false }); days[p.day] = e; run.fresh = true; store.set("mp_days", days); } else run.fresh = false;
  tell(o.snapped ? `The rope went. ${cap(keysOf(o.left))} left.` : `Landed. ${o.left} of 88 keys left.`); stage.after(o.snapped ? 2 : 1.15, () => concert(p));
}

// ── the concert ──
let recital = null, heard = 0;
const FULL = 80; // keep this many keys and she plays the whole part
function concert(p, { first } = {}) {
  const full = p.left >= FULL, notes = part(p.part, full).filter(n => !p.snapped || n.at < 15 * 12 || PARTS[p.part][2]), slow = heard++ ? 1.25 : 1.8; recital = null; $("for").textContent = `for ${keysOf(p.left)}`; zoomTo(notes); go("card"); snd.load(); setKeys(p.keys);
  stage.after(.42, () => { stage.seat(p, { crowd: run && run.kind === "daily" ? Math.max(1, streak()) : p.crowd ?? 2, tidy: !!first }); }); stage.after(slow, () => { $("veil").classList.remove("on"); go("concert"); stage.perform([{ piano: p, notes }], { start: .9, full }); });
}
// hearing one again: move everyone into place first, without a run
function hear(r, p, kind) { run = { ...r, kind: kind || (p.late ? "past" : r.kind), piano: p, drop: new Drop(building(r.seed, r.level), { needed: needed(r.part) }), fresh: false }; $("veil").classList.add("on"); setTimeout(() => { stage.place(run.drop.b, run.drop, { look: r.look }); body.dataset.look = LOOKS[r.look].name; concert(p, { first: true }); }, still.matches ? 30 : 270); }
$("b-skip").onclick = () => { snd.tap(); stage.hushed(); };

// ── the result ──
const LINES = [[88, "Not a scratch."], [80, "She barely noticed."], [60, "She plays round the gaps."], [35, "You can nearly tell what it is."], [2, "Beethoven would like a word."], [1, "One key left. It’s an E."], [0, "She knows it by heart."]], verdict = n => LINES.find(l => n >= l[0])[1];
const until = () => { const d = new Date(), m = Math.max(1, Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d) / 6e4)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : many(m, "minute"); };
const wait = s => `${s > 1 ? `${s}-day streak, so ${people(Math.min(12, s))} came to listen. ` : ""}${run.day === today() ? `Next piano in ${until()}.` : "The next piano is ready."}`;
setInterval(() => { if (document.hidden || panel) return; if (at === "over" && run.kind === "daily" && !recital) $("o-next").textContent = wait(streak()); if (at === "home" && shownDay !== today()) home({ back: true }); }, 15e3);
const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"], people = n => (n === 1 ? "one person" : `${NUM[n] || n} people`);
function bits(n, now) { const r = el("div", ""); for (let i = 0; i < PARTS.length; i++) r.append(el("i", i === now ? "now" : i < n ? "on" : "")); return r; }
function over(fresh) {
  if (recital) { recital = null; return home(); } const p = run.piano, kind = run.kind, day = kind === "daily", knocks = p.snapped ? "The rope went" : p.hits ? many(p.hits, "knock") : "No knocks", facts = `${knocks} · ${many(Math.round(p.time), "second")}`, them = run.sent, s = streak(); let main = "Share", link = "Try it again, just for practice", next = "";
  $("verdict").textContent = verdict(p.left); $("facts").textContent = facts; $("parts").replaceChildren(); $("o-forge").replaceChildren();
  if (kind === "heard") { const mine = them.day && result(them.day); $("verdict").textContent = mine ? score(mine.left, them.left) : "Your turn."; $("facts").textContent = mine ? "You’ve already done this building." : `Same building, same wind. ${cap(keysOf(them.left))} to beat.`; main = mine ? "Share yours" : "Take the rope"; link = ""; }
  else if (them) { $("verdict").textContent = score(p.left, them.left); main = "Send it back"; link = "Try again"; }
  if (kind === "endless") { $("verdict").textContent = run.done ? `${many(run.done, "building")}.` : "Not even one building."; $("facts").textContent = `${p.snapped ? "The rope went" : "Every key gone"}${run.done > run.was ? " · your best yet" : run.was ? ` · your best is ${run.was}` : ""}`; main = "Again"; link = "Share"; }
  if (kind === "again") { main = "Again"; link = "Share"; } if (kind === "past") next = "A past day, so your streak is as it was.";
  if (day && good(days[run.day])) { const k = upTo(run.day); $("parts").replaceChildren(el("span", "", `Part ${k + 1} of ${PARTS.length} of Für Elise`), bits(k, k)); if (run.day === today()) $("o-forge").replaceChildren(nextUp("piano")); next = wait(s); }
  $("o-main").textContent = main; $("o-again").textContent = link; $("o-next").textContent = next; go("over"); calmFrom = performance.now(); tell(`${$("verdict").textContent} ${$("facts").textContent}`); $("over").focus({ preventScroll: true }); if (fresh) buzz(12);
  photo = null; const k = run; if (ownPiano(p)) setTimeout(() => { if (at === "over" && run === k && !panel) picture(p).then(f => { if (run === k) photo = f; }).catch(() => {}); }, 1500);
}
const score = (a, b) => (a === b ? `A draw, ${keysOf(a)} each.` : a > b ? `You win, ${a} ${a === 1 ? "key" : "keys"} to ${b || "none"}.` : `They win, ${b} ${b === 1 ? "key" : "keys"} to ${a || "none"}.`);
const replay = () => { const r = run; ready({ kind: r.kind === "friend" || r.sent ? "friend" : "again", day: 0, seed: r.seed, level: r.level, look: r.look, part: r.part, sent: r.sent }, { text: r.sent ? [`Beat ${keysOf(r.sent.left)}`, "Same building. Same wind."] : ["Once more", "Same building, just for practice."] }); };
$("o-home").onclick = () => { snd.tap(); home(); };
$("o-main").onclick = () => { snd.tap(); if (run.kind === "heard") { const t = run.sent, mine = t.day && result(t.day); if (mine) return share(mine); return answer(); } if (run.kind === "endless") return endless(run.from); if (run.kind === "again") return replay(); share(run.piano); };
$("o-again").onclick = () => { snd.tap(); if (run.kind === "endless" || run.kind === "again") return share(run.piano); replay(); };

// ── a piano from a friend ──
function receive(s = location.hash.slice(1)) {
  if (s.length < 20) return false; const p = unpack(s); try { history.replaceState(null, "", location.pathname + location.search); } catch { /* fine */ } if (!p || p.day > today() + 1) { toast("That link is damaged, so here’s today’s piano."); return false; }
  if (p.day) Object.assign(p, plan(p.day)); sent = p; const look = p.day ? weekday(p.day) : (p.level - 1) % 7; run = { kind: "heard", sent: p, piano: p, day: p.day, seed: p.seed, level: p.level, look, part: p.part, b: building(p.seed, p.level) }; run.drop = new Drop(run.b, { needed: needed(p.part) }); stage.place(run.b, run.drop, { look }); body.dataset.look = LOOKS[look].name; go("sent"); tell("Someone sent you a piano. It was in one piece when it left."); return true;
}
$("b-hear").onclick = () => { snd.wake(); snd.load(); push(); concert(sent, { first: true }); }; $("b-no").onclick = () => { snd.tap(); home({ back: true }); };
// their building. If it's today's, this is your one go at it.
function answer() { const t = run.sent, now = t.day === today() && !result(t.day), r = t.day && t.day <= today() ? { ...daily(t.day), sent: t } : { kind: "friend", day: 0, seed: t.seed, level: t.level, look: (t.level - 1) % 7, part: t.part, sent: t }; if (r.day && !now) r.kind = result(t.day) ? "friend" : "past"; ready(r, { text: [`Beat ${keysOf(t.left)}`, now ? "It’s today’s building, so you only get one go." : "Same building. Same wind."] }); }
addEventListener("hashchange", () => { if (at !== "drop" && at !== "down" && location.hash.length > 20) { shut(); receive(); } });

// ── sharing: the piano itself as a link, and a picture of it ──
const ownPiano = p => p === run.piano && !run.sent && run.kind !== "endless";
const blocks = keys => Array.from({ length: 8 }, (_, i) => { const n = keys.slice(i * 11, i * 11 + 11).filter(Boolean).length; return n > 9 ? "\u2B1C" : n > 5 ? "\u{1F7E8}" : n > 0 ? "\u{1F7E5}" : "\u2B1B"; }).join("");
const words = p => (run.kind === "endless" && p === run.piano ? `A Piano für Elise, Endless\nOne piano, ${many(run.done || 0, "building")}, no repairs\n${SITE}` : `A Piano für Elise${p.day ? ` #${p.day}` : ""}\nFür Elise, for ${keysOf(p.left)}\n${blocks(p.keys)}\nHave a listen: ${SITE}#${pack(p)}`);
async function picture(p) {
  const W = 1080, H = 1350, c = stage.still(W, H), x = c.getContext("2d"), L = LOOKS[run.look].dark, serif = '"Bodoni Moda Variable", Didot, Georgia, serif', sans = '-apple-system, BlinkMacSystemFont, "Inter", system-ui, sans-serif'; try { await document.fonts.load(`italic 500 180px ${serif}`); await document.fonts.load(`500 60px ${serif}`); } catch { /* it will use another */ }
  const fade = (a, b, k) => { const g = x.createLinearGradient(0, a, 0, b); g.addColorStop(0, `rgba(${L},${k})`); g.addColorStop(1, `rgba(${L},0)`); x.fillStyle = g; x.fillRect(0, Math.min(a, b), W, Math.abs(b - a)); }; fade(0, 430, .72); fade(H, H - 470, .94);
  x.fillStyle = "#fff6e6"; x.textAlign = "center"; x.shadowColor = `rgba(${L},.6)`; x.shadowBlur = 30; x.font = `italic 500 176px ${serif}`; try { x.letterSpacing = "-4px"; } catch { /* older browsers */ } x.fillText("Für Elise", W / 2, 196); x.font = `400 62px ${serif}`; try { x.letterSpacing = "0px"; } catch { /* older browsers */ } x.fillText(`for ${keysOf(p.left)}`, W / 2, 280); x.shadowBlur = 0;
  const y = 1090, w = W - 120, h = 104, u = w / 52; x.fillStyle = "#2b0910"; x.beginPath(); if (x.roundRect) x.roundRect(52, y - 10, W - 104, h + 20, 14); else x.rect(52, y - 10, W - 104, h + 20); x.fill(); for (const d of [false, true]) for (let i = 0; i < KEYS; i++) if (dark(i) === d && p.keys[i]) { x.fillStyle = d ? "#17131a" : "#fff8ea"; x.fillRect(60 + (d ? whites[i] - .31 : whites[i] + .04) * u, y, (d ? .62 : .92) * u, d ? h * .6 : h); }
  x.fillStyle = "#fff6e6"; x.font = `600 38px ${sans}`; x.textAlign = "left"; x.fillText(`A Piano für Elise${p.day ? `, day ${p.day}` : ""}`, 60, 1284); x.textAlign = "right"; x.globalAlpha = .86; x.font = `500 36px ${sans}`; x.fillText("thegameforge.win", W - 60, 1284);
  const b = await new Promise(ok => c.toBlob(ok, "image/jpeg", .9)); return { c, file: b && new File([b], "a-piano-fur-elise.jpg", { type: "image/jpeg" }) };
}
// The link and the picture go out separately, because some apps keep only one of the two when they get both.
const menu = navigator.share && (coarse || !navigator.clipboard);
function share(p) {
  if (!ownPiano(p)) return send(words(p));
  open("Share", () => {
    const k = run, frame = el("div", "photo"), a = el("button", "big", menu ? "Send the link" : "Copy the link"), b = el("button", "soft", "Save the picture"); b.disabled = true; magnet(a);
    a.onclick = () => { snd.tap(); send(words(p)).then(sent_ => { if (sent_) shut(); }); };
    (photo ? Promise.resolve(photo) : picture(p)).then(q => { if (run !== k) return; photo = q; q.c.setAttribute("role", "img"); q.c.setAttribute("aria-label", `Elise at the piano in the street. Für Elise, for ${keysOf(p.left)}.`); frame.append(q.c); if (!q.file) return; const hand = menu && navigator.canShare && navigator.canShare({ files: [q.file] }); if (hand) b.textContent = "Share the picture"; b.disabled = false; b.onclick = () => { snd.tap(); hand ? navigator.share({ files: [q.file] }).then(() => shut(), e => { if (!e || e.name !== "AbortError") keep(q.file); }) : keep(q.file); }; }).catch(() => { b.hidden = true; });
    return [frame, el("div", "give", P("The link plays them this exact piano, then hands them the rope."), a, b)];
  }, "sharing");
}
function keep(f) { const u = URL.createObjectURL(f), l = el("a"); l.href = u; l.download = f.name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 9000); shut(); toast("Saved to your downloads."); }
// the device's own share menu where there is one, otherwise a copy. True once it has gone.
async function send(text) {
  if (menu) try { await navigator.share({ text }); return true; } catch (e) { if (e && e.name === "AbortError") return false; }
  try { await navigator.clipboard.writeText(text); toast("Copied. Paste it to someone."); return true; } catch { /* try the old way */ }
  const t = el("textarea"); t.id = "raw"; t.readOnly = true; t.value = text; body.append(t); t.focus(); t.select(); let ok = false; try { ok = document.execCommand("copy"); } catch { /* fine */ } if (ok) { t.remove(); toast("Copied. Paste it to someone."); } else t.addEventListener("blur", () => t.remove()); return ok;
}

// ── the phone's back button closes what is open ──
let pushed = 0, skip = 0; const push = () => { try { history.pushState({ mp: 1 }, ""); pushed++; } catch { /* fine */ } }, unpush = () => { if (pushed > 0) { pushed--; skip++; try { history.back(); } catch { skip--; } } };
addEventListener("popstate", () => { if (skip > 0) { skip--; return; } if (pushed > 0) pushed--; if (panel) shut(true); else if (at !== "home") home({ back: true }); });

// ── sheets ──
let came = null; const sheet = (s, on) => { s.classList.toggle("on", on); s.setAttribute("aria-hidden", String(!on)); s.inert = !on; };
function open(title, fill, cls = "") { if (!panel) { came = document.activeElement; push(); } panel = title; $("p-h").textContent = title; $("p-b").className = `body ${cls}`; $("p-b").replaceChildren(...fill().filter(Boolean)); $("p-b").scrollTop = 0; sheet($("panel"), true); $("scrim").classList.add("on"); $("home").inert = $("over").inert = true; $("p-x").focus({ preventScroll: true }); snd.tap(); }
function shut(back) { if (!panel) return; panel = null; sheet($("panel"), false); $("scrim").classList.remove("on"); $("home").inert = at !== "home"; $("over").inert = at !== "over"; if (!back) unpush(); if (came && came.isConnected) came.focus({ preventScroll: true }); }
const from = f => { shut(true); pushed = Math.max(0, pushed - 1); push(); f(); }; // start something from a sheet: one step back leads home
$("p-x").onclick = () => { snd.tap(); shut(); }; $("scrim").onclick = () => shut();
{ // pull the sheet down to close it; it follows the finger, and a flick is enough
  const p = $("panel"), dark_ = $("scrim"); let y0 = 0, y = 0, id = null, last = [];
  for (const g of [p.querySelector(".grab"), p.querySelector("header")]) {
  g.addEventListener("pointerdown", e => { if (id !== null || e.button || e.target.closest("button")) return; id = e.pointerId; g.setPointerCapture(id); y0 = e.clientY; y = 0; last = [[e.timeStamp, y0]]; p.classList.add("drag"); dark_.classList.add("drag"); });
  g.addEventListener("pointermove", e => { if (e.pointerId !== id) return; const d = e.clientY - y0; y = d > 0 ? d : d * 90 / (90 - d); last.push([e.timeStamp, e.clientY]); if (last.length > 5) last.shift(); p.style.transform = `translateY(${y}px)`; dark_.style.opacity = y > 0 ? (1 - .9 * Math.min(1, y / p.offsetHeight)).toFixed(3) : ""; });
  const up = e => { if (e.pointerId !== id) return; id = null; const [a, b] = [last[0], last[last.length - 1]], v = (b[1] - a[1]) / Math.max(1, b[0] - a[0]); p.classList.remove("drag"); dark_.classList.remove("drag"); p.style.transform = dark_.style.opacity = ""; if (y + v * 180 > 130) shut(); }; g.addEventListener("pointerup", up); g.addEventListener("pointercancel", up);
  }
}
const h3 = t => el("h3", "", t), P = t => el("p", "", t), link = (t, h) => { const a = el("a", "", t); a.href = h; return a; }, NS = "http://www.w3.org/2000/svg", shape = (tag, o) => { const e = document.createElementNS(NS, tag); for (const k in o) e.setAttribute(k, o[k]); return e; };
const mini = keys => { const s = shape("svg", { viewBox: "0 0 104 20", class: "keys", "aria-hidden": "true", preserveAspectRatio: "none" }), w = [], b = []; for (let i = 0; i < KEYS; i++) if (keys[i]) (dark(i) ? b : w).push(dark(i) ? `M${whites[i] * 2 - .6} 0h1.2v11.500h-1.200z` : `M${whites[i] * 2 + .1} 0h1.800v20h-1.800z`); s.append(shape("path", { class: "kw", d: w.join("") || "M0 0" }), shape("path", { class: "kb", d: b.join("") || "M0 0" })); return s; };
const seg = (name, opts, now, pick) => { const g = el("div", "seg"); g.setAttribute("role", "radiogroup"); g.setAttribute("aria-label", name); opts.forEach(([v, t, full]) => { const b = el("button", "", t); b.setAttribute("role", "radio"); if (full) b.setAttribute("aria-label", full); b.setAttribute("aria-checked", String(v === now)); b.onclick = () => { g.querySelectorAll("button").forEach(c => c.setAttribute("aria-checked", String(c === b))); snd.tap(); pick(v); }; g.append(b); }); return glide(g); };
const toggle = (name, small, key, then) => { const b = el("button", "line", el("span", "", name, small && el("small", "", small)), el("span", "switch")); b.setAttribute("role", "switch"); b.setAttribute("aria-checked", String(!!set[key])); b.onclick = () => { set[key] = !set[key]; b.setAttribute("aria-checked", String(set[key])); store.set("mp_set", set); then && then(); if (key !== "snd") snd.tap(); }; return b; };
const date = (n, o = { weekday: "long", day: "numeric", month: "long" }) => dateOf(n).toLocaleDateString("en-GB", o);

const endless = lv => ready({ kind: "endless", day: 0, seed: Math.floor(Math.random() * 2 ** 29), level: lv, from: lv, look: (lv - 1) % 7, part: 0, done: 0 }, { text: ["Building 1", "One piano, no repairs."] });
$("b-endless").onclick = () => open("Endless", () => {
  let lv = clamp(Math.floor(store.get("mp_from", 1)), 1, 7); const info = P(""), start = el("button", "big", "Start"), mark = () => { info.textContent = `${WEEK[lv - 1]} is ${MOOD[lv - 1]}. ${best[lv] ? `Your best from here is ${many(best[lv], "building")}.` : "You haven’t started from here yet."}`; }; mark(); magnet(start); start.onclick = () => { store.set("mp_from", lv); from(() => { run = null; endless(lv); }); };
  return [P("One piano, and nobody to mend it. Each building is harder than the last, and lost keys stay lost. Keep going until there’s nothing left to play."), h3("Start on a"), seg("Start on a", WEEK.map((w, i) => [i + 1, w[0], w]), lv, v => { lv = v; mark(); }), info, el("div", "stick", start)];
});
$("b-past").onclick = () => open("Past days", () => {
  const t = today(), out = []; for (let n = t - 1; n >= Math.max(1, t - 120); n--) { const d = result(n), b = el("button", "line", el("span", "", date(n, { weekday: "long", day: "numeric", month: "short" }), el("small", "", `Day ${n}, ${MOOD[weekday(n)]}`)), d && mini(d.keys), el("b", "", d ? String(d.left) : "Play")); b.setAttribute("aria-label", `Day ${n}, ${date(n)}. ${d ? `${d.left} keys` : "Not played"}`); b.onclick = () => from(() => (d ? hear({ ...daily(n), part: d.part }, d, d.late ? "past" : "daily") : ready(daily(n), { text: [`Day ${n}`, "A past day, so it won’t change your streak."] }))); out.push(b); }
  return out.length ? [P("Any day you missed is still here. Past days don’t change your streak or your recital."), el("div", "list", ...out)] : [P("This is day 1, so there are no past days yet. Come back tomorrow and today will be here.")];
});
$("b-recital").onclick = () => open("Recital", () => {
  const got = delivered(), rounds = Math.max(1, Math.ceil(got.length / PARTS.length)); let k = rounds - 1; const list = el("div", "list"), play = el("button", "big wide", "Play it all"), sum = P(""); magnet(play);
  const fill = () => { const mine = got.slice(k * PARTS.length, (k + 1) * PARTS.length), all = mine.map(n => result(n)).filter(Boolean); list.replaceChildren(...PARTS.map((_, i) => { const n = mine[i], d = n && result(n), b = el(d ? "button" : "div", d ? "line" : "line no", el("span", "", `Part ${i + 1}`, el("small", "", d ? date(n) : i === mine.length ? "Comes with your next piano" : "Not yet")), d && mini(d.keys), d && el("b", "", String(d.left))); if (d) { b.setAttribute("aria-label", `Part ${i + 1}, ${date(n)}, ${d.left} keys. Play it`); b.onclick = () => from(() => perform(all.slice(i, i + 1), i)); } return b; }));
    play.hidden = !all.length; play.textContent = all.length > 1 ? "Play it all" : "Play it"; play.onclick = () => from(() => perform(all, 0)); const keep = all.reduce((a, d) => a + d.left, 0); sum.textContent = all.length === PARTS.length ? `The whole piece, on ${PARTS.length} pianos, with ${num(keep)} keys between them.` : all.length ? `${all.length} of ${PARTS.length} parts so far, each on the piano you delivered that day.` : "Nothing to hear yet. Deliver today’s piano and it starts here."; }; fill();
  return [P("Every piano you deliver on its day adds the next part of Für Elise. Two weeks gets you to the end."), rounds > 1 && seg("Performance", Array.from({ length: Math.min(4, rounds) }, (_, i) => [Math.max(0, rounds - 4) + i, `No. ${Math.max(0, rounds - 4) + i + 1}`]), k, v => { k = v; fill(); }), sum, play, list];
});
// the whole thing so far, each part on the piano that came that day
function perform(all, first) {
  const at_ = through(first, first + all.length), keep = all.reduce((a, d) => a + d.left, 0), one = all.length === 1, x = all[0].x; recital = null; run = { kind: "recital", piano: all[0], look: 4, drop: run.drop }; zoomTo(at_.flatMap(a => a.notes)); $("for").textContent = one ? `part ${first + 1}, for ${keysOf(all[0].left)}` : `for ${num(keep)} keys, on ${all.length} pianos`; setKeys(all[0].keys); go("card"); $("veil").classList.add("on"); snd.load();
  stage.after(.42, () => { stage.W.light(4); body.dataset.look = "dusk"; stage.seat({ ...all[0], snapped: false, x }, { crowd: Math.min(12, all.length), tidy: true }); }); stage.after(2, () => { recital = all.map((piano, i) => ({ piano: { ...piano, snapped: false }, notes: at_[i].notes, label: one ? `part ${first + 1}, for ${keysOf(piano.left)}` : `part ${first + i + 1}, for ${keysOf(piano.left)}` })); $("veil").classList.remove("on"); go("concert"); stage.perform(recital, { start: 1, full: keep / all.length >= FULL, shots: !one, slow: first + all.length === PARTS.length }); });
}
$("b-stats").onclick = () => open("Statistics", () => {
  const got = delivered(), left = got.map(n => days[n].l); let top = 0, k = 0, prev = -9; for (const n of got) { k = n === prev + 1 ? k + 1 : 1; prev = n; top = Math.max(top, k); } const s = el("div", "stats"); for (const [v, t] of [[got.length, "delivered"], [streak(), "streak"], [top, "longest"], [left.length ? Math.max(...left) : 0, "best"]]) s.append(el("div", "", el("b", "", String(v)), el("span", "", t)));
  const B = [[88, 88], [66, 87], [44, 65], [22, 43], [0, 21]], c = B.map(([a, b]) => left.filter(x => x >= a && x <= b).length), m = Math.max(1, ...c), d = result(today()), bars = el("div", "bars"); B.forEach(([a, b], i) => { const g = shape("svg", { "aria-hidden": "true" }); g.append(shape("rect", { width: "100%", height: 26, rx: 8 }), shape("rect", { width: c[i] / m * 100 + "%", height: 26, rx: 8, class: "v" })); const r = el("div", d && !d.late && d.left >= a && d.left <= b ? "now" : "", a === b ? "All 88" : `${a}–${b}`, g); r.setAttribute("role", "img"); r.setAttribute("aria-label", `${a === b ? "All 88" : `${a} to ${b}`} keys: ${many(c[i], "day")}`); bars.append(r); });
  return [s, h3("How many keys you kept"), bars, el("p", ""), P(lost ? `Keys lost so far, in every game you’ve played: ${num(lost)}.${lost >= 88 ? ` That’s ${+(lost / 88).toFixed(1)} pianos.` : ""}` : "You haven’t lost a key yet. Give it time.")];
});
$("b-set").onclick = () => open("Settings", () => {
  const how = el("ol", "how2", ...["Hold anywhere to let the rope run, and let go to grab it. The space bar works too.", "The piano swings by itself. Wait for your moment, then drop through the gap.", "Every knock costs keys. The rope wears out after about 40 seconds, so don’t wait all day.", "Brake before the street. A hard landing costs keys too."].map(t => el("li", "", t)));
  const wipe = el("button", "line warn hold", el("span", "", "Erase my progress")); hold(wipe, { idle: "Erase my progress", more: "Keep holding to erase everything", twice: "Press again to erase everything", say: t => { wipe.firstChild.textContent = t; }, done: () => { for (const k of ["mp_days", "mp_run", "mp_best", "mp_lost", "mp_plays", "mp_from"]) store.del(k); forget("piano"); days = {}; best = {}; lost = plays = 0; hinted = false; paintHome(); setKeys(run.drop.keys); shut(); toast("Everything is erased"); } });
  const links = el("div", "links", link("All games", "/"), link("Status", "/status.html"), link("Privacy", "/privacy.html"), link("Terms", "/terms.html"), link("Contact", "mailto:hello@thegameforge.win"), link("Source", "https://github.com/knightshiftlabs/the-game-forge"), link("Licences", "/piano-fur-elise/licences.txt"), link("KnightShift Labs", "https://byknightshift.com"));
  return [el("div", "list", toggle("Sound", "", "snd", () => { quiet(!set.snd); if (set.snd) { snd.wake(); setTimeout(snd.tap, 60); } }), navigator.vibrate && coarse ? toggle("Vibration", "", "hap", () => buzz(20)) : null, toggle("Steady camera", "No shaking when the piano hits something", "calm", () => { stage.calm = still.matches || set.calm; })),
    h3("How to play"), how, P("The day’s building is the same for everyone, and you get one go at it. Mondays are gentle. Sundays are not."), P("Whatever’s left, she’ll play it. Each piano delivered on its day takes her one part further into Für Elise, and every day in a row brings one more person out to listen."), P("When it’s over, the keys along the bottom are yours. Have a go on what’s left."),
    h3("About"), P("A Piano für Elise is made by KnightShift Labs for The Game Forge. The code was written mostly by Claude, an AI assistant made by Anthropic. No accounts, no ads. Your results stay in this browser."), P("Music: Für Elise by Ludwig van Beethoven, from the Mutopia Project. Piano: Salamander Grand Piano by Alexander Holm (CC BY 3.0), shortened for the game. 3D: three.js (MIT licence). Lettering: Bodoni Moda."), links, h3("Your progress"), el("div", "list", wipe)];
});
const quiet = v => { snd.mute(v); body.classList.toggle("quiet", v); $("b-mute").setAttribute("aria-pressed", String(!v)); }; quiet(!set.snd); $("b-mute").onclick = () => { set.snd = !set.snd; store.set("mp_set", set); quiet(!set.snd); if (set.snd) snd.wake(); };
for (const id of ["b-daily", "o-main", "b-hear"]) magnet($(id));

// ── the keys along the bottom are a piano. With a mouse, they rise a little to meet the pointer. ──
{
  const strip = $("strip"), held = new Map(); let over_ = false; // as many fingers as you like: each remembers its own key
  const which = e => { const r = row.getBoundingClientRect(), u = clamp((e.clientX - r.left) / r.width * 52, 0, 51.99), w = Math.floor(u), i = whites.findIndex((n, k) => n === w && !dark(k)); if (e.clientY < r.top + r.height * .6) { if (i > 0 && dark(i - 1) && u - w < .33) return i - 1; if (i < 87 && dark(i + 1) && u - w > .67) return i + 1; } return i; };
  const keys = () => (at === "over" && run.piano ? run.piano : at === "home" && result(today())) || null;
  const sound = (i, v = .75) => { const p = keys(), ok = p ? p.keys[i] : true, c = p ? p.cents[i] || 0 : 0; ok ? snd.note(i + 21, { vel: v, cents: c, dur: .9, pan: (i - 44) / 90 }) : snd.tok(); strike(i, ok, Math.abs(c) > 12); buzz(ok ? 6 : 14); if (ok && at === "over" && stage.at) stage.down[i] = .2; if (!ok && at === "over") stage.flinch = .6; }; strip.sound = sound;
  strip.addEventListener("pointerdown", e => { if (at !== "home" && at !== "over") return; e.preventDefault(); snd.wake(); snd.load(); strip.setPointerCapture(e.pointerId); const i = which(e); held.set(e.pointerId, i); sound(i); });
  strip.addEventListener("pointermove", e => { if (held.has(e.pointerId)) { const i = which(e); if (i !== held.get(e.pointerId)) { held.set(e.pointerId, i); sound(i, .6); } } if (e.pointerType === "mouse" && !still.matches && (at === "home" || at === "over")) { over_ = true; const r = row.getBoundingClientRect(), u = (e.clientX - r.left) / r.width * 52; K.forEach((k, i) => { const d = Math.abs(u - (dark(i) ? whites[i] : whites[i] + .5)), y = d < 5 ? -7 * Math.exp(-d * d / 4.5) : 0; k.style.translate = y < -.2 ? `0 ${y.toFixed(1)}px` : ""; }); } });
  const up = e => held.delete(e.pointerId); strip.addEventListener("pointerup", up); strip.addEventListener("pointercancel", up); strip.addEventListener("pointerleave", () => { if (over_) { over_ = false; K.forEach(k => { k.style.translate = ""; }); } });
}
const LETTERS = "awsedftgyhujkolp"; // on a computer, the letter keys play it too: A is middle C

// ── one thumb ──
const press = v => { if (!stage || !run) return; if (v && at === "ready") { stage.waiting = false; if (run.drop.going) go("drop"); } stage.hold = v && (at === "ready" || at === "drop"); }, button = e => e.target.closest && e.target.closest("button, a, .sheet, #strip, textarea");
let thumb = null; const hurry = () => { if (at === "load" && stage && body.classList.contains("open")) stage.rush = 3.4; };
addEventListener("pointerdown", e => { snd.wake(); hurry(); if (at === "home" && !button(e) && stage.poke(e.clientX, e.clientY)) buzz(8); if (thumb === null && !button(e) && (e.button || 0) === 0) { thumb = e.pointerId; press(true); } }, { passive: true }); for (const t of ["pointerup", "pointercancel"]) addEventListener(t, e => { snd.wake(); if (e.pointerId === thumb) { thumb = null; press(false); } }); addEventListener("blur", () => { thumb = null; press(false); }); addEventListener("touchend", () => snd.wake(), { passive: true });
$("c").addEventListener("touchstart", e => e.preventDefault(), { passive: false }); addEventListener("contextmenu", e => { if (!e.target.closest("textarea")) e.preventDefault(); });
addEventListener("keydown", e => {
  hurry(); if (e.key === "Escape") { if (panel) shut(); else if (at !== "home" && at !== "load") home({ back: at === "sent" }); return; } if (panel || e.metaKey || e.ctrlKey || e.altKey) return;
  const i = e.key.length === 1 ? LETTERS.indexOf(e.key.toLowerCase()) : -1; if (i >= 0 && !e.repeat && (at === "home" || at === "over")) { snd.wake(); snd.load(); $("strip").sound(39 + i); return; }
  if (["Space", "Enter", "ArrowDown"].includes(e.code) && !button(e) && (at === "ready" || at === "drop")) { e.preventDefault(); snd.wake(); if (!e.repeat) press(true); }
}); addEventListener("keyup", e => { if (["Space", "Enter", "ArrowDown"].includes(e.code)) press(false); });
$("b-quit").onclick = () => { snd.tap(); home(); };

// ── the rope in the corner ──
const strands = [...$("rope").querySelectorAll("path")]; let lit = 9; function rope() { const f = run.drop.rope, d = run.drop; strands.forEach((p, i) => { p.style.strokeDashoffset = (100 - clamp(f * 3 - (2 - i), 0, 1) * 100).toFixed(1); }); if (d.strands !== lit) { lit = d.strands; $("rope").classList.toggle("last", lit < 2); $("rope").setAttribute("aria-label", lit > 2 ? "Rope left" : lit > 1 ? "Two strands of rope left" : lit ? "One strand of rope left" : "The rope has gone"); } }

// ── every frame ──
let last = 0, awake = true, before = 0, calmFrom = 0;
function frame(now) {
  if (!awake) return; requestAnimationFrame(frame); const real = now - last; if (panel ? real < 60 : at === "over" && now - calmFrom > 12000 && real < 30) return; // spare the battery when little is happening
  last = now; const dt = Math.min(.05, real / 1000 || 0); if (window.__still) return; if (at === "drop" || at === "concert") stage.watch(now - before); before = now; step(dt); stage.draw();
}
function step(dt) {
  if (!stage.waiting) stage.tick(dt); if (at === "drop") rope();
  if (run && run.drop && (at === "drop" || at === "down") && shown !== run.drop.left) { tickT += dt; while (tickT > .035 && shown !== run.drop.left) { tickT -= .035; count(Math.max(run.drop.left, shown - Math.ceil((shown - run.drop.left) / 14))); } }
}
document.addEventListener("visibilitychange", () => { if (document.hidden) { awake = false; save(); press(false); if (at === "drop") stage.waiting = true; snd.rest(); } else { if (!awake) { awake = true; last = before = performance.now(); requestAnimationFrame(frame); } if (at === "drop" && stage.waiting) { lead("Still hanging", "Hold to carry on."); go("ready"); } if (at === "home" && shownDay !== today()) home({ back: true }); if (set.snd) snd.wake(); } });
addEventListener("pagehide", save); addEventListener("resize", () => stage && stage.size()); still.addEventListener("change", () => { if (stage) stage.calm = still.matches || set.calm; });

// ── open up: first the lettering, then the street, and only then the curtain ──
async function begin() {
  const type = document.fonts && document.fonts.load ? Promise.all(["500 40px", "italic 500 40px"].map(f => document.fonts.load(`${f} "Bodoni Moda Variable"`, "für Elise"))).catch(() => {}) : null; await Promise.race([type, new Promise(ok => setTimeout(ok, 1500))]);
  try { stage = new Stage($("c"), say, { calm: still.matches || set.calm, mobile: coarse }); } catch { stage = null; }
  if (!stage) { go("flat"); $("flat").hidden = false; $("c").hidden = $("strip").hidden = true; $("veil").classList.remove("on"); $("f-next").append(nextUp("piano")); return; }
  sheet($("panel"), false); if (receive()) snd.aloud(); else home({ back: true, veil: false, intro: !still.matches && !climbed() }); $("c").addEventListener("webglcontextlost", e => e.preventDefault());
  await Promise.race([stage.warm(), new Promise(ok => setTimeout(ok, 6000))]); stage.tick(0); stage.prime(); last = before = performance.now(); requestAnimationFrame(frame); setTimeout(() => { body.classList.add("open"); $("veil").classList.remove("on"); if (early) toast(early); }, 60); setTimeout(snd.load, 1500);
}
begin();
function climbed() { try { const s = sessionStorage.getItem("mp_up"); sessionStorage.setItem("mp_up", "1"); return s === "1"; } catch { return false; } } // the climb up the building is only shown once a visit
try { navigator.serviceWorker.addEventListener("controllerchange", () => snd.keep(), { once: true }); } catch { /* no offline helper here */ }
if (location.hostname.endsWith("thegameforge.win")) try { navigator.serviceWorker && navigator.serviceWorker.register("/sw.js").catch(() => {}); } catch { /* fine */ }
if (/[?&]test\b/.test(location.search) || window.__still) window.__mp = { get stage() { return stage; }, step, pack, unpack, get run() { return run; }, get at() { return at; }, get days() { return days; }, go, home, ready, daily, concert, over, picture, words, perform, receive, press, set photo(v) { photo = v; } };
