// A Piano für Elise: the show. Everything you see in 3D, the swing itself, and the concert at the end. The screens are in app.js.
import * as THREE from "./lib/three.js?v=18";
import { DT, PH, PIVOT, START, TOP, KEYS, clamp } from "./core.js?v=18";
import { makeWorld, LOOKS, Z } from "./world.js?v=18";
import { makePiano, makeElise, makeRow, neighbour, nightshirt, hungUp, Birds, Crowd, dark, keyX, KEYY, KEYZ } from "./things.js?v=18";
import { Bits, Spring, V, canvas, M, rod, stretch, put, scrap } from "./kit.js?v=18";
import { SIX } from "./score.js?v=18";
import * as snd from "./sound.js?v=18";

const rand = (a = 1, b = 0) => b + Math.random() * (a - b), ease = t => (t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2), soft = (dt, k) => 1 - Math.exp(-dt * k), FOV = Math.tan(18 * Math.PI / 180);
export const REST = PH / 2; // how high the middle of the piano is once it is standing in the street

export class Stage {
  // say: what the screens want to hear about. calm: no shaking and no sweeping camera. mobile: be gentle with the battery.
  constructor(c, say, { calm = false, mobile = false } = {}) {
    const R = this.R = new THREE.WebGLRenderer({ canvas: c, antialias: true, powerPreference: "high-performance" }); this.c = c; this.say = say; this.calm = calm; this.mobile = mobile; this.hold = false; this.mode = "home"; this.queue = []; this.t = 0; this.sharp = Math.min(devicePixelRatio || 1, 2); this.slow = this.was = this.frames = 0; this.full = this.sharp; this.rush = 1;
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(36, 1, 1, 430);
    const s = this.scene; this.W = makeWorld(s, R); this.P = makePiano(); this.E = makeElise(); this.bits = new Bits(560, s); this.birds = new Birds(s); this.crowd = new Crowd(s); s.add(this.P.g, this.E.stand, this.E.sit);
    // the rope, the wheel it runs over, and the man holding it (you)
    const tex = this.ropeT = canvas(64, 64, g => { g.fillStyle = "#d9bd8a"; g.fillRect(0, 0, 64, 64); g.lineWidth = 9; for (let i = -2; i < 5; i++) { g.strokeStyle = "#8f6c3d"; g.beginPath(); g.moveTo(i * 32 - 32, 64); g.lineTo(i * 32 + 32, 0); g.stroke(); } }, { tile: true });
    this.rope = rod(.062, M(0xffffff, { map: tex, roughness: 1 }), 8); this.back = rod(.062, this.rope.material, 8); this.rope.receiveShadow = false; const wheel = this.wheel = put(new THREE.Mesh(new THREE.TorusGeometry(.3, .09, 10, 28), this.W.mats.iron), 0, PIVOT + .08, Z); for (let i = 0; i < 4; i++) { const q = rod(.03, this.W.mats.iron); q.scale.y = .6; q.rotation.z = i * Math.PI / 4; wheel.add(q); } wheel.rotation.y = Math.PI / 2;
    this.you = neighbour(2, true); this.you.g.position.set(0, TOP + 1.75, .75); s.add(this.rope, this.back, wheel, this.you.g);
    // Never seen. These are here so that prime() can get the washing ready before anyone hits it, and every kind of shadow before one is needed.
    const spare = new THREE.Group(), cube = new THREE.BoxGeometry(.1, .1, .1); spare.add(nightshirt(), hungUp()); for (const map of [null, tex]) for (const side of [0, THREE.DoubleSide]) spare.add(new THREE.InstancedMesh(cube, this.bits.m.material, 1), new THREE.Mesh(cube, M(0xffffff, { map, side }))); spare.traverse(o => { o.castShadow = true; }); spare.visible = false; s.add(spare);
    // little notes that rise from the piano
    const nt = canvas(96, 128, g => { g.fillStyle = "#fff4dc"; g.translate(0, 4); g.save(); g.translate(34, 100); g.rotate(-.36); g.beginPath(); g.ellipse(0, 0, 21, 15, 0, 0, 7); g.fill(); g.restore(); g.fillRect(48, 14, 6, 84); g.beginPath(); g.moveTo(52, 12); g.bezierCurveTo(56, 38, 88, 40, 74, 78); g.bezierCurveTo(80, 50, 62, 50, 52, 44); g.fill(); });
    this.tunes = Array.from({ length: 22 }, () => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: nt, transparent: true, depthWrite: false, opacity: 0 })); q.visible = false; q.t = 9; s.add(q); return q; }); this.tuneI = 0;
    this.bob = new Spring(150, 11); this.wob = new Spring(46, 2.6); this.twist = new Spring(14, 1.3); this.gasp = new Spring(70, 12); this.C = { x: 0, y: 0, lift: 0, wide: 0 }; this.rows = []; this.shake = this.freeze = this.loose = this.acc = this.pan = 0; this.shirt = null; this.look = new THREE.Vector3(); this.v3 = new THREE.Vector3(); this.PV = V(0, PIVOT + .1, Z); this.HK = new THREE.Vector3(); this.haul = 0; this.size();
  }

  size() { const c = this.c, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight; this.R.setPixelRatio(this.sharp); this.R.setSize(w, h, false); this.fit(w / h); }
  fit(a) { const c = this.cam; c.aspect = a; c.updateProjectionMatrix(); this.D = Math.max(5.35 / (FOV * a), 10.4 / FOV); this.half = FOV * this.D; }
  draw() { this.R.render(this.scene, this.cam); }
  // Draw everything once, in sight or not, while the screen is dark. After this nothing has to be prepared in the middle of a run.
  prime() { const was = []; this.scene.traverse(o => { if (o.isLight) return; was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); this.draw(); for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; } this.draw(); }
  // A phone that can't keep up gets a slightly softer picture, never a jerky one. If softer is no faster, the phone is only saving power, so it goes back to sharp.
  watch(ms) {
    if (ms > 100 || this.capped) return; this.slow = this.slow * .95 + ms * .05; if (++this.frames < 70) return; this.frames = 0;
    if (this.was && this.slow > this.was * .93) { this.capped = true; this.sharp = this.full; this.size(); } else if (this.slow > 21 && this.sharp > 1) { this.was = this.slow; this.sharp = Math.max(1, this.sharp - .25); this.size(); }
  }
  after(sec, fn) { const q = { at: this.t + sec, fn }; this.queue.push(q); return q; } // waits in the show's own time, so nothing runs on while the page is hidden

  /* ---------- a building, with the piano at the top ---------- */
  place(b, drop, { look = 4, intro = false } = {}) {
    for (const r of this.rows) { this.scene.remove(r.g); scrap(r.g); } this.b = b; this.d = drop; this.rows = b.rows.map(o => makeRow(o)); this.rows.forEach(r => this.scene.add(r.g)); this.W.light(look); this.W.dress(b.seed, look); this.birds.settle(b.seed); this.birds.all.forEach(q => { q.visible = !LOOKS[look].stars; });
    this.px = drop.x; this.py = drop.y; this.hold = false; this.acc = this.freeze = this.shake = this.loose = 0; for (const q of [this.bob, this.wob, this.twist, this.gasp, this.P.flap, this.P.swing]) q.x = q.v = 0; this.bits.clear(); this.queue = [];
    this.dressPiano(drop); this.P.concert(false); this.P.wreck(false); this.E.stand.visible = true; this.E.sit.visible = false; this.E.stand.position.set(-3.5, 0, 5.5); this.E.stand.rotation.y = -1.15; this.crowd.gather(0, 0, Z); this.W.concert(false); this.rope.visible = this.back.visible = true; for (const t of this.tunes) { t.visible = false; t.t = 9; }
    this.cam.near = 6; this.cam.updateProjectionMatrix(); this.mode = drop.going ? "run" : "up"; this.show = null; this.rush = 1; this.pan = intro && !this.calm ? 0 : 9; this.C.y = intro && !this.calm ? this.half * .7 : Math.max(drop.y - this.half * .34, this.half * .7); this.C.x = this.C.lift = this.C.wide = 0; this.seen = drop.left;
  }
  dressPiano(p, dry) { for (let i = 0; i < KEYS; i++) this.P.key(i, p.keys[i]); if (this.shirt) { this.P.body.remove(this.shirt); this.shirt = null; } if (p.shirt) dry ? this.P.body.add(this.shirt = hungUp()) : this.wear(p.shirt); }
  wear(side) { this.shirt = nightshirt(); this.shirt.position.x = side > 0 ? .55 : -.55; this.shirt.rotation.y = side > 0 ? -.08 : .1; this.P.body.add(this.shirt); }

  spill(gone, where = 0, hard = 4) {
    const v = this.v3; gone.forEach(i => { this.P.key(i, false); v.set(keyX(i), KEYY, KEYZ).applyMatrix4(this.P.g.matrixWorld); const d = dark(i); this.bits.add({ p: [v.x, v.y, v.z + .15], v: [rand(2, -2) - where * 1.4, rand(5, 1.5) + hard * .35, rand(1.9, .2)], size: d ? [.085, .09, .34] : [.11, .07, .52], color: d ? 0x1a181d : 0xfff3da, stay: true, spin: 16 }); });
  }

  // something happened to the piano
  on(e) {
    const d = this.d, bits = this.bits, P = this.P;
    if (e.type === "go") this.mode = "run";
    if (e.type === "grab") { this.bob.v -= e.v * .62; this.twist.v += rand(.5, -.5); P.swing.v += rand(2, -2); snd.grab(e.v); }
    if (e.type === "gust") { snd.gust(e.a); if (e.a > 2.4 && !this.W.look.rain) for (let i = 0; i < e.a * 3; i++) bits.add({ p: [-rand(9, 5), this.C.y + rand(this.half, -this.half), rand(6, 4)], v: [rand(9, 5), rand(1.5, -1), 0], size: [.13, .015, .09], color: [0xc98a3c, 0xa65a2c, 0x8a8f45][i % 3], g: .7, drag: .05, life: 4, sway: 1.2, spin: 7 }); }
    if (e.type === "open") snd.latch();
    if (e.type === "hit") {
      this.freeze = this.calm ? 0 : .07; this.shake = Math.min(1, .3 + e.hard * .09); this.wob.v += (e.where > 0 ? 1 : -1) * (.5 + e.hard * .12); this.twist.v += rand(2, -2); P.flap.v += 4 + e.hard * .5; P.swing.v += 6; this.bob.v += e.hard * .25; this.gasp.v += 9; this.scare = true;
      const got = this.rows[e.row].hit(e, bits); this.spill(e.gone, e.where, e.hard); snd.crash(e.kind, e.hard, e.gone); if (got === "shirt" && !this.shirt) this.wear(d.shirt || 1);
      for (let i = 0; i < 6; i++) bits.add({ p: [e.x, e.y, 4.4], v: [rand(5, -5), rand(6, 1), rand(4, 1)], size: [.05, .03, .26], color: 0x2b1c14 });
    }
    if (e.type === "strand") { this.wob.v += .7; this.bob.v -= 1.6; this.shake = .25; snd.twang(); for (let i = 0; i < 8; i++) bits.add({ p: [d.x, d.y + 3, Z], v: [rand(3, -3), rand(4), rand(2)], size: [.03, .03, .3], color: 0xd9bd8a }); }
    if (e.type === "snap") { snd.twang(true); this.loose = .01; this.wob.v += 2.4; this.twist.v += 3; P.flap.v += 9; this.gasp.v += 16; this.scare = true; }
    if (e.type === "land") {
      this.mode = "down"; P.g.updateMatrixWorld(); const hard = e.snapped ? 9 : e.v; this.spill(e.gone, 0, e.snapped ? 13 : e.v); this.shake = e.snapped ? 1.6 : clamp(e.v * .14, .05, .9); P.flap.v += hard; P.swing.v += hard; this.bob.v = 0;
      if (e.snapped) { P.wreck(true); snd.wreck(); for (let i = 0; i < 60; i++) bits.add({ p: [d.x + rand(1.3, -1.3), .5, Z + rand(1.2, -1.2)], v: [rand(9, -9), rand(13, 2), rand(7, -2)], size: [rand(.5, .1), .05, rand(.22, .06)], color: [0x0c0b0d, 0x6b4630, 0xb9822f][i % 3], stay: i % 3 === 0 }); } else snd.thump(e.v);
      for (let i = 0; i < 12 + hard * 3; i++) { const a = rand(6.3); bits.add({ p: [d.x + Math.cos(a) * 1.3, .1, Z + Math.sin(a) * 1.2], v: [Math.cos(a) * rand(3 + hard * .5, 1), rand(1.6, .3), Math.sin(a) * rand(3 + hard * .5, 1)], size: [.09, .09, .09], color: 0xd8c6b0, g: 3, drag: 3, life: 1.1 }); }
    }
  }
  // A tap on the piano while it waits: it sways and the strings grumble. Only for show, so the run itself never knows.
  poke(x, y) {
    if (!this.d || this.d.going || this.mode === "concert") return false; const g = this.P.g.position, [a, b] = this.onGlass(g.x, g.y, g.z); if (Math.hypot(x - a, y - b) > Math.max(64, Math.min(150, this.c.clientWidth * .2))) return false;
    const s = x < a ? 1 : -1; this.wob.v += s * 1.3; this.twist.v += s * 2.4; this.bob.v += .9; this.P.flap.v += 3.6; this.P.swing.v += 5 * s; this.gasp.v += 5; snd.grumble(); return true;
  }
  onGlass(x, y, z) { const v = this.v3.set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.c.clientWidth, (1 - v.y) / 2 * this.c.clientHeight]; }

  /* ---------- Für Elise, with whatever's left ---------- */
  // Move everyone into place. The screen is dark while this happens.
  seat(p, { crowd = 0, tidy = false } = {}) {
    const { P, E, W } = this; for (const r of this.rows) r.g.visible = false; W.concert(true, p.x); this.rope.visible = this.back.visible = false; P.concert(true); P.wreck(p.snapped); this.dressPiano(p, true); P.g.position.set(p.x, REST, Z); P.g.rotation.set(0, 0, 0); for (const q of [this.bob, this.wob, this.twist, P.flap]) q.x = q.v = 0;
    E.stand.visible = false; E.sit.visible = true; E.sit.position.set(p.x - .12, 0, Z + 1.86); E.sit.rotation.y = 0; this.cam.near = .5; this.cam.updateProjectionMatrix(); this.C.lift = 0; this.birds.all.forEach(q => { q.visible = false; }); this.crowd.gather(crowd, p.x, Z); this.at = p; this.mode = "concert"; this.show = null; this.shot = "side"; this.shotT = 0; this.hands = [{ x: -.5, d: 0, up: 0 }, { x: .2, d: 0, up: 0 }]; this.look2 = 0; this.flinch = 0; this.down = {};
    if (tidy) this.bits.clear(); else for (const a of this.bits.a) if (a.on && !a.stay) a.life = 0;
    if (tidy) for (let i = 0; i < KEYS; i++) if (!p.keys[i]) { const a = rand(6.28), q = rand(4.6, 1.9), d = dark(i); this.bits.add({ p: [clamp(p.x + Math.cos(a) * q * 1.2, -11, 11), .3, Math.max(.9, Z + .6 + Math.sin(a) * q)], v: [0, 0, 0], size: d ? [.085, .09, .34] : [.11, .07, .52], color: d ? 0x1a181d : 0xfff3da, stay: true, spin: 6 }); }
  }
  // program: [{ piano, notes }] one after another without a pause. full: she's pleased, and so is the street.
  perform(program, { start = .7, full = false, shots = false, slow = true } = {}) {
    const list = []; let last = 0; program.forEach((it, i) => it.notes.forEach(n => { list.push({ ...n, i, T: n.at / 12 * SIX }); last = Math.max(last, n.at / 12); })); if (slow) for (const n of list) { const q = n.at / 12 - (last - 7); if (q > 0) n.T += q * q * .007; }
    const end = Math.max(...list.map(n => n.T)); this.show = { t: -start, list, program, full, shots, end, i: -1, a: 0, b: 0, clapped: false, done: false, pet: 0 };
  }
  hushed() { if (this.show) { this.show.list.length = 0; this.show.a = this.show.b = 0; this.show.t = Math.max(this.show.t, this.show.end + .6); this.show.cut = true; } }

  play(dt) {
    const s = this.show, o = this.at, { P, E } = this; if (!s) { this.posture(dt, null); return; } s.t += dt; const m = s.t;
    while (s.a < s.list.length && m > s.list[s.a].T - .09) { const n = s.list[s.a++], p = s.program[n.i].piano, w = Math.max(0, n.T - m), loud = (n.hand ? .92 : .6) / (n.of > 1 ? 1.25 : 1); p.keys[n.k] ? snd.note(n.k + 21, { when: w, vel: loud, cents: p.cents[n.k], dur: n.len / 12 * SIX + .25, pan: (n.k - 44) / 90 }) : snd.tok(w); }
    while (s.b < s.list.length && m > s.list[s.b].T) {
      const n = s.list[s.b++]; if (n.i !== s.i) { s.i = n.i; if (s.program.length > 1) { const p = s.program[n.i].piano; this.at = { ...p, x: o.x, snapped: o.snapped }; for (let i = 0; i < KEYS; i++) P.key(i, p.keys[i]); this.say.part?.(n.i); if (s.shots) { this.shot = ["side", "keys", "elise", "road"][n.i % 4]; this.shotT = 0; } } }
      const ok = this.at.keys[n.k], h = this.hands[n.hand]; h.d = 1; this.down[n.k] = .2; this.say.note?.(n.k, ok, ok && Math.abs(this.at.cents[n.k]) > 12);
      if (ok) this.rise(o.x + rand(.5, -.3), 1.7, Z + rand(.5, -.5)); else { this.flinch = 1; this.side = n.hand ? 1 : -1; for (let i = 0; i < 5; i++) this.bits.add({ p: [o.x + keyX(n.k), 1.12, Z + 1.25], v: [rand(1.6, -1.6), rand(2.6, 1), rand(1)], size: [.03, .03, .05], color: 0xe9d3ab, g: 7, life: .7 }); }
    }
    for (const k in this.down) { const d = this.down[k] -= dt; if (this.at.keys[k]) P.key(+k, true, clamp(d * 12, 0, 1)); if (d <= 0) delete this.down[k]; }
    this.posture(dt, s);
    if (s.full && m > s.end - 2.2 && m < s.end + 7) { s.pet += dt * 30; while (s.pet > 1) { s.pet--; this.bits.add({ p: [o.x + rand(3.4, -3.4), rand(9, 6.5), Z + rand(3.4, -1.6)], v: [rand(.6, -.6), -1, rand(.4, -.4)], size: [.15, .014, .11], color: [0xc81e35, 0xe0485a, 0xf3b3b0][Math.random() * 3 | 0], g: 1.3, drag: 1.1, life: 9, sway: .9, spin: 5, stay: Math.random() < .5 }); } }
    if (!s.clapped && m > s.end + 1) { s.clapped = true; if (!s.cut || s.full) snd.clap(o.left <= 1 ? o.left : Math.round((o.left / 88) ** 2 * 150)); this.clap = s.full ? 1 : 0; }
    if (!s.done && m > s.end + (s.cut ? .75 : 1.5)) { s.done = true; this.shot = "side"; this.shotT = 0; this.say.finished?.(); }
  }
  // her hands go to the next note, whether or not it's there; at the end she turns and looks at you
  posture(dt, s) {
    const o = this.at, { E } = this, m = s ? s.t : -9, over = s && m > s.end + .55;
    this.hands.forEach((h, k) => {
      if (s) { let n = null; for (let i = s.b; i < s.list.length && s.list[i].T - m < .6; i++) if (s.list[i].hand === k) { n = s.list[i]; break; } if (n) h.to = n.k; } h.d = Math.max(0, h.d - dt * 7); const tx = h.to !== undefined ? keyX(h.to) : h.x; h.x += (tx - h.x) * soft(dt, 20); const up = !s ? 0 : m < 0 ? clamp(1 + m * 1.6, 0, 1) : over ? 0 : 1; h.up += (up - h.up) * soft(dt, 7);
      const ky = (REST + KEYY + (o.snapped ? -.5 : 0) + .05 - h.d * .05 + (1 - h.d) * .05) / .84, kz = (Z + KEYZ + .07 - E.sit.position.z) / .84, kx = (o.x + h.x - E.sit.position.x) / .84, lx = k ? .16 : -.16, ly = 1.1, lz = -.42; E.reach(k, lx + (kx - lx) * h.up, ly + (ky - ly) * h.up + Math.sin(h.up * Math.PI) * .12, lz + (kz - lz) * h.up);
    });
    this.flinch = Math.max(0, this.flinch - dt * 3.2); const sway = !s || over || m < 0 ? 0 : Math.sin(m * 2 * Math.PI / (SIX * 6)) * .03, side = this.side || 1, lean = clamp(((this.hands[1].x + this.hands[0].x) / 2 + .15) * .12, -.1, .14) * (over ? 0 : 1); this.lean = (this.lean || 0) + (lean - (this.lean || 0)) * soft(dt, 4);
    E.top.rotation.set(-.13 + sway - (o.snapped ? .1 : 0) - this.flinch * .05, 0, sway * .6 + this.flinch * .05 * side - this.lean); const look = over ? ease(clamp((m - s.end - .7) * 1.9, 0, 1)) : 0; E.head.rotation.set((-.24 + sway * 1.5 - this.flinch * .2) * (1 - look) + look * (s && s.full ? .06 : -.02), -look * 1.25, this.flinch * .16 * side + look * (s && s.full ? 0 : .13));
    this.clap = Math.max(0, (this.clap || 0) - dt * .28); this.crowd.step(dt, this.t, { flinch: this.flinch, clap: this.calm ? 0 : this.clap, sway });
  }
  rise(x, y, z) { const s = this.tunes[this.tuneI++ % this.tunes.length]; s.t = 0; s.p = V(x, y, z); s.f = rand(6); s.w = rand(.5, -.5); s.visible = true; }

  /* ---------- every frame ---------- */
  tick(dt) {
    this.W.calm += ((this.focus || 0) - this.W.calm) * (1 - Math.exp(-dt * 4)); // the wall steps back while there is something to hit
    this.t += dt; if (this.queue.length) { const due = this.queue.filter(q => q.at <= this.t); if (due.length) { this.queue = this.queue.filter(q => q.at > this.t); due.forEach(q => q.fn()); } }
    if (this.mode === "concert") { this.play(dt); this.P.tick(dt, 0); this.film(dt); } else if (this.d) this.swing(dt);
    this.scare = false; this.bits.step(dt); this.W.weather(dt, this.look.y);
    for (const s of this.tunes) if (s.visible) { s.t += dt; const q = s.t / 2.4; if (q > 1) { s.visible = false; continue; } s.position.set(s.p.x + Math.sin(s.t * 2 + s.f) * .16, s.p.y + s.t * .95, s.p.z + s.w * s.t); s.scale.set(.3, .4, 1).multiplyScalar(.7 + Math.min(1, q * 5) * .45); s.material.opacity = Math.min(1, q * 9) * (1 - q) ** .7; s.material.rotation = Math.sin(s.t * 2 + s.f) * .2; }
  }

  swing(dt) {
    const { d, P, E, C, bob, wob, twist } = this; let seen = d.left;
    if (this.mode !== "down") {
      if (this.freeze > 0) this.freeze -= dt; else { this.acc += dt; while (this.acc >= DT && !d.over) { this.px = d.x; this.py = d.y; d.step(this.hold); this.acc -= DT; } for (const e of d.events.splice(0)) { this.on(e); this.say.event?.(e); } } snd.air(d.wind, d.v);
    } else snd.hush();
    const k = clamp(this.acc / DT, 0, 1), x = this.px + (d.x - this.px) * k, y = this.py + (d.y - this.py) * k, down = this.mode === "down", lean = Math.atan2(x, PIVOT - y); bob.step(dt); wob.step(dt); twist.step(dt); if (down) { wob.x *= .9; wob.v *= .9; twist.v *= .9; }
    P.g.position.set(x, y + (down ? 0 : clamp(bob.x, -.35, .35)), Z); P.g.rotation.set(0, -.33 + Math.sin(this.t * .5) * .07 + x * .025 + clamp(twist.x, -.5, .5), down ? 0 : lean * (.85 + .8 * clamp((PIVOT - y - 6) / 20, 0, 1)) + clamp(wob.x, -.3, .3)); P.tick(dt, d.vx); P.g.updateMatrixWorld();
    const HK = this.HK.copy(P.HOOK).applyMatrix4(P.g.matrixWorld), rope = this.rope; if (this.loose) { this.loose += dt; HK.lerp(this.PV, clamp(this.loose * 1.6, 0, .96)); } stretch(rope, HK, this.PV); rope.scale.x = rope.scale.z = [1, .5, .74, 1][d.strands]; this.ropeT.repeat.set(1, rope.scale.y * 2.4); this.wheel.rotation.z = (START - y) * 3; rope.visible = !down || !d.snapped;
    // you, paying out the rope hand over hand, and leaning back when you grab it
    this.haul += d.v * dt * 1.5; const pull = clamp(-bob.x * 2.4 + (this.hold ? -.1 : .12), -.15, .5), B = V(0, TOP + 2.35 - pull * .2, 1.5 - pull * .5); stretch(this.back, V(0, PIVOT + .36, Z), B); this.you.g.rotation.x = -pull * .5; this.you.arm.forEach(a => { const q = Math.sin(this.haul + (a.s > 0 ? Math.PI : 0)), f = V(a.s * .1, .58 + q * .1, .75 + q * .2); stretch(a.a, V(a.s * .34, .36, 0), f); a.p.position.copy(f); });
    // the camera: first the street, then up fourteen floors to the piano
    this.pan += dt * this.rush; const half = this.half, lo = half * .7, goal = Math.max(y - half * .34 - Math.min(d.v, 9) * .24, lo); if (this.mode === "up") { const q = ease(clamp((this.pan - .9) / 2.9, 0, 1)); C.y = lo + (goal - lo) * q; if (q > .6 && !this.up) { this.up = true; this.say.up?.(); } } else C.y += (goal - C.y) * soft(dt, this.pan < 4 ? 7 : 5);
    C.x += (x * .14 - C.x) * soft(dt, 2.5); C.wide += ((this.calm ? 0 : clamp(d.v / 7.5, 0, 1.4)) * .035 - C.wide) * soft(dt, 3); this.shake = Math.max(0, this.shake - dt * 2.6); const t = this.t, q = this.calm ? 0 : this.shake * this.shake * .5, a = .17, D = this.D * (1 + C.wide);
    this.cam.position.set(C.x + Math.sin(t * 71) * q, C.y + Math.sin(a) * D + Math.sin(t * 83) * q, Z + Math.cos(a) * D); this.cam.lookAt(this.look.set(C.x + Math.sin(t * 67) * q * .6, C.y, Z)); this.W.aim(C.y);
    const e = E.stand.position; E.head1.rotation.x = clamp(Math.atan2(y - 2.3, Math.hypot(x - e.x, Z - e.z)) * .78, 0, 1.05); E.head1.rotation.z = clamp(x * .03, -.1, .1); E.gasp(clamp(this.gasp.step(dt), 0, 1.02));
    for (const r of this.rows) r.tick(t, dt, d); if (this.birds.all[0].visible && this.birds.step(dt, t, x, y, this.scare)) snd.flutter(); if (seen !== d.left) this.say.left?.(d.left);
  }

  // where the concert is filmed from
  film(dt) {
    this.shotT += dt; const o = this.at, a = this.cam.aspect, T = this.look, w = half => half / (FOV * a), h = half => half / FOV, q = clamp(this.shotT / 14, 0, 1); let az, el, dist; this.C.lift += ((this.lift ? 1 : 0) - this.C.lift) * soft(dt, 4);
    if (this.shot === "keys") { az = .78 - q * .1; el = .74; dist = Math.max(w(1.5), h(1.7)); T.set(o.x - .05, 1.02 - (o.snapped ? .5 : 0), Z + 1.1); }
    else if (this.shot === "elise") { az = 1.66 + q * .1; el = .05; dist = Math.max(w(1.35), h(1.75)); T.set(o.x, 1.62, Z + 1.35); }
    else if (this.shot === "road") { az = .2 - q * .12; el = .07; dist = Math.max(w(3.4), h(3.7)); T.set(o.x - .5, 2.3, Z); }
    else { dist = Math.max(w(2.45), h(3.3)) * (1.07 - q * .07); az = 1.53 - q * .05; el = .12; T.set(o.x - .1, 1.5 - this.C.lift * FOV * dist * .29, Z + .72); }
    this.cam.position.set(T.x + Math.sin(az) * Math.cos(el) * dist, T.y + Math.sin(el) * dist, T.z + Math.cos(az) * Math.cos(el) * dist); this.cam.lookAt(T); this.W.aim(6);
  }

  // One still of the concert, at any size, without the screen showing it
  still(w, h) {
    const keep = [this.shot, this.shotT, this.C.lift, this.lift]; this.R.setPixelRatio(1); this.R.setSize(w, h, false); this.fit(w / h); this.shot = "side"; this.shotT = 9; this.C.lift = 0; this.lift = false; this.film(0); this.draw();
    const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(this.c, 0, 0, w, h); [this.shot, this.shotT, this.C.lift, this.lift] = keep; this.size(); this.film(0); this.draw(); return c;
  }
  async warm() { try { this.W.concert(true, 0); this.E.sit.visible = true; if (this.R.compileAsync) await this.R.compileAsync(this.scene, this.cam); else this.R.compile(this.scene, this.cam); } catch { /* it will do it as it goes */ } if (this.mode !== "concert") { this.W.concert(false); this.E.sit.visible = false; } }
}
