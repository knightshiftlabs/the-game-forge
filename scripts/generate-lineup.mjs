#!/usr/bin/env node
// The Lineup: daily puzzle generator.
//
// Run by .github/workflows/daily-puzzle.yml a few times a day. Each run makes sure a puzzle file exists for today
// and the next seven days (UTC), so a bad day at Gemini does not matter and because a player's own midnight can arrive up to a day before UTC's. Files that
// already exist are never touched (except a backup nobody can have played yet), so running it again is harmless.
//
//   lineup/puzzles/YYYY-MM-DD.json   one puzzle per day, kept forever (this is also the Practice archive)
//   lineup/puzzles/index.json        list of the dates that exist
//
// For each missing day: ask Gemini for a puzzle, check it against the rules in lib/lineup-core.mjs, then have a
// second Gemini call check the facts with Google Search. If every attempt fails and the day is today or tomorrow
// (UTC), a backup puzzle is written instead so nobody ever meets a blank day.
//
// Needs GEMINI_API_KEY. Optional: GEMINI_MODEL (tried first), STRICT_VERIFY=0 (allow puzzles that could not be fact-checked).
//
// Flags (mostly for testing):  --today YYYY-MM-DD  --ahead N  --dir path  --fallback  --no-verify

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { addDays, dayNumFor, isValidDate, validatePuzzle, buildPrompt } from "./lib/lineup-core.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");

// Newest first. Google retires models from time to time: when one disappears (HTTP 404) the next is tried, and
// the GEMINI_MODEL repository variable can put a newer name at the front without touching the code.
export const DEFAULT_MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-2.5-flash"];
export const MAX_ATTEMPTS = 6;
const TIMEOUT_MS = 45000;
const BUDGET_MS = 9 * 60000; // a run stops asking Gemini after this long, well inside the workflow's own limit
export const TOMORROW_LOCKS_AT = 10; // UTC hour when tomorrow starts somewhere on Earth, so its puzzle can no longer change

// Busy, rate limited, timed out or switched off: worth asking a different model. Status 0 is an early stop.
export function isUnavailable(e) {
  if (e instanceof GeminiError) return [403, 404, 408, 429].includes(e.status) || e.status >= 500;
  return !!e && (e.name === "TimeoutError" || e.name === "AbortError" || /timeout|fetch failed/i.test(String(e.message)));
}
const brief = e => String((e && e.message) || e).replace(/\s+/g, " ").slice(0, 160);
const pause = ms => new Promise(r => setTimeout(r, ms));

export function modelChain(preferred) {
  return [preferred, ...DEFAULT_MODELS].filter((m, i, a) => typeof m === "string" && m.trim() && a.indexOf(m) === i).map(m => m.trim());
}

export class GeminiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// One call to the Gemini API. Returns the model's text. search:true turns on Google Search grounding (used for the fact check).
export async function callGemini({ apiKey, model, prompt, search = false, fetchImpl = globalThis.fetch }) {
  const generationConfig = { temperature: search ? 0 : 0.5, maxOutputTokens: 8192 };
  if (!search) generationConfig.responseMimeType = "application/json"; // not allowed together with the search tool
  if (/^gemini-2\.5/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 }; // keeps hidden "thinking" from eating the answer
  const body = { contents: [{ parts: [{ text: prompt }] }], generationConfig };
  if (search) body.tools = [{ google_search: {} }];

  const res = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    throw new GeminiError(res.status, `Gemini ${model} HTTP ${res.status}: ${detail}`);
  }
  const data = await res.json();
  const cand = data && data.candidates && data.candidates[0];
  const reason = cand && cand.finishReason;
  if (reason && reason !== "STOP") throw new GeminiError(0, `Gemini stopped early: ${reason}`);
  const parts = (cand && cand.content && cand.content.parts) || [];
  return parts.map(p => (p && typeof p.text === "string" ? p.text : "")).join("");
}

// Pull a JSON object out of text that may have code fences or chatter around it.
export function extractJson(text) {
  const clean = String(text || "").replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
  const start = clean.indexOf("{"), end = clean.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no JSON in the reply");
  const raw = clean.slice(start, end + 1);
  try { return JSON.parse(raw); }
  catch { return JSON.parse(raw.replace(/\r|\t/g, " ").replace(/\n/g, " ").replace(/,\s*}/g, "}").replace(/,\s*]/g, "]")); }
}

function verifyPrompt(p) {
  const lines = p.items.map(i => `- ${i.name}: ${i.display}`).join("\n");
  return `You are a careful fact-checker for a daily ranking quiz. Use Google Search to check the facts below.

Quiz question: ${p.question}
Ranking criterion: ${p.criteria || "(as in the question)"}
Intended order: ${p.order === "desc" ? "highest first" : "lowest first"}
Items as listed in that order:
${lines}

Check that each stated value is accurate (small rounding differences are fine) and that the order is right. If different reliable sources disagree about a value enough to change the order, count that as a problem.

Reply with ONLY a JSON object, no other text: {"all_correct": true or false, "issues": ["short description of each problem"]}`;
}

// Second opinion on the facts. Returns {verified: true} | {verified: false, issues} (a problem was found)
// | {verified: null} (could not be checked: no answer, no search available, or an unreadable reply).
export async function verifyFacts(puzzle, { call, models, log = () => {} }) {
  let down = 0;
  for (const model of models) {
    try {
      const text = await call(model, verifyPrompt(puzzle), { search: true });
      const o = extractJson(text);
      if (o && o.all_correct === true) return { verified: true };
      if (o && o.all_correct === false) return { verified: false, issues: Array.isArray(o.issues) ? o.issues.map(String).slice(0, 5) : [] };
      log(`    fact-check (${model}): unclear answer`);
    } catch (e) {
      if (isUnavailable(e)) down++;
      log(`    fact-check (${model}) not available: ${brief(e)}`); // try the next model
    }
  }
  return { verified: null, down: down === models.length };
}

// Make one day's puzzle. Returns {puzzle, source, model, verified} or null if every attempt failed.
export async function generateForDate(date, { call, models, recent = [], used = [], verify = true, strictVerify = true, log = () => {}, wait = pause, deadline = Infinity, state = {} }) {
  const { prompt, category } = buildPrompt(date, null, recent);
  for (let attempt = 1, moved = 0; attempt <= MAX_ATTEMPTS; attempt++) {
    if (Date.now() > deadline) { log("  out of time for this run"); return null; }
    const model = models[0];
    try {
      const text = await call(model, prompt, { search: false });
      const candidate = extractJson(text);
      if (candidate && typeof candidate === "object") candidate.category = category; // we choose the category, not the model
      const v = validatePuzzle(candidate, { strict: true });
      if (!v.ok) { log(`  attempt ${attempt} (${model}) rejected: ${v.reason}`); continue; }
      if (used.some(u => sameLineup(u, v.puzzle))) { log(`  attempt ${attempt} (${model}) rejected: too close to an earlier puzzle`); continue; }
      let verified = null;
      if (verify) {
        const r = await verifyFacts(v.puzzle, { call, models, log });
        if (r.verified === false) { log(`  attempt ${attempt} (${model}) fact-check failed: ${(r.issues || []).join("; ") || "no detail"}`); continue; }
        if (r.verified === null && strictVerify) { log(`  attempt ${attempt} (${model}) could not be fact-checked, so it was not used`); if (r.down) { state.noCheck = true; return null; } continue; }
        verified = r.verified;
      }
      return { puzzle: { ...v.puzzle, date, dayNum: dayNumFor(date) }, source: "ai", model, verified };
    } catch (e) {
      log(`  attempt ${attempt} (${model}) failed: ${brief(e)}`);
      // Move an unavailable model to the back of the line, for the rest of this run too. Once all have had a turn, wait a little.
      if (isUnavailable(e)) {
        models.push(models.shift());
        if (++moved % models.length === 0 && attempt < MAX_ATTEMPTS) await wait(10000);
      }
    }
  }
  return null;
}

const names = p => (p.items || []).map(i => String(i.name).toLowerCase());
const lineupKey = p => `${p.question}|${names(p).sort().join("|")}`;
// The same subject with at least four of the same five things.
export function sameLineup(a, b) {
  const s = new Set(names(a));
  return names(b).filter(n => s.has(n)).length >= 4 && (a.criteria || "").toLowerCase() === (b.criteria || "").toLowerCase();
}

// A backup puzzle for a date. Uses one that has never run if there is one, otherwise the one that ran longest ago.
// used: earlier puzzles, oldest first.
export function pickFallback(date, pool, used = []) {
  const n = pool.length, last = new Map(used.map((p, i) => [lineupKey(p), i + 1]));
  const start = ((dayNumFor(date) % n) + n) % n;
  let best = null, when = Infinity;
  for (let i = 0; i < n; i++) {
    const p = pool[(start + i) % n], w = last.get(lineupKey(p)) || 0;
    if (w < when) { best = p; when = w; }
  }
  return { ...JSON.parse(JSON.stringify(best)), date, dayNum: dayNumFor(date), repeat: when > 0 };
}

// ─── files ───────────────────────────────────────────────────────────────────

async function readPuzzle(dir, date) {
  try { return JSON.parse(await fs.readFile(path.join(dir, `${date}.json`), "utf8")); }
  catch { return null; }
}

async function listDates(dir) {
  const names = await fs.readdir(dir).catch(() => []);
  return names.map(n => /^(\d{4}-\d{2}-\d{2})\.json$/.exec(n)).filter(Boolean).map(m => m[1]).filter(isValidDate).sort();
}

async function writePuzzle(dir, date, puzzle, meta) {
  const out = {
    date, dayNum: dayNumFor(date),
    category: puzzle.category, question: puzzle.question, criteria: puzzle.criteria, order: puzzle.order, items: puzzle.items,
    source: meta.source,
  };
  if (meta.model) out.model = meta.model;
  if (meta.verified !== undefined && meta.verified !== null) out.verified = meta.verified;
  if (meta.repeat) out.repeat = true;
  await fs.mkdir(dir, { recursive: true });
  // Write to a temporary name first so a crash can never leave half a puzzle where the game looks for one.
  const final = path.join(dir, `${date}.json`), tmp = final + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(out, null, 2) + "\n");
  await fs.rename(tmp, final);
}

// index.json is what Practice reads: the dates that exist, plus each day's number and category for the list.
export async function writeManifest(dir) {
  const dates = await listDates(dir);
  const info = {};
  for (const d of dates) {
    const p = await readPuzzle(dir, d);
    info[d] = { n: dayNumFor(d), c: p && typeof p.category === "string" ? p.category : "" };
  }
  await fs.writeFile(path.join(dir, "index.json"), JSON.stringify({ dates, info }) + "\n");
  return dates;
}

async function recentContext(dir, date) {
  const found = [];
  for (let i = 1; i <= 5; i++) {
    const p = await readPuzzle(dir, addDays(date, -i));
    if (p) found.push({ category: p.category, criteria: p.criteria || "", question: p.question });
  }
  return found;
}

// Every puzzle around a date except its own, oldest first.
async function usedPuzzles(dir, date) {
  const out = [];
  for (const d of await listDates(dir)) if (d !== date) { const p = await readPuzzle(dir, d); if (p) out.push(p); }
  return out;
}

// ─── the run ─────────────────────────────────────────────────────────────────

export async function run({ dir, today, ahead = 7, hour = 0, call, models, pool, verify = true, strictVerify = true, fallbackOnly = false, log = console.log, wait = pause, deadline = Date.now() + BUDGET_MS }) {
  models = [...models]; // reordered as models turn out to be busy
  const state = {}; // noCheck: no model can check facts right now, so asking for more puzzles would only waste quota
  const summary = { created: [], fallback: [], repeats: [], pending: [] };
  const lastSafeDay = addDays(today, 1); // anything up to here must exist when this run ends
  for (let i = 0; i <= ahead; i++) {
    const date = addDays(today, i);
    const have = await readPuzzle(dir, date);
    // A backup waiting for tomorrow is swapped for a new puzzle, as long as nobody can have played it yet.
    const swap = have && have.source === "fallback" && call && !fallbackOnly && (i > 1 || (i === 1 && hour < TOMORROW_LOCKS_AT));
    if (have && !swap) continue;
    log(have ? `${date}: only a backup so far` : `${date}: no puzzle yet`);
    const used = await usedPuzzles(dir, date);
    const recent = await recentContext(dir, date);
    let made = null;
    if (!fallbackOnly && call && !state.noCheck) made = await generateForDate(date, { call, models, recent, used, verify, strictVerify, log, wait, deadline, state });
    if (made) {
      await writePuzzle(dir, date, made.puzzle, { source: made.source, model: made.model, verified: made.verified });
      summary.created.push(date);
      log(`${date}: created by ${made.model}${made.verified === true ? ", facts checked" : made.verified === false ? "" : ", facts NOT checked"}`);
    } else if (have) {
      log(`${date}: keeping the backup for now`);
    } else if (date <= lastSafeDay) {
      const p = pickFallback(date, pool, used);
      await writePuzzle(dir, date, p, { source: "fallback", repeat: p.repeat });
      summary.fallback.push(date);
      if (p.repeat) summary.repeats.push(date);
      log(`${date}: wrote a backup puzzle`);
    } else {
      summary.pending.push(date);
      log(`${date}: left for the next run`);
    }
  }
  await writeManifest(dir);
  return summary;
}

// ─── command line ────────────────────────────────────────────────────────────

function arg(name, def) {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return def;
  const v = process.argv[i + 1];
  return v && !v.startsWith("--") ? v : true;
}

async function main() {
  const dir = path.resolve(arg("dir", path.join(ROOT, "lineup", "puzzles")));
  const today = arg("today", new Date().toISOString().slice(0, 10));
  if (!isValidDate(today)) throw new Error(`bad --today: ${today}`);
  const ahead = Number(arg("ahead", 7));
  if (!Number.isInteger(ahead) || ahead < 0 || ahead > 7) throw new Error("--ahead must be a whole number from 0 to 7");
  const fallbackOnly = arg("fallback", false) === true;
  const apiKey = process.env.GEMINI_API_KEY;
  const pool = JSON.parse(await fs.readFile(path.join(ROOT, "lineup", "data", "fallback.json"), "utf8"));
  const models = modelChain(process.env.GEMINI_MODEL);
  const call = apiKey ? (model, prompt, opts = {}) => callGemini({ apiKey, model, prompt, search: !!opts.search }) : null;

  const s = await run({
    dir, today, ahead, hour: new Date().toISOString().startsWith(today) ? new Date().getUTCHours() : 0, call, models, pool, fallbackOnly,
    verify: arg("no-verify", false) !== true,
    strictVerify: process.env.STRICT_VERIFY !== "0",
  });
  console.log(`done: ${s.created.length} created, ${s.fallback.length} backup, ${s.pending.length} waiting`);
  if (s.pending.length) console.log(`::warning::${s.pending.length} later day(s) still have no puzzle. The next run tries again.`);
  if (!apiKey && !fallbackOnly) {
    console.error("GEMINI_API_KEY is not set. Add it under the repository's Settings → Secrets and variables → Actions.");
    process.exitCode = 1;
  } else if (s.repeats.length > 0 && !fallbackOnly) {
    console.error("Generation failed and an earlier puzzle had to be repeated. See the log above for why.");
    process.exitCode = 1; // makes GitHub email you; the game itself is fine
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(e => { console.error(e && e.stack ? e.stack : e); process.exit(1); });
}
