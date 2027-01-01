// A Piano für Elise: which building belongs to which day. Small on purpose, so the hub can use it without the rest of the game.
// LAUNCH is day 1 (months count from 0). A day's building comes only from its number, so there is no server and everyone gets the same one.
// Once days have been played in public, changing LAUNCH, the numbers here or the building rules in core.js rewrites them; tests/piano.test.mjs fails if a day moves.
export const LAUNCH = [2027, 0, 1];
export const dayOf = d => Math.max(1, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(...LAUNCH)) / 864e5) + 1), today = () => dayOf(new Date()), dateOf = n => new Date(LAUNCH[0], LAUNCH[1], LAUNCH[2] + n - 1, 12);
export const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], MOOD = ["a gentle one", "an easy one", "a fair one", "an awkward one", "a tricky one", "a hard one", "a nasty one"];
export const weekday = n => (dateOf(n).getDay() + 6) % 7; // Monday is 0
// A bot played the first 1,100 days and could finish every one without losing a key.
export const plan = n => ({ seed: Math.imul(n, 2654435761) >>> 9, level: weekday(n) + 1 });
