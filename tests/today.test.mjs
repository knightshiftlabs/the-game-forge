// Today's Forge: which games count as finished today, the shared streak, and what is suggested next.
import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { pathToFileURL } from "node:url";
const root = new URL("../", import.meta.url).href;
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n) { return n(s.startsWith("/assets/") ? ${JSON.stringify(root)} + s.slice(1).split("?")[0] : s, c); }`));

const box = new Map();
globalThis.localStorage = { getItem: k => (box.has(k) ? box.get(k) : null), setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k) };
let gl = true;
globalThis.document = { createElement: () => ({ getContext: () => (gl ? { getExtension: () => null } : null) }) };
globalThis.window ??= globalThis; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const T = await import("../assets/today.js");
const put = (k, v) => box.set(k, JSON.stringify(v)), now = new Date(2027, 0, 20, 9), day = T.dayOf(now);
const piano = n => day - Date.UTC(2027, 0, 1) / 864e5 + 1 - n, chai = n => day - Date.UTC(2026, 11, 24) / 864e5 + 1 - n, bigger = n => day - Date.UTC(2026, 11, 25) / 864e5 + 1 - n; // that game's own number, n days ago
const cup = (extra = {}) => ({ m: [1, 1, 1, 1, 1], o: [1, 2, 3, 4, 5], t: 1, ...extra });

test("a first visit has nothing to show, and the first game is suggested", () => {
  box.clear(); const s = T.look(now); assert.equal(s.count, 0); assert.equal(s.streak, 0); assert.equal(T.next(s).id, "piano"); assert.equal(T.next(s, "piano").id, "lineup"); assert.equal(T.next(s, "lineup").id, "chai"); assert.equal(T.next(s, "deck").id, "piano"); assert.equal(T.N, 5); assert.equal(T.WORD, "five");
});

test("each game's own record is read, with today's result", () => {
  box.clear();
  put("tl_stats", { lastPlayed: "2027-01-20", lastPlayerOrder: ["a", "b", "c", "d", "e"], lastCorrect: ["a", "b", "c", "e", "d"] });
  put("chai_days", { [chai(0)]: cup() }); put("sb_days", { [bigger(0)]: { c: [["dog", 1], ["car", 4]] } }); put("cleandeckdaily.v1", { days: { [day]: { s: 2 } } }); put("mp_days", { [piano(0)]: { s: "x", l: 38, t: 1 } });
  const s = T.look(now); assert.deepEqual(s.games.map(g => g.text), ["38 keys", "3 of 5", "15 ml off", "2 things", "2 stars"]); assert.equal(s.count, 5); assert.equal(T.next(s, "chai"), null);
  assert.equal(T.shareText(s), "The Game Forge, 20 January\n✅ A Piano für Elise: 38 keys\n✅ The Lineup: 3 of 5\n✅ Cutting Chai: 15 ml off\n✅ Slightly Bigger: 2 things\n✅ Clean Deck Daily: 2 stars\nhttps://thegameforge.win");
});

test("the streak needs one game a day, any game, and lasts until the end of the next day", () => {
  box.clear(); put("chai_days", { [chai(1)]: cup(), [chai(3)]: cup() }); put("sb_days", { [bigger(2)]: { c: [] } });
  assert.equal(T.look(now).streak, 3); assert.equal(T.look(new Date(2027, 0, 21, 9)).streak, 0);
  put("chai_days", { [chai(1)]: cup(), [chai(0)]: cup() }); assert.equal(T.look(now).streak, 4, "days already noted stay noted");
});

test("past days played late, half-finished days and lost deals do not count", () => {
  box.clear(); put("chai_days", { [chai(1)]: cup({ t: 0 }), [chai(0)]: cup({ o: [1, 2] }) }); put("sb_days", { [bigger(1)]: { c: [["dog", 1]], p: 1 } }); put("cleandeckdaily.v1", { days: { [day]: { s: 0 } } }); put("mp_days", { [piano(1)]: { s: "x", l: 88, t: 0 }, [piano(0)]: { s: "x", t: 1 } });
  const s = T.look(now); assert.equal(s.count, 0); assert.equal(s.streak, 0);
});

test("damaged records never throw", () => {
  for (const bad of ["null", "[]", "7", "{", '{"days":3}', '{"1":null,"x":{"o":5,"t":1,"c":2,"s":"a"}}']) { box.clear(); for (const k of ["tl_stats", "chai_days", "sb_days", "cleandeckdaily.v1", "mp_days", "tgf_days", "tl_days"]) box.set(k, bad); const s = T.look(now); assert.equal(s.streak, 0, bad); T.shareText(s); T.keepLineup(3); T.forget("bigger"); }
});

test("erasing one game removes its marks and no others", () => {
  box.clear(); put("chai_days", { [chai(0)]: cup() }); put("sb_days", { [bigger(0)]: { c: [["dog", 1]] }, [bigger(1)]: { c: [["dog", 1]] } }); assert.equal(T.look(now).streak, 2);
  box.delete("sb_days"); T.forget("bigger"); const s = T.look(now); assert.equal(s.streak, 1); assert.deepEqual(s.games.filter(g => g.done).map(g => g.id), ["chai"]);
});

test("a browser without 3D graphics is never sent to a game it cannot draw", async () => {
  gl = false; const U = await import("../assets/today.js?no3d"); box.clear(); put("sb_days", { [bigger(0)]: { c: [] } });
  const s = U.look(now); assert.equal(U.can3d(), false); assert.equal(U.next(s, "bigger").id, "lineup");
});
