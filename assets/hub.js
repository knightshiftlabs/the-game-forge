// The hub shows, for each game, whether today's puzzle has been played. Everything comes from this device.
import { localDate, store, registerOffline, LINEUP_STATS_KEY } from "/assets/forge.js?v=18";
import { look, next, marks, card, share, can3d, N, WORD } from "/assets/today.js?v=18";
import { magnet } from "/assets/feel.js?v=18";
import { today as chaiDay, ROUNDS } from "/cutting-chai/daily.js?v=18";
import { today as biggerDay } from "/slightly-bigger/daily.js?v=18";
import { today as pianoDay } from "/piano-fur-elise/daily.js?v=18";

const s = store.get(LINEUP_STATS_KEY, null);
const state = document.getElementById("lineup-state");
if (state && s && s.lastPlayed === localDate() && Array.isArray(s.lastCorrect) && Array.isArray(s.lastPlayerOrder)) {
  const right = s.lastPlayerOrder.filter((n, i) => (n && n.name || n) === (s.lastCorrect[i] && s.lastCorrect[i].name || s.lastCorrect[i])).length;
  state.textContent = `Played today: ${right} of 5. Come back tomorrow. We've got plans.`;
  state.classList.add("done");
}

const chai = document.getElementById("chai-state");
const saved = store.get("chai_days", null), cup = saved && saved[chaiDay()];
if (chai && cup && Array.isArray(cup.o) && cup.o.length > 0 && cup.o.every(Number.isFinite)) {
  if (cup.o.length >= ROUNDS) {
    chai.textContent = `Played today: ${cup.o.reduce((a, b) => a + b, 0)} ml off. Fresh chai tomorrow.`;
    chai.classList.add("done");
  } else chai.textContent = `Today's chai is half poured: round ${cup.o.length + 1} of ${ROUNDS}.`;
}

const bigger = document.getElementById("bigger-state"), all = store.get("sb_days", null), run = store.get("sb_run", null), mine = all && all[biggerDay()];
const things = n => `${n} ${n === 1 ? "thing" : "things"}`;
if (bigger && mine && Array.isArray(mine.c)) { bigger.textContent = `Played today: ${things(mine.c.length)}. A new pair tomorrow.`; bigger.classList.add("done"); }
else if (bigger && run && run.day === biggerDay() && !run.past && Array.isArray(run.chain)) bigger.textContent = `Today's run is paused at ${things(run.chain.length)}.`;

const deck = document.getElementById("deck-state"), cd = store.get("cleandeckdaily.v1", null), now = new Date(), dayNo = Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
const won = cd && cd.days && cd.days[dayNo];
if (deck && won && [1, 2, 3].includes(won.s)) { deck.textContent = `Won today with ${won.s} ${won.s === 1 ? "star" : "stars"}. New deal tomorrow.`; deck.classList.add("done"); }
else if (deck && cd && cd.cur && cd.cur.n === dayNo && Array.isArray(cd.cur.log) && cd.cur.log.length) deck.textContent = "Today's deal is waiting where you left it.";
if (deck && !(won && won.s) && !can3d()) deck.textContent = "Needs 3D graphics, which are off in this browser.";

const piano = document.getElementById("piano-state"), pianos = store.get("mp_days", null), came = pianos && pianos[pianoDay()], hung = store.get("mp_run", null);
if (piano && came && Number.isInteger(came.l)) { piano.textContent = `Delivered today with ${came.l} of 88 keys. A new building tomorrow.`; piano.classList.add("done"); }
else if (piano && !can3d()) piano.textContent = "Needs 3D graphics, which are off in this browser.";
else if (piano && hung && hung.day === pianoDay()) piano.textContent = "Today's piano is still hanging there.";

// Today's Forge: shown once there is something to show, so a first visit is just the games.
const box = document.getElementById("today");
function forge() {
  const s = look(); box.hidden = !s.count && !s.streak; if (box.hidden) return;
  const n = next(s), a = document.getElementById("today-next"), b = document.getElementById("today-share"), days = `${s.streak}-day streak`;
  document.getElementById("today-line").textContent = s.count === N ? `All ${WORD} done.${s.streak > 1 ? ` ${days}.` : ""} Fresh ones at midnight.` : s.count ? `${s.count} of ${N} played${s.streak > 1 ? `, ${days}` : ""}.` : `${days}. Play any one game to keep it.`;
  document.getElementById("today-marks").replaceChildren(marks(s)); box.classList.toggle("full", s.count === N);
  a.hidden = !n; if (n) { a.href = n.url; a.textContent = `Want to play ${n.name} next?`; if (!s.count) a.textContent = `Want to play ${n.name}?`; }
  b.hidden = !s.count; let file = null; if (s.count) card(s).then(f => { file = f; }).catch(() => {});
  b.onclick = async () => { document.getElementById("today-say").textContent = await share(s, file); };
}
forge(); magnet(document.getElementById("today-next"));
// Pictures that have to be waited for come up softly over the tile's own colour. Ones that are here already just show.
for (const p of document.querySelectorAll(".tile-art")) if (!p.complete) { p.classList.add("coming"); const here = () => p.classList.remove("coming"); p.addEventListener("load", here, { once: true }); p.addEventListener("error", here, { once: true }); }
addEventListener("pageshow", e => { if (e.persisted) location.reload(); });

registerOffline();

// Every game but The Lineup has its own stylesheet and does not join in the soft page-to-page fade, so skip it when going to them.
addEventListener("pageswap", e => {
  const to = e.activation && e.activation.entry && e.activation.entry.url;
  if (e.viewTransition && to && /^\/(piano-fur-elise|cutting-chai|slightly-bigger|clean-deck)\//.test(new URL(to).pathname)) e.viewTransition.skipTransition();
});
