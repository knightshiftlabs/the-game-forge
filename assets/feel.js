// The Game Forge: three small touches shared by the games. No libraries.
const calm = matchMedia("(prefers-reduced-motion: reduce)"), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Hold to confirm, for things that can't be undone. The button fills while it is held, and letting go early empties it again.
// A short press says what to do. A screen reader can't hold, so it gets a press and a second press instead.
// Fires `done` once. CSS reads --held, from 0 to 1.
export function hold(b, { say, idle, more, twice, done, time = 1100 }) {
  let p = 0, down = false, last = 0, frame = 0, over = false, pressed = 0, asked = 0, timer = 0;
  const tell = t => { say(t); clearTimeout(timer); if (t !== idle) timer = setTimeout(() => { asked = 0; if (b.isConnected) say(idle); }, 4000); };
  const step = now => {
    p = clamp(p + (down ? (now - last) / time : (last - now) / 220), 0, 1); last = now; b.style.setProperty("--held", p.toFixed(3));
    if (p >= 1) { over = true; down = false; frame = 0; clearTimeout(timer); return done(); }
    frame = down || p > 0 ? requestAnimationFrame(step) : 0;
  };
  const press = () => { if (over) return; down = true; pressed = Date.now(); if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); } };
  const lift = short => { if (!down) return; down = false; pressed = Date.now(); if (short) tell(more); };
  b.addEventListener("pointerdown", e => { if (e.button) return; b.setPointerCapture(e.pointerId); press(); });
  b.addEventListener("pointerup", () => lift(true)); b.addEventListener("pointercancel", () => lift(false));
  b.addEventListener("contextmenu", e => e.preventDefault());
  b.addEventListener("keydown", e => { if (e.key !== " " && e.key !== "Enter") return; e.preventDefault(); if (!e.repeat) press(); });
  b.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); lift(true); } });
  b.addEventListener("blur", () => lift(false));
  b.addEventListener("click", () => { if (over || Date.now() - pressed < 700) return; if (asked && Date.now() - asked < 4000) { over = true; clearTimeout(timer); return done(); } tell(twice); asked = Date.now(); });
}

// For a mouse: a main button leans a few pixels towards the pointer as it comes near. Touch screens get the button as it is.
export function magnet(b, reach = 90) {
  if (!b || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  let x = 0, y = 0, seen = false;
  const move = (nx, ny) => { if (nx === x && ny === y) return; x = nx; y = ny; b.style.translate = x || y ? `${x.toFixed(1)}px ${y.toFixed(1)}px` : ""; };
  b.classList.add("magnet");
  const lean = e => {
    if (!b.isConnected) { if (seen) removeEventListener("pointermove", lean); return; } seen = true; // a button that has left the page stops listening
    if (e.pointerType !== "mouse" || calm.matches) return move(0, 0);
    const r = b.getBoundingClientRect(); if (!r.width) return;
    const dx = e.clientX - (r.left + r.width / 2 - x), dy = e.clientY - (r.top + r.height / 2 - y);
    const out = Math.hypot(Math.max(0, Math.abs(dx) - r.width / 2), Math.max(0, Math.abs(dy) - r.height / 2)), pull = Math.max(0, 1 - out / reach);
    move(clamp(dx * .16 * pull, -14, 14), clamp(dy * .22 * pull, -9, 9));
  };
  addEventListener("pointermove", lean, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => move(0, 0));
}

// The highlight in a row of choices glides to the one chosen. It follows the buttons' own state, so nothing else needs to know.
export function glide(row) {
  const pill = document.createElement("i"); pill.className = "seg-pill"; pill.setAttribute("aria-hidden", "true"); row.prepend(pill);
  const put = jump => { const b = row.querySelector("button[aria-checked=true], button[aria-pressed=true]"); if (!b || !b.offsetWidth) return; if (jump) pill.style.transition = "none"; pill.style.width = b.offsetWidth + "px"; pill.style.transform = `translateX(${b.offsetLeft}px)`; if (jump) { void pill.offsetWidth; pill.style.transition = ""; } };
  new MutationObserver(() => put()).observe(row, { subtree: true, attributes: true, attributeFilter: ["aria-checked", "aria-pressed"] });
  new ResizeObserver(() => put(true)).observe(row);
  return row;
}
