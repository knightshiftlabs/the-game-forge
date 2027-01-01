// Browser test of the hub and The Lineup. Needs Playwright (npm i -D playwright). Starts its own static server.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert/strict");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".jpg": "image/jpeg", ".txt": "text/plain", ".png": "image/png", ".mp3": "audio/mpeg" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end("no"); }
  res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});

// The pages run on a pretend date, so these tests give the same result whatever day they are run.
const today = "2027-01-20", LAST_FILE_DAY = "2026-12-28";
const dayBefore = n => new Date(Date.parse(today + "T00:00:00Z") - n * 864e5).toISOString().slice(0, 10);
const pretend = date => { const off = Date.parse(date + "T12:00:00") - Date.now(); return `{ const D = Date, off = ${off}; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }; }`; };
let names = []; // today's five, biggest first

let passed = 0, failed = 0;
const only = process.env.ONLY && new RegExp(process.env.ONLY, "i"); // ONLY=piano runs just the tests with that in their name
async function test(name, fn, browser, port, opts = {}) {
  if (only && !only.test(name)) return;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ["clipboard-read", "clipboard-write"], serviceWorkers: "block", ...opts.context });
  await ctx.addInitScript({ content: pretend(opts.date || today) });
  const page = await ctx.newPage();
  const errors = [], requests = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error" && !opts.allowConsole) errors.push("console: " + m.text()); });
  page.on("request", r => requests.push(r.url()));
  try { await fn(page, `http://localhost:${port}`, { errors, requests }); passed++; console.log("ok   " + name); }
  catch (e) { failed++; console.log("FAIL " + name + "\n     " + e.message); process.exitCode = 1; }
  await ctx.close();
}
// where everyone stands, top to bottom
const standing = async page => (await page.$$eval(".row:not(.waiting)", els => els.map(e => ({ n: e.querySelector(".name").textContent, y: e.getBoundingClientRect().top })))).sort((a, b) => a.y - b.y).map(x => x.n);
const arrive = page => page.waitForSelector(".row.waiting");
const put = async (page, spot) => { await arrive(page); await page.waitForTimeout(120); await page.locator(".slot").nth(spot).click({ force: true }); };
const fill = async (page, spots = [0, 1, 2, 3, 4]) => { for (const s of spots) await put(page, s); await page.waitForSelector("#ask:not([hidden])"); };
const finish = async (page, spots) => { await fill(page, spots); await page.waitForTimeout(300); await page.click("#lock"); await page.waitForSelector("#verdict:not([hidden])", { timeout: 9000 }); };

(async () => {
  // the game imports with site paths and ?v= numbers; point those at the files
  require("node:module").register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n) { const p = s.split("?")[0]; return n(p.startsWith("/assets/") ? ${JSON.stringify(require("node:url").pathToFileURL(ROOT + "/").href)} + p.slice(1) : p, c); }`));
  names = (await import(require("node:url").pathToFileURL(ROOT + "/lineup/daily.js").href)).puzzleFor(today).items.map(i => i.name);
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch();

  await test("hub shows The Lineup and leaves the site only for allowed hosts", async (page, base, { errors, requests }) => {
    await page.goto(base + "/");
    await page.waitForSelector("#g-lineup");
    assert.match(await page.textContent("#lineup-state"), /Today's challenge is ready/);
    for (const u of requests) assert.ok(u.startsWith(base) || u.includes("cloudflareinsights"), "unexpected request: " + u);
    assert.deepEqual(errors, []);
  }, browser, port);

  await test("slightly bigger: erasing takes a full hold; letting go early, or a short press, changes nothing", async (page, base, { errors }) => {
    await page.addInitScript(() => localStorage.setItem("sb_days", '{"1":{"c":[1]}}'));
    await page.goto(base + "/slightly-bigger/"); await page.click("#b-set"); await page.waitForSelector("#panel.on"); await page.waitForTimeout(700);
    const b = page.locator(".line.hold"), kept = () => page.evaluate(() => localStorage.getItem("sb_days") !== null); await b.scrollIntoViewIfNeeded();
    const r = await b.boundingBox(); await page.mouse.move(r.x + 40, r.y + 20);
    await page.mouse.down(); await page.waitForTimeout(400); await page.mouse.up(); await page.waitForTimeout(500);
    assert.equal(await kept(), true); assert.equal(await b.textContent(), "Keep holding to erase everything"); assert.equal(await b.evaluate(e => e.style.getPropertyValue("--held")), "0.000");
    await page.mouse.down(); await page.waitForTimeout(1500); await page.mouse.up(); assert.equal(await kept(), false); assert.match(await page.textContent("#toast"), /erased/);
    assert.deepEqual(errors, []);
  }, browser, port);

  await test("slightly bigger: a screen reader's two presses erase too, and the highlight lies under the choice", async (page, base) => {
    await page.addInitScript(() => localStorage.setItem("sb_days", '{"1":{"c":[1]}}'));
    await page.goto(base + "/slightly-bigger/"); await page.click("#b-set"); await page.waitForSelector("#panel.on"); await page.waitForTimeout(700);
    const off = () => page.evaluate(() => { const g = document.querySelector(".seg"), a = g.querySelector(".seg-pill").getBoundingClientRect(), b = g.querySelector("[aria-checked=true]").getBoundingClientRect(); return Math.abs(a.x - b.x) + Math.abs(a.width - b.width); });
    assert.ok(await off() < 1.5); await page.getByRole("radio", { name: "Feet" }).click(); await page.waitForTimeout(600); assert.ok(await off() < 1.5);
    await page.evaluate(() => document.querySelector(".line.hold").click()); assert.match(await page.textContent(".line.hold"), /Press again/); assert.ok(await page.evaluate(() => localStorage.getItem("sb_days")));
    await page.evaluate(() => document.querySelector(".line.hold").click()); assert.equal(await page.evaluate(() => localStorage.getItem("sb_days")), null);
  }, browser, port);

  await test("with a mouse, the main button leans towards the pointer and goes home", async (page, base) => {
    await page.goto(base + "/cutting-chai/"); const b = page.locator("#daily"), r = await b.boundingBox(), at = () => b.evaluate(e => e.style.translate);
    await page.mouse.move(r.x + r.width + 12, r.y + r.height / 2); assert.match(await at(), /^[1-9]/); await page.mouse.move(3, 3); assert.equal(await at(), "");
  }, browser, port, { context: { viewport: { width: 1200, height: 800 } } });

  await test("lineup: friends arrive one by one, by tap, drag and number key, then the reveal", async (page, base, { errors, requests }) => {
    await page.goto(base + "/lineup/"); await arrive(page);
    assert.equal((await page.$$(".row")).length, 1); // nobody else is shown early
    await put(page, 2); assert.equal(await page.locator(".slot").nth(2).isDisabled(), true);
    await arrive(page); await page.waitForTimeout(900);
    const card = await page.locator(".row.waiting").boundingBox(), slot = await page.locator(".slot").nth(0).boundingBox(), name = await page.textContent(".row.waiting .name");
    await page.mouse.move(card.x + 150, card.y + 30); await page.mouse.down(); await page.mouse.move(slot.x + 150, slot.y + 30, { steps: 10 }); await page.mouse.up();
    await page.waitForTimeout(700); assert.equal((await standing(page))[0], name);
    await arrive(page); await page.keyboard.press("5"); await put(page, 1); await put(page, 3);
    await page.waitForSelector("#ask:not([hidden])"); await page.waitForTimeout(700);
    const before = await standing(page); assert.equal(before.length, 5);
    await page.click("#lock"); await page.waitForSelector("#verdict:not([hidden])", { timeout: 9000 }); await page.waitForTimeout(700);
    assert.deepEqual(await standing(page), names); // everyone ends up in the true order
    assert.equal((await page.$$(".row.exact, .row.close, .row.off")).length, 5);
    assert.match(await page.textContent("#score-text"), /in the right place/);
    const s = await page.evaluate(() => JSON.parse(localStorage.getItem("tl_stats")));
    assert.equal(s.played, 1); assert.equal(s.streak, 1); assert.equal(s.v, 2); assert.equal(s.lastPlayed, today); assert.deepEqual(s.lastPlayerOrder, before);
    for (const u of requests) assert.ok(u.startsWith(base) || u.includes("cloudflareinsights"), "unexpected request: " + u);
    assert.deepEqual(errors, []);
  }, browser, port);

  await test("the page never gets wider than the screen while friends walk in, and the bar still sticks", async (page, base) => {
    await page.addInitScript(() => { window.widest = 0; const f = () => { const d = document.documentElement; if (d) window.widest = Math.max(window.widest, d.scrollWidth - d.clientWidth, innerWidth - 360); requestAnimationFrame(f); }; f(); });
    await page.goto(base + "/lineup/"); for (const s of [0, 1, 2]) await put(page, s);
    await page.waitForTimeout(700); assert.equal(await page.evaluate(() => window.widest), 0);
    const top = () => page.evaluate(() => document.querySelector("header").getBoundingClientRect().top), a = await top();
    await page.evaluate(() => scrollTo(0, 200)); await page.waitForTimeout(200);
    assert.ok(await page.evaluate(() => scrollY) > 50); assert.ok(await top() >= 0 && await top() <= a);
  }, browser, port, { context: { viewport: { width: 360, height: 560 }, isMobile: true, hasTouch: true } });

  await test("one swap, and only one", async (page, base) => {
    await page.goto(base + "/lineup/"); await fill(page); await page.waitForTimeout(500);
    const a = await standing(page), tap = async n => { await page.locator(".row", { hasText: n }).click({ force: true }); await page.waitForTimeout(80); };
    await tap(a[0]); await tap(a[3]); await page.waitForTimeout(700);
    const b = await standing(page); assert.deepEqual(b, [a[3], a[1], a[2], a[0], a[4]]);
    await tap(b[0]); await tap(b[1]); await page.waitForTimeout(500); assert.deepEqual(await standing(page), b);
  }, browser, port);

  await test("a reload carries on: same people, same spots, no second look and no second swap", async (page, base) => {
    await page.goto(base + "/lineup/"); await put(page, 4); await put(page, 1); await arrive(page); await page.waitForTimeout(600);
    const a = await standing(page), next = await page.textContent(".row.waiting .name");
    await page.reload(); await arrive(page); await page.waitForTimeout(400);
    assert.deepEqual(await standing(page), a); assert.equal(await page.textContent(".row.waiting .name"), next);
    await put(page, 0); await put(page, 2); await put(page, 3); await page.waitForSelector("#ask:not([hidden])"); await page.waitForTimeout(500);
    const rows = page.locator(".row"); await rows.nth(0).click({ force: true }); await rows.nth(1).click({ force: true }); await page.waitForTimeout(500);
    assert.match(await page.textContent("#ask-title"), /That was your swap/);
    await page.reload(); await page.waitForSelector("#ask:not([hidden])"); assert.match(await page.textContent("#ask-title"), /That was your swap/);
  }, browser, port);

  await test("keyboard and screen reader: told who is waiting, spots by Tab, swap by Enter", async (page, base) => {
    await page.goto(base + "/lineup/"); await arrive(page); await page.waitForTimeout(120);
    assert.match(await page.textContent("#announcer"), /Choose a spot/);
    await page.locator(".slot").nth(3).focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(80);
    assert.match(await page.textContent("#announcer"), /is in spot 4/);
    for (const s of [0, 1, 2, 4]) await put(page, s);
    await page.waitForSelector("#ask:not([hidden])"); await page.waitForTimeout(400);
    const rows = page.locator(".row"); await rows.nth(0).focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(80);
    assert.match(await page.textContent("#announcer"), /picked/);
    await rows.nth(2).focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(80);
    assert.match(await page.textContent("#announcer"), /Swapped/);
  }, browser, port);

  await test("share text has the grid and the count and never the answers", async (page, base) => {
    await page.goto(base + "/lineup/"); await finish(page);
    await page.evaluate(() => { Object.defineProperty(navigator, "share", { value: undefined, configurable: true }); });
    await page.click("#share");
    const text = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(text, /^The Lineup #\d+\n[\u{1F7E9}\u{1F7E8}\u{1F7E5}]{5} \d\/5\n/u);
    assert.match(text, /thegameforge\.win\/lineup\/$/);
    for (const n of names) assert.ok(!text.includes(n));
  }, browser, port);

  await test("reload after playing shows the same result and does not count a second game", async (page, base) => {
    await page.goto(base + "/lineup/"); await finish(page);
    const first = await page.textContent("#score-text");
    await page.reload(); await page.waitForSelector(".row.exact, .row.close, .row.off");
    assert.equal(await page.textContent("#score-text"), first);
    assert.equal(await page.isVisible("#lock"), false);
    assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem("tl_stats")))).played, 1);
  }, browser, port);

  await test("if today's puzzle was replaced after playing, the player cannot play again", async (page, base) => {
    await page.goto(base + "/lineup/"); await page.waitForSelector(".row");
    await page.evaluate(d => localStorage.setItem("tl_stats", JSON.stringify({ played: 2, best: 3, streak: 2, lastPlayed: d, lastRight: 3, v: 2, lastCorrect: ["Old1", "Old2", "Old3", "Old4", "Old5"], lastPlayerOrder: ["Old2", "Old1", "Old3", "Old4", "Old5"], lastDayNum: 1 })), today);
    await page.reload(); await page.waitForSelector("#result:not([hidden])");
    assert.equal(await page.isVisible("#lock"), false);
    assert.match(await page.textContent("#score-text"), /Three in the right place/);
    assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem("tl_stats")))).played, 2);
  }, browser, port);

  await test("upgrade from the old version keeps the streak and games played, drops old points and sign-in leftovers", async (page, base) => {
    await page.goto(base + "/lineup/"); await page.waitForSelector(".row");
    await page.evaluate(d => { localStorage.setItem("tl_stats", JSON.stringify({ played: 9, best: 88, streak: 4, lastPlayed: d, lastScore: 60 })); localStorage.setItem("tl_guest", "1"); localStorage.setItem("tl_clerk_user", "{}"); }, dayBefore(1));
    await page.reload(); await page.waitForSelector(".row");
    const s = await page.evaluate(() => JSON.parse(localStorage.getItem("tl_stats")));
    assert.equal(s.played, 9); assert.equal(s.streak, 4); assert.equal(s.v, 2); assert.equal(s.best, 0); assert.equal(s.lastScore, undefined);
    assert.equal(await page.evaluate(() => localStorage.getItem("tl_guest")), null);
    assert.equal(await page.evaluate(() => localStorage.getItem("tl_clerk_user")), null);
    await finish(page); assert.equal(await page.textContent("#st-streak"), "5"); assert.equal(await page.textContent("#st-played"), "10");
  }, browser, port);

  await test("a day from before the change still loads its file, and gets a made-up-from-tables puzzle if the file is missing", async (page, base) => {
    await page.goto(base + "/lineup/"); await page.waitForSelector(".row"); assert.equal(await page.textContent("#category"), "Space & Planets");
    await page.route("**/lineup/puzzles/*.json", r => r.fulfill({ status: 404, body: "no" }));
    await page.reload(); await page.waitForSelector(".row"); assert.match(await page.textContent("#category"), /backup/); await fill(page);
  }, browser, port, { date: LAST_FILE_DAY, allowConsole: true });

  await test("from then on the puzzle needs no file, and the result names the closest call and its source", async (page, base, { requests }) => {
    await page.goto(base + "/lineup/"); await arrive(page); assert.equal(await page.isVisible("#about"), false);
    await finish(page); assert.match(await page.textContent("#close-text"), /^Closest call: .+ \(.+\) and .+ \(.+\)\.$/);
    assert.match(await page.getAttribute("#source", "href"), /^https:\/\/en\.wikipedia\.org\//);
    assert.ok(!requests.some(u => u.includes("/puzzles/")), "no puzzle file should be asked for");
  }, browser, port);

  await test("past lineups list only earlier days; playing one does not touch stats", async (page, base) => {
    await page.goto(base + "/lineup/"); await finish(page);
    const before = await page.evaluate(() => localStorage.getItem("tl_stats"));
    await page.click("#practice-btn"); await page.waitForSelector("#archive button");
    assert.equal((await page.$$("#archive button")).length, 22 + 35); // 22 made from tables, 35 files
    assert.match(await page.textContent("#archive button"), /#230/);
    await page.locator("#archive button").last().click(); await page.waitForSelector("#play:not([hidden]) .row.waiting"); await page.goto(base + "/lineup/"); await page.waitForSelector("#result:not([hidden])"); await page.click("#practice-btn"); await page.waitForSelector("#archive button");
    await page.locator("#archive button").first().click(); await page.waitForSelector("#play:not([hidden]) .row.waiting"); await page.waitForTimeout(600); await finish(page, [4, 3, 2, 1, 0]);
    assert.equal(await page.isHidden("#share"), true);
    assert.equal(await page.evaluate(() => localStorage.getItem("tl_stats")), before);
  }, browser, port);

  await test("reduced motion reveals at once", async (page, base) => {
    await page.goto(base + "/lineup/"); await page.waitForSelector(".row");
    await fill(page); await page.click("#lock"); await page.waitForSelector("#result:not([hidden])", { timeout: 1500 });
    assert.equal((await page.$$(".row.exact, .row.close, .row.off")).length, 5);
  }, browser, port, { context: { reducedMotion: "reduce" } });

  await test("offline: after one visit the game still opens without a network", async (page, base) => {
    await page.goto(base + "/lineup/"); await page.waitForSelector(".row");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForTimeout(1500); // let the shell finish saving
    await page.context().setOffline(true);
    await page.reload(); await page.waitForSelector(".row", { timeout: 8000 });
    await fill(page);
    await page.context().setOffline(false);
  }, browser, port, { allowConsole: true, context: { serviceWorkers: "allow" } });

  await test("privacy, terms and status pages load without errors and with the footer", async (page, base) => {
    for (const p of ["/privacy.html", "/terms.html", "/status.html"]) {
      await page.goto(base + p); await page.waitForSelector("h1");
      assert.ok(await page.isVisible(".foot a[href='mailto:hello@thegameforge.win']"), p);
    }
    await page.waitForSelector("#checks li");
  }, browser, port, { allowConsole: true });

  await test("hub links to Cutting Chai and shows today's result", async (page, base, { errors }) => {
    await page.goto(base + "/");
    assert.match(await page.textContent("#chai-state"), /Today's chai is ready/);
    await page.evaluate(async () => { const m = await import("/cutting-chai/daily.js"); localStorage.setItem("chai_days", JSON.stringify({ [m.today()]: { m: [1, 1, 1, 1, 1], o: [1, 2, 3, 4, 5], v: [1, 1, 1, 1, 1], t: 1 } })); });
    await page.reload(); await page.waitForSelector("#chai-state.done");
    assert.match(await page.textContent("#chai-state"), /15 ml off/);
    await page.click("#g-chai"); await page.waitForFunction(() => (document.getElementById("daily") || {}).textContent === "See today’s result", null, { timeout: 5000 });
    assert.deepEqual(errors, []);
  }, browser, port);

  await test("Cutting Chai: all five rounds, result, copy, panels, nothing blocked by the security policy", async (page, base, { errors, requests }) => {
    await page.goto(base + "/cutting-chai/"); await page.waitForTimeout(500);
    await page.click("#helpb"); await page.waitForSelector("#help.on"); assert.ok(await page.isVisible("#help a[href='/privacy.html']")); await page.keyboard.press("Escape");
    await page.waitForTimeout(500); await page.click("#daily");
    for (let i = 0; i < 5; i++) {
      await page.waitForFunction(n => document.getElementById("tol").textContent.includes(`round ${n} `) && document.getElementById("home").classList.contains("on"), i + 1, { timeout: 9000 });
      await page.waitForTimeout(800); await page.mouse.move(195, 400); await page.mouse.down(); await page.waitForTimeout(1500); await page.mouse.up();
    }
    await page.waitForSelector("#over.on", { timeout: 9000 }); await page.waitForTimeout(700);
    assert.match(await page.textContent("#why"), /ml off$/); assert.equal((await page.$$("#minis svg")).length, 5);
    await page.click("#again"); await page.waitForSelector("#toast.on");
    const text = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(text, /^Cutting Chai #\d+\n/);
    await page.click("#ohome"); await page.waitForTimeout(500);
    for (const b of ["#bpast", "#bshelf"]) { await page.click(b); await page.waitForSelector(".panel.on"); await page.keyboard.press("Escape"); await page.waitForTimeout(450); }
    for (const u of requests) assert.ok(u.startsWith(base) || u.includes("cloudflareinsights"), "unexpected request: " + u);
    assert.deepEqual(errors, []);
  }, browser, port);

  await test("Cutting Chai opens offline after one visit", async (page, base) => {
    await page.goto(base + "/cutting-chai/"); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(1500);
    await page.context().setOffline(true); await page.reload();
    await page.waitForFunction(() => /Chai #/.test(document.getElementById("tbest").textContent), null, { timeout: 8000 });
    await page.context().setOffline(false);
  }, browser, port, { allowConsole: true, context: { serviceWorkers: "allow" } });

  // ── Slightly Bigger ── (?test gives these tests a handle on the clock)
  const say = async (page, word) => { await page.fill("#w", word); await page.keyboard.press("Enter"); await page.waitForTimeout(60); return page.textContent("#say"); };
  const still = { reducedMotion: "reduce" };
  const over = page => page.waitForSelector("#over.on", { timeout: 20000 });

  await test("Slightly Bigger: a whole daily run, saved half way, shared, and back on the hub", async (page, base, { errors, requests }) => {
    await page.goto(base + "/slightly-bigger/?test"); assert.equal(await page.textContent("#b-daily"), "Play today’s game");
    await page.waitForFunction(() => { const c = __sb.world.things && __sb.world.things[0].card; return !c || c.material.uniforms.o.value === 1; }, null, { timeout: 9000 }); // nothing at rest is see-through
    await page.click("#b-daily");
    assert.equal(await page.evaluate(() => document.activeElement.id), "w", "the keyboard must open");
    await page.waitForFunction(() => ["r-lo", "r-hi"].every(i => document.getElementById(i).naturalWidth > 0), null, { timeout: 5000 });
    assert.match(await say(page, "blorbo"), /don’t know “blorbo”/); await say(page, "<img src=x>"); assert.equal(await page.$$eval("#say *", e => e.length), 0);
    await say(page, "dog"); assert.match(await say(page, "dogs"), /already used/); assert.match(await say(page, "ant"), /smaller/); assert.match(await say(page, "london"), /Press again|is bigger than/);
    await say(page, "person"); await say(page, "Car"); assert.equal(await page.textContent("#count"), "3");
    await page.goto(base + "/"); await page.waitForFunction(() => /paused at 3 things/.test(document.getElementById("bigger-state").textContent));
    await page.goto(base + "/slightly-bigger/?test"); await page.waitForFunction(() => document.getElementById("b-daily").textContent === "Carry on"); await page.click("#b-daily"); assert.equal(await page.textContent("#count"), "3");
    await say(page, "house"); await page.evaluate(() => { __sb.run.left = .1; }); await over(page);
    assert.equal(await page.textContent("#o-n"), "4"); assert.equal(await page.$$eval("#o-chain li", e => e.length), 6);
    await page.click("#o-share"); await page.waitForSelector("#toast.on"); assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^Slightly Bigger #\d+\n4 things between /);
    await page.click("#o-home"); await page.waitForTimeout(200); assert.equal(await page.textContent("#b-daily"), "See today’s result");
    await page.goto(base + "/"); await page.waitForSelector("#bigger-state.done"); assert.match(await page.textContent("#bigger-state"), /4 things/);
    for (const u of requests) assert.ok(u.startsWith(base) || u.startsWith("data:") || u.startsWith("blob:") || u.includes("cloudflareinsights"), "unexpected request: " + u);
    assert.deepEqual(errors, []);
  }, browser, port, { context: still });

  await test("Slightly Bigger: panels, practice without a clock, and the back button", async (page, base, { errors }) => {
    await page.goto(base + "/slightly-bigger/?test");
    for (const b of ["#b-stats", "#b-coll", "#b-past", "#b-set"]) { await page.click(b); await page.waitForSelector("#panel.on"); await page.keyboard.press("Escape"); await page.waitForSelector("#panel:not(.on)", { state: "attached" }); }
    await page.click("#b-prac"); await page.click("text=No clock"); await page.locator("#p-b .stick button").click(); assert.equal(await page.textContent("#clock"), "Finish");
    await say(page, "mug"); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => __sb.run.left), 60);
    await page.goBack(); await page.waitForTimeout(200); assert.equal(await page.evaluate(() => __sb.mode), "home");
    assert.deepEqual(errors, []);
  }, browser, port, { context: still });

  await test("Slightly Bigger: survives broken saves and blocked storage", async (page, base, { errors }) => {
    await page.addInitScript(() => { try { localStorage.setItem("sb_days", '{"1":5,"2":{"c":"x"}}'); localStorage.setItem("sb_found", "{}"); localStorage.setItem("sb_run", '{"lo":"coin","chain":7}'); localStorage.setItem("sb_set", "[]"); } catch {} Object.defineProperty(window, "sessionStorage", { get() { throw new Error("no"); } }); });
    await page.goto(base + "/slightly-bigger/?test"); await page.click("#b-stats"); await page.keyboard.press("Escape"); await page.click("#b-daily"); await say(page, "dog"); assert.equal(await page.textContent("#count"), "1");
    const p2 = await page.context().newPage(); p2.on("pageerror", e => errors.push(e.message)); await p2.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new Error("no"); } }));
    await p2.goto(base + "/slightly-bigger/?test"); await p2.click("#b-daily"); await say(p2, "dog"); assert.equal(await p2.textContent("#count"), "1");
    assert.deepEqual(errors, []);
  }, browser, port, { context: still });

  await test("Slightly Bigger opens offline after one visit", async (page, base) => {
    await page.goto(base + "/slightly-bigger/?test"); await page.evaluate(() => navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready)); await page.waitForTimeout(2500);
    await page.context().setOffline(true); await page.reload(); await page.click("#b-daily"); await say(page, "dog"); assert.equal(await page.textContent("#count"), "1");
    await page.context().setOffline(false);
  }, browser, port, { allowConsole: true, context: { serviceWorkers: "allow", ...still } });

  // ── Clean Deck Daily ──
  await test("Clean Deck Daily: deals, is played from the keyboard, saves, shows on the hub, and nothing is blocked by the security policy", async (page, base, { errors, requests }) => {
    await page.goto(base + "/"); assert.match(await page.textContent("#deck-state"), /deal is ready/); await page.click("#g-deck"); await page.waitForSelector("html.on #deal");
    assert.ok(await page.isHidden("#other")); await page.click("#deal"); await page.waitForTimeout(1200); await page.keyboard.press("Tab"); await page.waitForSelector("#aid button");
    await page.evaluate(() => (document.querySelector('#aid [data-k=deck]') || document.querySelector("#aid button")).click()); for (let i = 0; i < 20 && !/[1-9]\d* move/.test(await page.textContent("#ginfo")); i++) { await page.evaluate(i => { const b = document.querySelectorAll("#aid button")[i]; b && b.click(); const s = document.querySelector("#sheet[open] .btn"); s && s.click(); }, i); await page.waitForTimeout(80); }
    assert.match(await page.textContent("#ginfo"), /[1-9]\d* move/); await page.click("#blook"); await page.click("#sb .themes button:nth-child(2)"); await page.waitForTimeout(700);
    await page.click("#bback"); assert.equal(await page.textContent("#deal"), "Carry on"); await page.click(".forge"); await page.waitForFunction(() => /waiting where you left it/.test(document.getElementById("deck-state")?.textContent));
    await page.evaluate(() => { const d = new Date(), n = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); localStorage["cleandeckdaily.v1"] = JSON.stringify({ days: { [n]: { s: 3, t: 90, m: 100, log: [] } } }); }); await page.reload(); assert.match(await page.textContent("#deck-state"), /Won today with 3 stars/);
    assert.ok(requests.every(u => u.startsWith(base) || u.startsWith("data:") || u.startsWith("blob:"))); assert.deepEqual(errors, []);
  }, browser, port, { context: still });

  await test("Clean Deck Daily: the tour, and every file it needs opens offline after one visit", async (page, base) => {
    await page.goto(base + "/clean-deck/"); await page.waitForSelector("html.on #deal"); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(2500); await page.context().setOffline(true); await page.reload(); await page.waitForSelector("html.on #deal");
    await page.click("#tour"); assert.equal(await page.textContent("#sname"), "Klondike"); await page.keyboard.press("ArrowRight"); assert.equal(await page.textContent("#sname"), "Pyramid"); await page.context().setOffline(false);
  }, browser, port, { allowConsole: true, context: { serviceWorkers: "allow", ...still } });

  // ── A Piano für Elise ──
  // The show runs at its own pace, so these tests move it along by hand: `until` steps it to a screen, holding the rope the way a hurried person might.
  const until = (page, at, hold = "d.y > 2.9 || !d.v") => page.evaluate(([at, hold]) => { const f = new Function("d", "return " + hold); let n = 0; while (__mp.at !== at && n++ < 9000) { if (__mp.at === "ready" || __mp.at === "drop") __mp.press(!!f(__mp.run.drop)); __mp.step(1 / 60); } return __mp.at; }, [at, hold]);
  const pianoReady = async (page, base, hash = "") => { await page.goto(base + "/piano-fur-elise/?test" + hash); await page.waitForFunction(() => window.__mp && __mp.at !== "load", null, { timeout: 60000 }); };

  await test("A Piano für Elise: delivered from the keyboard, one go a day, saved, and shown on the hub, with nothing blocked by the security policy", async (page, base, { errors, requests }) => {
    await page.goto(base + "/"); assert.match(await page.textContent("#piano-state"), /piano is ready/); await pianoReady(page, base); assert.equal(await page.textContent("#b-daily"), "Deliver today’s piano"); assert.match(await page.textContent("#status"), /^Wednesday: a fair one/);
    await page.click("#b-daily"); await page.waitForFunction(() => __mp.at === "ready"); await page.keyboard.down("Space"); await page.waitForFunction(() => __mp.at === "drop" && __mp.run.drop.y < 45, null, { timeout: 30000 }); await page.keyboard.up("Space"); await page.waitForFunction(() => __mp.run.drop.v === 0, null, { timeout: 30000 });
    assert.equal(await until(page, "over"), "over"); const left = await page.evaluate(() => __mp.run.piano.left); assert.ok(left > 0 && left < 88); assert.match(await page.textContent("#for"), new RegExp(`^for ${left} keys$`)); assert.equal((await page.$$("#row .gone")).length, 88 - left); assert.match(await page.textContent("#parts"), /Part 1 of 14/); assert.match(await page.textContent("#o-forge .tf-text"), /^Want to play The Lineup next\?$/);
    await page.click("#o-main"); await page.waitForSelector("#panel.on .photo canvas", { timeout: 60000 }); assert.match(await page.getAttribute(".photo canvas", "aria-label"), new RegExp(`for ${left} keys`)); const [saved] = await Promise.all([page.waitForEvent("download"), page.click(".give .soft")]); assert.equal(saved.suggestedFilename(), "a-piano-fur-elise.jpg"); assert.ok(require("node:fs").statSync(await saved.path()).size > 40000, "the picture is a real picture"); await page.waitForSelector("#panel.on", { state: "hidden" });
    await page.click("#o-main"); await page.waitForSelector("#panel.on"); await page.click("#panel .big"); await page.waitForFunction(() => /Copied/.test(document.getElementById("toast").textContent)); await page.waitForSelector("#panel.on", { state: "hidden" }); const text = await page.evaluate(() => navigator.clipboard.readText()); assert.match(text, new RegExp(`^A Piano für Elise #20\nFür Elise, for ${left} keys\n\\S+\nHave a listen: https://thegameforge.win/piano-fur-elise/#[\\w-]{24,64}$`));
    await page.click("#o-home"); await page.waitForFunction(() => __mp.at === "home"); assert.equal(await page.textContent("#b-daily"), "Hear today’s piano"); await page.reload(); await page.waitForFunction(() => window.__mp && __mp.at === "home", null, { timeout: 60000 }); assert.equal(await page.textContent("#b-daily"), "Hear today’s piano");
    await page.goto(base + "/"); assert.match(await page.textContent("#piano-state"), new RegExp(`^Delivered today with ${left} of 88 keys`)); assert.ok(requests.every(u => u.startsWith(base) || u.startsWith("data:") || u.startsWith("blob:") || u.includes("cloudflareinsights"))); assert.deepEqual(errors, []);
  }, browser, port, { context: still });

  await test("A Piano für Elise: a friend hears the piano in the link, then gets the same building; a damaged link says so", async (page, base, { errors }) => {
    await pianoReady(page, base); const link = await page.evaluate(() => __mp.pack({ day: 20, part: 2, keys: Array.from({ length: 88 }, (_, i) => i % 3 > 0), cents: new Array(88).fill(0), x: 1, time: 17, hits: 4, snapped: false, shirt: 0 }));
    const p = await page.context().newPage(); p.on("pageerror", e => errors.push(e.message)); await pianoReady(p, base, "#" + link); assert.equal(await p.evaluate(() => __mp.at), "sent"); assert.equal(await p.evaluate(() => location.hash), ""); assert.match(await p.textContent("#s-h"), /Someone sent you a piano/); await p.click("#b-hear"); assert.equal(await until(p, "over"), "over"); assert.equal(await p.textContent("#for"), "for 58 keys"); assert.equal(await p.textContent("#verdict"), "Your turn.");
    await p.click("#o-main"); await p.waitForFunction(() => __mp.at === "ready"); assert.equal(await p.textContent("#big"), "Beat 58 keys"); assert.equal(await p.evaluate(() => __mp.run.day), 20); assert.equal(await until(p, "over"), "over"); assert.match(await p.textContent("#verdict"), /^(You win|They win|A draw), /); assert.equal(await p.textContent("#o-main"), "Send it back"); assert.ok(await p.evaluate(() => __mp.days[20].t === 1), "today’s building counts as today’s piano");
    const q = await page.context().newPage(); await q.goto(`${base}/piano-fur-elise/?test#${link.slice(0, 20)}${link[20] === "x" ? "y" : "x"}${link.slice(21)}`); await q.waitForSelector("#toast.on", { timeout: 60000 }); assert.match(await q.textContent("#toast"), /damaged/); await q.waitForFunction(() => __mp.at === "home"); assert.deepEqual(errors, []);
  }, browser, port, { context: still });

  await test("A Piano für Elise: a run left halfway carries on with the same piano, and erasing needs a full hold", async (page, base, { errors }) => {
    await pianoReady(page, base); await page.click("#b-daily"); await page.waitForFunction(() => __mp.at === "ready"); await page.evaluate(() => { __mp.press(true); for (let i = 0; i < 200; i++) __mp.step(1 / 60); __mp.press(false); for (let i = 0; i < 60; i++) __mp.step(1 / 60); }); const was = await page.evaluate(() => [__mp.run.drop.left, Math.round(__mp.run.drop.y)]);
    await page.click("#b-quit"); await page.waitForFunction(() => __mp.at === "home"); assert.equal(await page.textContent("#b-daily"), "Carry on"); await page.reload(); await page.waitForFunction(() => window.__mp && __mp.at === "home", null, { timeout: 60000 }); assert.equal(await page.textContent("#ask"), "Your piano is still hanging there."); await page.click("#b-daily"); await page.waitForFunction(() => __mp.at === "ready"); const now = await page.evaluate(() => [__mp.run.drop.left, Math.round(__mp.run.drop.y)]); assert.equal(now[0], was[0]); assert.ok(Math.abs(now[1] - was[1]) <= 1); assert.equal(await until(page, "over"), "over");
    await page.click("#o-home"); await page.waitForFunction(() => __mp.at === "home"); await page.click("#b-set"); await page.waitForSelector("#panel.on"); await page.waitForTimeout(700); const b = page.locator(".line.hold"); await b.scrollIntoViewIfNeeded(); const r = await b.boundingBox(), kept = () => page.evaluate(() => localStorage.getItem("mp_days") !== null); await page.mouse.move(r.x + 40, r.y + 20); await page.mouse.down(); await page.waitForTimeout(350); await page.mouse.up(); await page.waitForTimeout(400); assert.ok(await kept()); await page.mouse.down(); await page.waitForFunction(() => localStorage.getItem("mp_days") === null, null, { timeout: 9000 }); await page.mouse.up(); assert.deepEqual(errors, []);
  }, browser, port, { context: still });

  await test("A Piano für Elise: endless, past days, recital, statistics, damaged saves, and the keys along the bottom play", async (page, base, { errors }) => {
    await page.addInitScript(() => { try { if (!localStorage.getItem("mp_days")) { localStorage.setItem("mp_days", '{"3":5,"4":{"s":"x","l":9,"t":1},"5":null,"6":{"s":"AAAAAAAAAAAAAAAAAAAAAAAAAAe","l":"9"}}'); localStorage.setItem("mp_run", '{"day":20,"log":"x"}'); localStorage.setItem("mp_best", "[]"); localStorage.setItem("mp_set", "7"); localStorage.setItem("mp_lost", '"a"'); } } catch { /* fine */ } });
    await pianoReady(page, base); for (const b of ["#b-past", "#b-recital", "#b-stats", "#b-set", "#b-endless"]) { await page.click(b); await page.waitForSelector("#panel.on"); await page.keyboard.press("Escape"); await page.waitForSelector("#panel.on", { state: "hidden" }); }
    await page.click("#b-endless"); await page.waitForSelector("#panel.on"); await page.locator(".seg button").nth(6).click(); assert.match(await page.textContent("#p-b .seg + p"), /^Sunday is a nasty one/); await page.locator("#p-b .big").click(); await page.waitForFunction(() => __mp.at === "ready" && __mp.run.kind === "endless"); assert.equal(await page.evaluate(() => __mp.run.level), 7); for (let i = 0; i < 14; i++) { const at = await page.evaluate(() => { let n = 0; while (__mp.at !== "card" && n++ < 9000 && !(n > 30 && __mp.at === "ready")) { if (__mp.at === "ready" || __mp.at === "drop") __mp.press(true); __mp.step(1 / 60); if (document.getElementById("veil").classList.contains("on") && __mp.at === "down") break; } return __mp.at; }); if (at === "card") break; await page.waitForTimeout(450); }
    assert.equal(await until(page, "over"), "over"); assert.equal(await page.textContent("#for"), "for no keys"); assert.match(await page.textContent("#verdict"), /building/); await page.click("#o-home"); await page.waitForFunction(() => __mp.at === "home"); const s = await page.locator("#strip").boundingBox(); await page.mouse.move(s.x + 100, s.y + 40); assert.ok((await page.$$eval("#row i", a => a.filter(e => e.style.translate).length)) > 3, "keys rise to meet a mouse"); await page.mouse.down(); await page.waitForSelector("#row .hit"); await page.mouse.up(); assert.deepEqual(errors, []);
  }, browser, port, { context: { viewport: { width: 1100, height: 800 } } });

  await test("A Piano für Elise: nothing has to be prepared in the middle of a run, a tap hurries the climb, and two fingers play two keys", async (page, base, { errors }) => {
    await page.addInitScript(() => { window.__still = true; }); await page.goto(base + "/piano-fur-elise/?test"); await page.waitForFunction(() => window.__mp && document.body.classList.contains("open"), null, { timeout: 60000 });
    const climb = await page.evaluate(() => { let n = 0; for (; n < 60; n++) __mp.step(1 / 60); dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1 })); dispatchEvent(new PointerEvent("pointerup", { pointerId: 1 })); while (__mp.at !== "home" && n < 600) { __mp.step(1 / 60); n++; } return n / 60; }); assert.ok(climb < 1.9, `the climb took ${climb} s after a tap`);
    const keys = await page.evaluate(() => { const strip = document.getElementById("strip"), y = innerHeight - 6, hit = []; strip.setPointerCapture = () => {}; for (const [id, x] of [[7, 100], [8, 250]]) strip.dispatchEvent(new PointerEvent("pointerdown", { pointerId: id, clientX: x, clientY: y, bubbles: true })); document.querySelectorAll("#row i").forEach((k, i) => { if (k.classList.contains("hit")) hit.push(i); }); return hit; }); assert.equal(keys.length, 2);
    await page.click("#b-daily"); await page.waitForFunction(() => __mp.at === "ready"); const ready = await page.evaluate(() => { const i = __mp.stage.R.info; return [i.programs.length, i.memory.textures]; });
    const end = await page.evaluate(() => { const i = __mp.stage.R.info; let n = 0; while (__mp.at !== "over" && n++ < 6000) { if (__mp.at === "ready" || __mp.at === "drop") __mp.press(__mp.run.drop.y > 2.9 || !__mp.run.drop.v); __mp.step(1 / 60); if (n % 12 === 0) __mp.stage.draw(); } return [i.programs.length, i.memory.textures]; }); assert.deepEqual(end, ready); assert.deepEqual(errors, []);
  }, browser, port, { context: { viewport: { width: 320, height: 568 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true } });
  await test("A Piano für Elise opens offline after one visit", async (page, base) => {
    await pianoReady(page, base); await page.evaluate(() => navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready)); await page.waitForFunction(async () => (await Promise.all(["A1", "C4", "Ds7"].map(n => caches.match(`/piano-fur-elise/snd/${n}.mp3`)))).every(Boolean), null, { timeout: 30000 }); await page.waitForTimeout(3000); await page.context().setOffline(true); await page.reload(); await page.waitForFunction(() => window.__mp && __mp.at === "home", null, { timeout: 60000 }); await page.click("#b-daily"); await page.waitForFunction(() => __mp.at === "ready"); await page.context().setOffline(false);
  }, browser, port, { allowConsole: true, context: { serviceWorkers: "allow", ...still } });

  // ── Today's Forge ──
  const seed = page => page.evaluate(async () => {
    const d = new Date(), day = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), m = await import("/piano-fur-elise/daily.js"), c = await import("/cutting-chai/daily.js"), b = await import("/slightly-bigger/daily.js"), n = c.today(), full = { m: [1, 1, 1, 1, 1], o: [1, 2, 3, 4, 5], v: [1, 1, 1, 1, 1], t: 1 };
    localStorage.setItem("mp_days", JSON.stringify({ [m.today()]: { s: "x", l: 61, t: 1 } })); localStorage.setItem("chai_days", JSON.stringify({ [n]: full, [n - 1]: full })); localStorage.setItem("sb_days", JSON.stringify({ [b.today()]: { c: [["dog", .8]] } })); localStorage.setItem("cleandeckdaily.v1", JSON.stringify({ days: { [day]: { s: 3, t: 90, m: 100, log: [] } } }));
  });

  await test("Today's Forge: hidden on a first visit, then marks, streak, the next game, and one result to share", async (page, base, { errors }) => {
    await page.goto(base + "/"); assert.ok(await page.isHidden("#today")); await seed(page); await page.reload(); await page.waitForSelector("#today:not([hidden])");
    assert.equal(await page.textContent("#today-line"), "4 of 5 played, 2-day streak."); assert.equal((await page.$$("#today .on")).length, 4); assert.equal(await page.textContent("#today-next"), "Want to play The Lineup next?");
    await page.click("#today-share"); await page.waitForFunction(() => /Copied/.test(document.getElementById("today-say").textContent)); assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^The Game Forge, 20 January\n✅ A Piano für Elise: 61 keys\n⬜ The Lineup\n✅ Cutting Chai: 15 ml off/);
    await page.click("#today-next"); await finish(page); await page.waitForSelector("#forge .tf.full"); assert.equal((await page.$$("#forge .on")).length, 5); assert.match(await page.evaluate(() => localStorage.tl_days), /^{"\d+":\d}$/);
    await page.click("#forge .tf"); await page.waitForSelector("#today.full"); assert.match(await page.textContent("#today-line"), /All five done\. 2-day streak/); assert.ok(await page.isHidden("#today-next")); assert.deepEqual(errors, []);
  }, browser, port, { context: still });

  await test("Every result screen asks about the next game, and practice does not", async (page, base, { errors }) => {
    await page.goto(base + "/lineup/"); await finish(page); assert.match(await page.textContent("#forge .tf-text"), /^Want to play Cutting Chai next\?$/); await page.click("#practice-btn"); await page.waitForTimeout(300); assert.ok(await page.isHidden("#forge"));
    await seed(page); await page.goto(base + "/cutting-chai/"); await page.waitForTimeout(500); await page.click("#daily"); await page.waitForSelector("#over.on .tf"); assert.match(await page.textContent("#over .tf-text"), /all five today/);
    await page.evaluate(() => localStorage.removeItem("cleandeckdaily.v1")); await page.evaluate(() => localStorage.removeItem("tgf_days")); await page.goto(base + "/slightly-bigger/?test"); await page.click("#b-daily"); await over(page); await page.waitForTimeout(600);
    assert.match(await page.textContent("#o-forge .tf-text"), /^Want to play Clean Deck Daily next\?$/); await page.focus("#o-forge .tf"); await page.keyboard.press("Enter"); await page.waitForURL(/clean-deck/); assert.deepEqual(errors, []);
  }, browser, port, { context: still });

  await test("Without 3D graphics: the games that need it explain themselves and lead somewhere, and the hub and status page say so", async (page, base, { errors }) => {
    await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    await page.goto(base + "/"); assert.match(await page.textContent("#deck-state"), /Needs 3D graphics/); assert.match(await page.textContent("#piano-state"), /Needs 3D graphics/); await page.click("#g-piano"); await page.waitForSelector("#flat .tf"); assert.match(await page.textContent("#flat"), /3D graphics are off or missing/); assert.match(await page.textContent("#flat .tf-text"), /^Want to play The Lineup next\?$/); await page.goto(base + "/"); await page.click("#g-deck"); await page.waitForSelector("#flat .tf"); assert.match(await page.textContent("#flat"), /3D graphics are off or missing/);
    assert.match(await page.textContent("#flat .tf-text"), /^Want to play The Lineup next\?$/); await page.click("#flat a[href='/status.html']"); await page.waitForSelector("#device li:nth-child(2)"); assert.match(await page.textContent("#fits"), /Clean Deck Daily won’t open here/); assert.match(await page.textContent("#overall"), /in place/);
    assert.deepEqual(errors.filter(e => !/WebGL/i.test(e)), []);
  }, browser, port, { context: still });

  await browser.close(); server.close();
  console.log(`\n${passed} passed${failed ? `, ${failed} FAILED` : ""}`);
})();
