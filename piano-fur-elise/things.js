// A Piano für Elise: the piano, Elise, the neighbours, the pigeons, and everything that sticks out of the wall.
import * as THREE from "./lib/three.js?v=18";
import { Batch, M, V, ball, box, canvas, lathe, loft, put, rod, stretch, tint, turned, Spring } from "./kit.js?v=18";
import { KEYS, GROUND, FLOOR, FLOORS, clamp, cradle, flag, rng } from "./core.js?v=18";
import { HALF } from "./world.js?v=18";

export const dark = i => [1, 3, 6, 8, 10].includes((i + 21) % 12);
export const whites = Array.from({ length: KEYS + 1 }, (_, i) => { let n = 0; for (let k = 0; k < i; k++) if (!dark(k)) n++; return n; });
const SPAN = 2.34, O = new THREE.Object3D();
export const keyX = i => (dark(i) ? whites[i] : whites[i] + .5) / 52 * SPAN - SPAN / 2;
export const KEYY = .215, KEYZ = 1.2; // the top of the keys, and how far forward they are, inside the piano

export function makePiano() {
  const g = new THREE.Group(), body = new THREE.Group(), legs = [], sling = new THREE.Group(); g.add(body, sling);
  const black = new THREE.MeshPhysicalMaterial({ color: 0x0b0a0c, roughness: .32, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.15 }), brass = M(0xd6a955, { metalness: .9, roughness: .28 }), felt = M(0x8a1620, { roughness: 1 });
  const line = k => { const s = new THREE.Shape(); s.moveTo(-1.28 - k, -k); s.lineTo(1.28 + k, -k); s.lineTo(1.28 + k, .62); s.bezierCurveTo(1.28 + k, 1.25, .66 + k, 1.1 + k, .36 + k, 1.62 + k); s.bezierCurveTo(.14 + k, 2.04 + k, -.05, 2.42 + k, -.62, 2.42 + k); s.bezierCurveTo(-1.05, 2.42 + k, -1.28 - k, 2.25, -1.28 - k, 1.9); s.closePath(); return s; };
  const slab = (k, h, y, mat, bev = .025) => { const q = new THREE.ExtrudeGeometry(line(k), { depth: h, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 20 }); q.rotateX(-Math.PI / 2); q.translate(0, y, 1); return put(new THREE.Mesh(q, mat)); };
  body.add(slab(0, .36, .1, black));
  // inside: the gold frame and the strings
  const gut = canvas(512, 512, (c, W, H) => { c.fillStyle = "#b9822f"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(60,24,6,.55)"; c.lineWidth = 9; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(40 + i * 90, H); c.lineTo(10 + i * 60, 0); c.stroke(); } for (let i = 0; i < 90; i++) { c.strokeStyle = i % 2 ? "rgba(255,244,214,.8)" : "rgba(80,40,14,.5)"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(i * 5.8, H); c.lineTo(i * 4.1, 0); c.stroke(); } });
  const ig = new THREE.ShapeGeometry(line(-.09), 20), uv = ig.attributes.uv, pp = ig.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pp.getX(i) + 1.28) / 2.56, 1 - pp.getY(i) / 2.5); ig.rotateX(-Math.PI / 2); ig.translate(0, .492, 1); body.add(put(new THREE.Mesh(ig, M(0xffffff, { map: gut, metalness: .45, roughness: .4 }))));
  // lid, hinged down the long side
  const hinge = new THREE.Group(); hinge.position.set(-1.3, .5, 0); const lid = slab(.02, .035, 0, black, .012); lid.position.x = 1.3; hinge.add(lid); body.add(hinge);
  const prop = rod(.018, black); prop.visible = false; body.add(prop); const desk = box(1.15, .42, .03, black, 0, .74, .74); desk.rotation.x = -.24; desk.visible = false; body.add(desk);
  const sheet = box(.62, .36, .012, M(0xfbf4e4), 0, .745, .768); sheet.rotation.x = -.24; sheet.visible = false; body.add(sheet);
  // keyboard
  body.add(box(2.58, .13, .46, black, 0, .1, 1.2), box(.11, .24, .46, black, -1.235, .21, 1.2), box(.11, .24, .46, black, 1.235, .21, 1.2), box(2.36, .23, .03, black, 0, .33, 1.02), box(2.36, .012, .4, felt, 0, .168, 1.2), box(2.36, .03, .012, felt, 0, .2, 1.03));
  const wm = new THREE.InstancedMesh(new THREE.BoxGeometry(.0415, .045, .36), M(0xfff8ea, { roughness: .32 }), 52), bm = new THREE.InstancedMesh(new THREE.BoxGeometry(.027, .055, .22), M(0x0d0c0e, { roughness: .35 }), 36); wm.castShadow = bm.castShadow = false; wm.receiveShadow = bm.receiveShadow = true; body.add(wm, bm);
  const key = (i, on, down = 0) => { const d = dark(i), m = d ? bm : wm, k = d ? i - whites[i] : whites[i]; O.position.set(keyX(i), (d ? .225 : .195) - down * .032, d ? 1.125 : 1.205); O.rotation.set(down * .06, 0, 0); O.scale.setScalar(on ? 1 : 0); O.updateMatrix(); m.setMatrixAt(k, O.matrix); m.instanceMatrix.needsUpdate = true; };
  const name = canvas(512, 64, (c, W, H) => { c.fillStyle = '#e7bd6a'; c.font = 'italic 600 46px "Bodoni Moda Variable", Didot, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('für Elise', W / 2, H / 2); }); const nm = new THREE.Mesh(new THREE.PlaneGeometry(1, .125), new THREE.MeshStandardMaterial({ map: name, transparent: true, metalness: .6, roughness: .3, emissive: 0xe7bd6a, emissiveMap: name, emissiveIntensity: .2 })); nm.position.set(0, .345, 1.038); body.add(nm);
  // legs and pedals
  for (const [x, z] of [[-1.06, .8], [1.06, .8], [-.42, -1.02]]) { const l = new THREE.Group(); l.add(lathe([[.05, -.78], [.06, -.7], [.085, -.5], [.11, -.1], [.14, 0], [.15, .06], [.13, .12]], black, 18), ball(.062, brass, 0, -.79, 0)); l.position.set(x, 0, z); legs.push(l); g.add(l); }
  const ly = new THREE.Group(); ly.add(box(.05, .66, .06, black, -.13, -.26, .72), box(.05, .66, .06, black, .13, -.26, .72), box(.42, .07, .16, black, 0, -.6, .74)); for (const x of [-.11, 0, .11]) ly.add(box(.05, .018, .2, brass, x, -.6, .88)); body.add(ly);
  // straps, hook and the label
  const strap = M(0xd8b77c, { roughness: 1 }), HOOK = V(0, 2.15, 0); for (const [z, x] of [[.55, 1.33], [-.55, .62]]) { sling.add(box(x + 1.37, .035, .17, strap, (x - 1.33) / 2, .56, z), box(x + 1.37, .035, .17, strap, (x - 1.33) / 2, .07, z), box(.035, .5, .17, strap, -1.345, .315, z), box(.035, .5, .17, strap, x + .012, .315, z)); for (const q of [-1.33, x]) sling.add(stretch(rod(.026, strap), V(q, .56, z), HOOK)); }
  const ring = put(new THREE.Mesh(new THREE.TorusGeometry(.13, .035, 10, 24), brass), 0, 2.2, 0); sling.add(ring, ball(.085, brass, 0, 2.36, 0));
  const tagT = canvas(256, 150, (c, W, H) => { c.fillStyle = '#f6ead0'; c.beginPath(); c.moveTo(40, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(40, H); c.lineTo(0, H / 2); c.fill(); c.fillStyle = '#7c1d26'; c.beginPath(); c.arc(36, H / 2, 9, 0, 7); c.fill(); c.fillStyle = '#2a1a16'; c.font = 'italic 500 50px "Bodoni Moda Variable", Didot, Georgia, serif'; c.textAlign = 'center'; c.fillText('für', 148, 62); c.fillText('Elise', 148, 114); });
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(.78, .46), new THREE.MeshStandardMaterial({ map: tagT, transparent: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .9 })); tag.castShadow = true; const tp = new THREE.Group(); tp.position.set(1.36, .06, .62); tag.position.set(0, -.44, .04); tag.rotation.z = -Math.PI / 2 + .1; tp.add(tag); g.add(tp);
  const flap = new Spring(90, 5), swing = new Spring(26, 1.5);
  for (let i = 0; i < KEYS; i++) key(i, true);
  return {
    g, body, sling, legs, key, flap, swing, HOOK, prop, black,
    // at the concert the lid is up; on the way down it only jumps when something hits it
    concert(on) { sling.visible = !on; desk.visible = sheet.visible = prop.visible = on; this.open = on; tp.visible = true; tp.position.set(on ? 1.37 : 1.36, on ? .3 : .06, on ? .35 : .62); tp.rotation.y = on ? Math.PI / 2 : 0; },
    wreck(on) { body.position.set(0, on ? -.52 : 0, 0); body.rotation.set(on ? -.05 : 0, 0, on ? .09 : 0); legs.forEach((l, i) => { l.rotation.set(0, 0, 0); l.position.set(...[[-1.06, 0, .8], [1.06, 0, .8], [-.42, 0, -1.02]][i]); if (on) { l.rotation.set(.1, i * 2.1, Math.PI / 2 - .03); l.position.set([-2, 1.9, 1.7][i], -.73, [1.1, 1.9, -.4][i]); } }); this.bust = on; },
    tick(dt, ax) { const a = this.open ? .82 : clamp(Math.abs(flap.step(dt)), 0, .9); hinge.rotation.z = a; if (this.open) stretch(prop, V(1.1, .5, -.05), V(-1.3 + Math.cos(a) * 2.25, .5 + Math.sin(a) * 2.25, -.05)); tp.rotation.z = swing.step(dt, clamp(-ax * .05, -.6, .6)); },
  };
}

/* ---------- people: smooth and faceless, like figures on a music box ---------- */
const SKIN = 0xf1cdb2, HAIR = 0x4a2618;
const head = (skin, hair) => { const h = new THREE.Group(); h.add(ball(.165, skin, 0, 0, 0, [.93, 1.14, 1]), ball(.034, skin, 0, -.01, -.165, [.8, 1.1, 1]), ball(.18, hair, 0, .045, .035, [.97, 1.04, .98])); return h; };
const gown = () => M(0xb01c2c, { roughness: .62 });

export function makeElise() {
  const skin = M(SKIN, { roughness: .5 }), hair = M(HAIR, { roughness: .5 }), red = gown(), cream = M(0xfff1dc, { roughness: .8 });
  const bun = h => { h.add(ball(.092, hair, 0, .13, .2), put(new THREE.Mesh(new THREE.TorusGeometry(.066, .02, 8, 20), red), 0, .115, .15)); h.children.at(-1).rotation.x = .5; return h; };
  // standing, looking up
  const stand = new THREE.Group(); stand.add(lathe([[0, .01], [.6, .01], [.61, .06], [.5, .62], [.35, 1.25], [.205, 1.72], [.2, 1.8], [.245, 2.02], [.25, 2.18], [.15, 2.34], [.073, 2.41], [.068, 2.54]], red)); const collar = put(new THREE.Mesh(new THREE.TorusGeometry(.1, .032, 8, 24), cream), 0, 2.385, 0); collar.rotation.x = Math.PI / 2; stand.add(collar, lathe([[.072, 2.36], [.066, 2.44], [.07, 2.56]], skin, 16));
  const h1 = bun(head(skin, hair)); h1.position.y = 2.7; stand.add(h1); const wait = [-1, 1].map(s => { const a = { s, up: rod(.068, red), fore: rod(.056, red), el: ball(.07, red), hand: ball(.062, skin, 0, 0, 0, [1, 1, .9]) }; stand.add(a.up, a.fore, a.el, a.hand, ball(.085, red, s * .235, 2.2, 0)); return a; }); stand.scale.setScalar(.84);
  const SH = V(0, 0, 0), EL = V(0, 0, 0), HA = V(0, 0, 0), gasp = q => wait.forEach(a => { SH.set(a.s * .245, 2.2, 0); EL.set(a.s * (.33 + q * .1), 1.78 + q * .1, -.06 - q * .22); HA.set(a.s * (.05 + q * .1), 1.66 + q * .96, -.3 + q * .1); stretch(a.up, SH, EL); stretch(a.fore, EL, HA); a.el.position.copy(EL); a.hand.position.copy(HA); }); gasp(0);
  // seated at the piano, facing away from the street
  const sit = new THREE.Group(), top = new THREE.Group(); sit.add(
    loft([[.01, -.14, .52, .84, 1, 0], [.06, -.15, .5, .82, 1, 0], [.3, -.2, .42, .7, 1, 0], [.62, -.25, .385, .6, 1, 0], [.82, -.27, .375, .56, 1, 0], [.91, -.25, .36, .5, 1, 0], [.97, -.16, .33, .38, 1, 0], [1.04, -.03, .27, .245, 1, 0], [1.14, 0, .2, .175, 1, 0]], red, 72, 6, .05));
  const ebony = M(0x141214, { roughness: .35 }); sit.add(lathe([[0, .74], [.3, .74], [.33, .78], [.3, .83], [0, .84]], M(0x6e141d, { roughness: .9 }), 30), lathe([[.05, .1], [.06, .5], [.12, .72], [.3, .78]], ebony, 18)); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; sit.add(stretch(rod(.035, ebony), V(0, .36, 0), V(Math.cos(a) * .42, .03, Math.sin(a) * .42))); }
  top.position.set(0, 1.04, 0); top.add(lathe([[.19, -.02], [.195, .1], [.235, .36], [.25, .56], [.24, .7], [.15, .85], [.075, .92], [.066, 1.02]], red, 30), lathe([[.072, .86], [.066, .95], [.07, 1.06]], skin, 16)); const c2 = collar.clone(); c2.position.set(0, .9, 0); top.add(c2);
  const h2 = bun(head(skin, hair)); h2.position.set(0, 1.2, -.01); top.add(h2); sit.add(top);
  const arms = [-1, 1].map(s => { const a = { s, up: rod(.066, red), fore: rod(.05, red), el: ball(.07, red), cuff: ball(.058, cream), hand: ball(.062, skin, 0, 0, 0, [.95, .6, 1.5]), sh: ball(.088, red), x: s * .25, y: 0 }; sit.add(a.up, a.fore, a.el, a.cuff, a.hand, a.sh); return a; }); sit.scale.setScalar(.84);
  const S = new THREE.Vector3(), T = new THREE.Vector3(), E = new THREE.Vector3(), A = new THREE.Vector3();
  return {
    stand, sit, head1: h1, head: h2, top, arms, gasp,
    // hands go to points given in her own space
    reach(k, x, y, z) { const a = arms[k]; S.set(a.s * .225, .68, -.01).applyEuler(top.rotation).add(top.position); T.set(x, y, z); const L1 = .47, L2 = .46, d = clamp(S.distanceTo(T), .1, L1 + L2 - .01), q = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - q * q)); A.subVectors(T, S).normalize(); E.copy(S).addScaledVector(A, q); const out = V(a.s * .45, -1, .25); out.addScaledVector(A, -out.dot(A)).normalize(); E.addScaledVector(out, h); stretch(a.up, S, E); stretch(a.fore, E, T); a.el.position.copy(E); a.sh.position.copy(S); a.hand.position.copy(T).addScaledVector(A, .03); a.cuff.position.copy(T).addScaledVector(A, -.07); },
  };
}

const COATS = [0x4b6a86, 0x8a6f3c, 0x6d4a6e, 0x48705c, 0x9a5b46];
export function neighbour(i, work) {
  const g = new THREE.Group(), skin = M([0xe9bd9c, 0xb97f5c, 0xf0cbb0, 0x8a5a40][i % 4], { roughness: .55 }), coat = M(COATS[i % 5]), cap = M(0xfaf1e2); g.add(lathe([[0, -.3], [.44, -.3], [.46, 0], [.4, .32], [.3, .5], [.1, .6], [.09, .7]], coat, 26));
  const h = new THREE.Group(); h.add(ball(.21, skin, 0, 0, 0, [.95, 1.1, 1]), ball(.05, skin, 0, -.02, .21)); const c = lathe([[.225, .05], [.22, .12], [.15, .32], [.05, .52], [0, .58]], cap, 22); c.rotation.set(-.25, 0, .3); const pom = ball(.06, M(0xb01c2c), -.18, .55, -.13); if (work) h.add(ball(.225, M(0x3a3f4a), 0, .07, -.01, [1, .62, 1]), ball(.17, M(0x3a3f4a), 0, .08, .17, [1, .16, .8])); else h.add(c, pom); h.position.y = .86; g.add(h);
  const arm = [-1, 1].map(s => { const a = rod(.085, coat), p = ball(.095, skin); g.add(a, p); return { a, p, s }; }); return { g, h, arm };
}

/* ---------- what's in the way ---------- */
// Everything that can be hit has the same bright edge, in every light. It is the one rule worth learning.
const EDGE = new THREE.MeshBasicMaterial({ color: 0xffdf94, toneMapped: false });
const mat = { edge: EDGE, rail: M(0xe6d8be, { roughness: .6 }), cable: M(0x6f685f), brass: M(0xd6a955, { metalness: .8, roughness: .3 }), iron: M(0x1c1e23, { roughness: .5, metalness: .4 }), leaf: M(0x4b6b3a), bloom: [0xd6342e, 0xe85d4a, 0xf0a7a0].map(c => M(c, { roughness: .7 })), pot: M(0xb9613d), lineM: M(0xf3ead9), must: M(0xdc9f35, { roughness: .6 }), wood: M(0x7a5236), stone: M(0xf0e0c8, { roughness: .9 }), shut: [0x2f5d62, 0x8c3a2e, 0x3d5232, 0x3c4a73].map(c => M(c, { roughness: .6 })), glow: M(0x2b1b10, { emissive: 0xffb25e, emissiveIntensity: 0 }), water: 0xbcd6ea };
const cloth = (w, h, draw) => { const t = canvas(w, h, (g, W, H) => { g.clearRect(0, 0, W, H); draw(g, W, H); }); return new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, roughness: .95, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .22 }); };
const shade = (g, W, H) => { g.globalCompositeOperation = "source-atop"; for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? "rgba(90,80,120,.09)" : "rgba(255,255,255,.14)"; g.fillRect(i * W / 7, 0, W / 9, H); } g.globalCompositeOperation = "source-over"; };
let wash; const laundry = () => wash ||= [
  cloth(160, 176, (g, W, H) => { g.fillStyle = "#fbf7ee"; g.beginPath(); g.moveTo(44, 0); g.lineTo(116, 0); g.lineTo(158, 40); g.lineTo(140, 74); g.lineTo(118, 58); g.lineTo(122, H); g.lineTo(38, H); g.lineTo(42, 58); g.lineTo(20, 74); g.lineTo(2, 40); g.fill(); g.strokeStyle = "#b9b2c4"; g.lineWidth = 3; g.beginPath(); g.moveTo(80, 8); g.lineTo(80, H); g.stroke(); shade(g, W, H); }),
  cloth(160, 176, (g, W, H) => { g.fillStyle = "#9fb7d6"; g.fillRect(6, 0, W - 12, H); g.fillStyle = "#f4eee2"; for (let i = 0; i < 5; i++) g.fillRect(16 + i * 30, 0, 11, H); shade(g, W, H); }),
  cloth(160, 176, (g, W, H) => { g.fillStyle = "#e9c9bb"; g.beginPath(); g.moveTo(36, 0); g.lineTo(124, 0); g.lineTo(132, 60); g.lineTo(126, H); g.lineTo(90, H); g.lineTo(80, 76); g.lineTo(70, H); g.lineTo(34, H); g.lineTo(28, 60); g.fill(); shade(g, W, H); }),
  cloth(160, 176, (g, W, H) => { g.fillStyle = "#f6f1e6"; g.fillRect(2, 0, W - 4, H - 6); shade(g, W, H); }),
  cloth(160, 176, (g, W, H) => { g.fillStyle = "#c9574a"; g.beginPath(); g.moveTo(54, 0); g.lineTo(106, 0); g.lineTo(104, 50); g.lineTo(146, H); g.lineTo(14, H); g.lineTo(56, 50); g.fill(); shade(g, W, H); }),
];
export const nightshirt = () => { const q = new THREE.PlaneGeometry(1.5, 1.7, 2, 12), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const v = .85 - p.getY(i); p.setXYZ(i, p.getX(i) + (v > .7 ? (p.getX(i)) * .06 : 0), v < .7 ? .56 + Math.sin(v * 5) * .008 : .56 - (v - .7) * .97, v < .7 ? .8 + v * .62 : 1.235 + (v - .7) * .1 + Math.sin(p.getX(i) * 5) * .03); } q.computeVertexNormals(); const m = new THREE.Mesh(q, laundry()[0]); m.castShadow = true; return m; };
// at the concert somebody has hung it up to dry on the lid
export const hungUp = () => { const q = new THREE.PlaneGeometry(1.15, 1.26, 6, 8).translate(0, -.63, 0), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 7) * .025 * -p.getY(i)); q.computeVertexNormals(); const m = new THREE.Mesh(q, laundry()[0]); m.castShadow = true; m.rotation.y = Math.PI / 2; m.position.set(.5, 2.36, .32); return m; };
const stripes = c => canvas(128, 64, g => { g.fillStyle = "#f7eddb"; g.fillRect(0, 0, 128, 64); g.fillStyle = c; g.fillRect(0, 0, 64, 64); }, { tile: true });
let awn; const canvasOf = i => (awn ||= ["#1f5a4c", "#a63528", "#2c4a7c"].map(stripes))[i % 3];

export function makeRow(o) {
  if (o.kind === "pair") { const two = [-1, 1].map(side => makeRow({ ...o, kind: "bal", side, edge: -o.gap / 2, h: 1.15, i: o.i + (side > 0 ? 1 : 0) })), g = new THREE.Group(); two.forEach(t => g.add(t.g)); return { g, tick: (...a) => two.forEach(t => t.tick(...a)), hit: (e, bits) => two[e.x > 0 ? 1 : 0].hit(e, bits) }; }
  const g = new THREE.Group(), B = new Batch(), sp = new Spring(70, 4), tw = new Spring(40, 2.4), s = o.side; g.position.y = o.y;
  if (o.kind === "bal") {
    const inn = s < 0 ? o.edge : -o.edge, out = s * (HALF - .7), len = Math.abs(out - inn), cx = (out + inn) / 2, D = 3.4;
    B.box(mat.stone, len, .17, D, cx, .1, D / 2).box(mat.stone, len + .08, .07, D + .1, cx, .2, D / 2); for (let x = Math.min(inn, out) + .5; x < Math.max(inn, out); x += 1.75) B.box(mat.stone, .26, .5, 1.5, x, -.22, .72).box(mat.stone, .22, .24, .7, x, -.1, 1.75);
    const rail = new Batch(); B.box(mat.edge, len + .1, .13, .05, cx, .17, D + .07).box(mat.edge, .05, .13, D + .1, inn - s * .06, .17, D / 2 + .05).box(mat.edge, .09, 1.02, .09, inn + s * .03, .66, D - .04); rail.box(mat.edge, len, .08, .09, cx, 1.12, D - .06).box(mat.rail, len, .04, .05, cx, .34, D - .06).box(mat.edge, .09, .07, D, inn - s * -.05, 1.1, D / 2).box(mat.rail, .05, .04, D, inn + s * .05, .34, D / 2);
    for (let x = .05; x < Math.min(len, 9); x += .19) rail.box(mat.rail, .032, .8, .032, inn + s * x, .7, D - .06); for (let z = .1; z < D; z += .22) rail.box(mat.rail, .032, .8, .032, inn + s * .05, .7, z); for (let x = .3; x < Math.min(len, 9); x += .76) rail.add(mat.rail, new THREE.TorusGeometry(.13, .018, 6, 14), inn + s * x, .72, D - .04);
    const r = new THREE.Group(); rail.into(r); g.add(r); const lf = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat.leaf, 110), bl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat.bloom[o.i % 3], 90); lf.castShadow = bl.castShadow = true; lf.frustumCulled = bl.frustumCulled = false;
    const boxes = [.95, 2.75, 4.55]; for (const x of boxes) B.box(mat.pot, 1.35, .24, .3, inn + s * x, 1.0, D + .1); const H = new THREE.Object3D(), rnd = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < 110; i++) { const x = inn + s * boxes[i % 3] + rnd(-.66, .66); H.position.set(x, rnd(1.1, 1.26) - (i % 4 === 0 ? .18 : 0), D + .1 + rnd(-.14, .2)); H.scale.setScalar(rnd(.06, .12)); H.updateMatrix(); lf.setMatrixAt(i, H.matrix); } for (let i = 0; i < 90; i++) { const x = inn + s * boxes[i % 3] + rnd(-.68, .68); H.position.set(x, rnd(1.16, 1.4) - (i % 5 === 0 ? .22 : 0), D + .12 + rnd(-.1, .24)); H.scale.setScalar(rnd(.045, .085)); H.updateMatrix(); bl.setMatrixAt(i, H.matrix); }
    r.add(lf, bl); B.into(g); return { g, tick(t, dt) { r.rotation.z = sp.step(dt) * .012; r.position.y = tw.step(dt) * .03; }, hit(e, bits) { sp.v += 30; tw.v -= 26; for (let i = 0; i < 26; i++) bits.add({ p: [e.x + (Math.random() - .5), e.y + .2, 3.5], v: [(Math.random() - .5) * 7, 2 + Math.random() * 6, 1 + Math.random() * 4], size: [.11, .04, .11], color: [0xd6342e, 0xe85d4a, 0x4b6b3a][i % 3], g: 9, drag: 1.1, life: 3 }); for (let i = 0; i < 7; i++) bits.add({ p: [e.x, e.y, 3.4], v: [(Math.random() - .5) * 6, 1 + Math.random() * 5, 2 + Math.random() * 3], size: [.2, .14, .05], color: 0xb9613d }); } };
  }
  if (o.kind === "awn") {
    const inn = s < 0 ? o.edge : -o.edge, out = s * (HALF - .7), len = Math.abs(out - inn), cx = (out + inn) / 2, D = 3.3, q = new THREE.PlaneGeometry(len, 1, Math.ceil(len * 2), 8), p = q.attributes.position, uv = q.attributes.uv, piv = new THREE.Group(), tex = canvasOf(o.i), m = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: .95 });
    for (let i = 0; i < p.count; i++) { const v = .5 - p.getY(i), x = p.getX(i); uv.setXY(i, x / 1.1, v); p.setXYZ(i, x + cx, -.56 * v - .05 * Math.sin(v * Math.PI), v * D); } q.computeVertexNormals(); const top = new THREE.Mesh(q, m); top.castShadow = top.receiveShadow = true;
    const n = Math.round(len / .55), vg = new THREE.BufferGeometry(), a = [], u = [], ix = []; for (let i = 0; i <= n * 6; i++) { const x = -len / 2 + i / (n * 6) * len, d = .17 + .09 * Math.abs(Math.sin(i / 6 * Math.PI)); a.push(x + cx, -.56, D, x + cx, -.56 - d, D + .02); u.push(x / 1.1, 0, x / 1.1, 1); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } } vg.setAttribute("position", new THREE.Float32BufferAttribute(a, 3)); vg.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); vg.setIndex(ix); vg.computeVertexNormals(); const val = new THREE.Mesh(vg, m); val.castShadow = true;
    const end = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([V(inn, 0, 0), V(inn, -.56, D), V(inn, -.56, 0)]), m); end.geometry.computeVertexNormals(); end.geometry.setAttribute("uv", new THREE.Float32BufferAttribute([.1, 0, .2, 1, .1, 1], 2)); piv.add(top, val, end, stretch(rod(.055, mat.edge), V(inn, -.02, 0), V(inn, -.56, D)), stretch(rod(.055, mat.edge), V(inn, -.56, D + .03), V(out, -.56, D + .03))); piv.position.y = .8; g.add(piv);
    return { g, tick(t, dt, d) { piv.rotation.x = Math.sin(t * 1.9 + o.i) * .008 + clamp(sp.step(dt), -.05, .5); }, hit(e, bits) { sp.v += 5; for (let i = 0; i < 8; i++) bits.add({ p: [e.x, e.y, 3.2], v: [(Math.random() - .5) * 5, 2 + Math.random() * 4, 1 + Math.random() * 3], size: [.22, .015, .16], color: i % 2 ? 0xf7eddb : 0xa63528, g: 7, drag: 1.4, life: 3 }); } };
  }
  if (o.kind === "win") {
    g.position.x = o.x; const sh = mat.shut[o.i % 4], glow = mat.glow.clone(), DZ = 1.5;
    B.box(mat.stone, 2.5, .5, DZ + .2, 0, -.3, DZ / 2).box(mat.stone, 2.3, .3, DZ * .7, 0, -.66, DZ * .35).box(mat.stone, 1.6, .3, DZ * .4, 0, -.92, DZ * .2).box(mat.stone, .28, 1.62, DZ, -1.1, .74, DZ / 2).box(mat.stone, .28, 1.62, DZ, 1.1, .74, DZ / 2).box(mat.stone, 2.6, .24, DZ + .2, 0, 1.66, DZ / 2).box(mat.stone, 2.2, .2, DZ * .8, 0, 1.86, DZ * .4); for (const y of [-.52, 1.75]) B.box(mat.edge, 2.64, .09, .05, 0, y, DZ + .24); for (const k of [-1, 1]) B.box(mat.edge, .09, 2.3, .05, k * 1.29, .61, DZ + .12); B.into(g);
    const back = box(1.95, 1.5, .05, glow, 0, .76, .5); back.castShadow = false; g.add(back); const wing = [-1, 1].map(k => { const h = new THREE.Group(), b = new Batch(); b.box(sh, .93, 1.48, .06, -k * .465, .75, 0); for (const y of [.42, 1.08]) b.box(sh, .68, .5, .03, -k * .465, y, .045); b.box(mat.edge, .08, 1.52, .11, -k * .93, .75, 0).box(mat.edge, .93, .07, .11, -k * .465, 1.49, 0).box(mat.edge, .93, .07, .11, -k * .465, .02, 0); b.into(h); h.position.set(k * .96, 0, DZ + .04); g.add(h); return { h, k }; });
    const who = neighbour(o.i + (o.x > 0 ? 1 : 0)); g.add(who.g); const lean = new Spring(60, 11);
    return { g, tick(t, dt, d) {
      const q = d.rows[o.i], a = q.open, l = lean.step(dt, q.hit ? 0 : a); glow.emissiveIntensity += ((q.since >= 0 && q.lit ? 1.05 : 0) - glow.emissiveIntensity) * Math.min(1, dt * 9); wing.forEach(w => { w.h.rotation.y = w.k * (q.hit ? 1.9 : a * 1.85); w.h.rotation.z = q.hit ? w.k * -.16 : 0; });
      who.g.visible = l > .03; who.g.position.set(0, .28, .55 + l * 1.35); who.g.rotation.x = l * .32; who.h.rotation.x = -.5 * l; who.h.rotation.z = Math.sin(t * 9) * .06; who.arm.forEach(r => { const f = V(r.s * (.3 + l * .62), .36 + Math.sin(t * 9 + r.s) * .05, .2 + l * .5); stretch(r.a, V(r.s * .32, .36, 0), f); r.p.position.copy(f); });
    }, hit(e, bits) { for (let i = 0; i < 22; i++) bits.add({ p: [o.x + (Math.random() - .5) * 1.8, e.y + (Math.random() - .5), 2.6], v: [(Math.random() - .5) * 8, 1 + Math.random() * 6, 1 + Math.random() * 4], size: [.07, .34, .05], color: sh.color.getHex() }); } };
  }
  if (o.kind === "crd") {
    const c = new THREE.Group(); B.box(mat.must, 2.5, .13, 1.5, 0, .07, 2.5).box(mat.must, 2.5, .2, .06, 0, .2, 3.24).box(mat.edge, 2.6, .1, .05, 0, .05, 3.3).box(mat.edge, 2.5, .08, .08, 0, 1.1, 3.22).box(mat.rail, 2.5, .05, .05, 0, .66, 3.22).box(mat.iron, 2.5, .06, .06, 0, 1.1, 1.78); for (const x of [-1.22, 1.22]) for (const z of [1.78, 3.22]) B.box(z > 3 ? mat.edge : mat.iron, .08, 1.1, .08, x, .58, z); for (const x of [-1.22, 1.22]) B.box(mat.iron, .06, .06, 1.5, x, 1.1, 2.5); B.into(c);
    for (const x of [-1.18, 1.18]) c.add(stretch(rod(.024, mat.cable), V(x, 1.1, 2.5), V(x, 46, 2.5))); const who = neighbour(o.i + 4, true); who.g.position.set(-.3, .55, 2.45); who.g.scale.setScalar(.95); c.add(who.g); const pail = lathe([[.13, 0], [.19, .3], [.2, .34]], M(0x8fa3b4, { metalness: .6, roughness: .35 }), 18); pail.position.set(.8, .14, 2.6); c.add(pail); g.add(c);
    return { g, tick(t, dt, d) { const x = cradle(o, d.t), w = 2 * Math.PI / o.period, v = Math.cos(d.t * w + o.phase); c.position.x = x; c.rotation.z = v * .03 + sp.step(dt) * .02; who.g.rotation.z = -v * .08; who.arm.forEach(r => { const f = r.s > 0 ? V(.62, .5 + Math.sin(t * 5) * .22, .25) : V(-.42, .1, .3); stretch(r.a, V(r.s * .32, .38, 0), f); r.p.position.copy(f); }); }, hit(e, bits) { sp.v += 60 * (e.where > 0 ? 1 : -1); pail.visible = false; for (let i = 0; i < 26; i++) bits.add({ p: [e.x, e.y, 3], v: [(Math.random() - .5) * 8, 3 + Math.random() * 6, 1 + Math.random() * 4], size: [.07, .07, .07], color: mat.water, life: 1.6 }); } };
  }
  if (o.kind === "flg") {
    // a big banner on a pole that the wind swings from one side to the other
    const pole = new THREE.Group(), L = o.reach, H = o.h, q = new THREE.PlaneGeometry(L - .25, H, 14, 5), p = q.attributes.position, base = Float32Array.from(p.array), col = ["#a3222f", "#1f4f77", "#c98a2b"][o.i % 3], tex = canvas(256, 104, (c, W, D) => { c.fillStyle = col; c.fillRect(0, 0, W, D); c.fillStyle = "#f7eddb"; c.fillRect(0, D * .36, W, D * .28); c.fillStyle = "rgba(0,0,0,.12)"; for (let i = 0; i < 9; i++) c.fillRect(i * 30, 0, 7, D); });
    const sheet = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: .9, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .28 })); sheet.castShadow = sheet.receiveShadow = true; sheet.position.set(L / 2 + .1, H / 2, 0); pole.add(sheet, stretch(rod(.065, mat.edge), V(0, H + .06, 0), V(L + .08, H + .06, 0)), ball(.13, mat.edge, L + .1, H + .06, 0), stretch(rod(.06, mat.edge), V(0, -.1, 0), V(0, H + .06, 0)), ball(.09, mat.brass, 0, H + .55, 0)); pole.position.z = 1.5;
    B.box(mat.iron, .12, .12, 1.5, 0, H + .3, .75).box(mat.iron, .1, .1, 1.5, 0, -.2, .75).box(mat.iron, .5, 1.5, .08, 0, H * .45, .05).into(g); g.add(pole);
    return { g, tick(t, dt, d) { const a = flag(o, d.t), v = Math.cos(d.t * 2 * Math.PI / o.period + o.phase), k = sp.step(dt); pole.rotation.y = a - Math.PI / 2 + k * .01; for (let i = 0; i < p.count; i++) { const u = (base[i * 3] + L / 2) / L, w = (.06 + Math.abs(v) * .16) * u; p.setZ(i, Math.sin(u * 7 - t * 6 + base[i * 3 + 1]) * w - v * .34 * u * u * (1 - (base[i * 3 + 1] + H / 2) / H * .8)); } p.needsUpdate = true; q.computeVertexNormals(); }, hit(e, bits) { sp.v += 40 * (e.where > 0 ? 1 : -1); for (let i = 0; i < 9; i++) bits.add({ p: [e.x, e.y, 3.6], v: [(Math.random() - .5) * 5, 2 + Math.random() * 4, 1 + Math.random() * 3], size: [.2, .015, .15], color: i % 2 ? 0xf7eddb : new THREE.Color(col).getHex(), g: 7, drag: 1.4, life: 3 }); } };
  }
  // washing, with room between
  const line = [], k = laundry(), bits2 = new THREE.Group(); g.add(bits2); for (const q of [-1, 1]) {
    const x0 = q * (o.gap / 2 + .06), y = o.h; g.add(stretch(rod(.055, mat.edge), V(x0, y + .03, 0), V(x0, y + .03, 3.5)), stretch(rod(.04, mat.edge), V(x0, y, 3.4), V(x0, .05, 3.4)), stretch(rod(.035, mat.wood), V(x0, y - .8, .1), V(x0, y, 1.5)), stretch(rod(.04, mat.edge), V(x0, y, 3.34), V(q * HALF, y, 3.34)), stretch(rod(.014, mat.lineM), V(x0, y, 2.2), V(q * HALF, y, 2.2)));
    for (let i = 0; i < 9; i++) for (const z of [3.3, 2.2]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.94, o.h - .04).translate(0, -(o.h - .04) / 2, 0), k[(i * 2 + (z > 3 ? 0 : 3) + (q > 0 ? 1 : 0) + o.i) % 5]); m.castShadow = m.receiveShadow = true; m.position.set(x0 + q * (.55 + i * 1.02), y, z); bits2.add(m); line.push({ m, f: Math.random() * 6, i }); }
  }
  return { g, tick(t, dt, d) { const w = d.wind * .05; for (const l of line) { l.m.rotation.x = -.06 - w * .5 + Math.sin(t * 2.3 + l.f) * (.05 + w * .4); l.m.rotation.y = Math.sin(t * 1.7 + l.f) * .05; } }, hit(e, bits) { const q = Math.sign(e.x) || 1, l = line.find(a => Math.sign(a.m.position.x) === q && a.i === 0); if (l) l.m.visible = false; return "shirt"; } };
}

/* ---------- pigeons: they sit on the ledges until the piano comes too close ---------- */
export class Birds {
  constructor(parent, n = 14) {
    const B = new Batch(), m = M(0xffffff, { vertexColors: true, roughness: .8 }), at = (g, c, x, y, z, sx, sy, sz, rx = 0) => { g.scale(sx, sy, sz); g.rotateX(rx); B.add(m, tint(g, c), x, y, z); }, S = () => new THREE.SphereGeometry(1, 12, 9);
    at(S(), 0x8d94a6, 0, .11, 0, .085, .085, .15); at(S(), 0x5d6379, 0, .2, .12, .05, .055, .055); at(new THREE.ConeGeometry(.016, .05, 6), 0xd9a441, 0, .195, .185, 1, 1, 1, Math.PI / 2); at(new THREE.BoxGeometry(1, 1, 1), 0x6b7186, 0, .1, -.2, .09, .02, .16, .12);
    const g = new THREE.Group(); B.into(g); this.body = new THREE.InstancedMesh(g.children[0].geometry, m, n);
    const wing = s => { const w = new THREE.BufferGeometry(); w.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, .1, 0, 0, -.1, s * .3, .01, -.1, 0, 0, .1, s * .3, .01, -.1, s * .24, .01, .05], 3)); w.computeVertexNormals(); return new THREE.InstancedMesh(w, M(0xa3a9b9, { side: THREE.DoubleSide, roughness: .8 }), n); };
    this.w = [wing(-1), wing(1)]; this.all = [this.body, ...this.w]; this.all.forEach(q => { q.frustumCulled = false; q.castShadow = true; parent.add(q); }); this.n = n; this.a = [];
  }
  settle(seed) { const r = rng(seed ^ 77); this.a = Array.from({ length: this.n }, (_, i) => { const f = 1 + Math.floor(r() * (FLOORS - 2)), c = Math.floor(r() * 3) - 1, run = i % 3; const last = this.last || [0, 9]; const [C, F] = run && i ? last : [c, f]; this.last = [C, F]; return { x: C * 3.5 - .6 + run * .46 + r() * .12, y: GROUND + F * FLOOR + .605, z: .3, a: (r() - .5) * 2.4, f: r() * 6, s: .95 + r() * .2, fly: 0, wait: 0 }; }); }
  // true when somebody has just been disturbed, so there can be a flutter to hear
  step(dt, t, px, py, scare) {
    const H = new THREE.Object3D(); let off = false;
    this.a.forEach((b, i) => {
      if (!b.fly && !b.wait && (Math.hypot(b.x - px, (b.y - py) * .8) < 3.1 || scare && Math.abs(b.y - py) < 7)) { b.wait = .01 + Math.random() * .22; off = true; } if (b.wait) { b.wait -= dt; if (b.wait <= 0) { b.wait = 0; b.fly = .001; const s = Math.sign(b.x - px) || 1; b.v = [s * (2.5 + Math.random() * 3.5), 3.4 + Math.random() * 2.4, 3 + Math.random() * 3.5]; } }
      let flap = 0; if (b.fly) { b.fly += dt; b.v[1] += (Math.sin(b.fly * 2.1 + b.f) * 3 + .5) * dt; b.v[0] += Math.cos(b.fly * 1.3 + b.f) * 2 * dt; b.x += b.v[0] * dt; b.y += b.v[1] * dt; b.z += b.v[2] * dt; flap = Math.sin(b.fly * 42 + b.f) * 1.05; b.a = Math.atan2(b.v[0], b.v[2]); }
      const s = b.fly > 5 ? 0 : b.s * 1.25, bobs = b.fly ? 0 : Math.max(0, Math.sin(t * 1.3 + b.f * 5) - .93) * 4; H.position.set(b.x, b.y, b.z); H.rotation.set(b.fly ? -.25 : bobs * .5, b.a + (b.fly ? 0 : Math.round(Math.sin(t * .4 + b.f)) * .3), 0); H.scale.setScalar(s); H.updateMatrix(); this.body.setMatrixAt(i, H.matrix);
      this.w.forEach((w, k) => { const side = k ? 1 : -1; H.position.y = b.y + .15 * s; H.rotation.z = b.fly ? flap * side : -side * 1.42; H.scale.setScalar(b.fly ? s : s * .62); H.updateMatrix(); w.setMatrixAt(i, H.matrix); }); H.rotation.z = 0;
    }); this.all.forEach(q => { q.instanceMatrix.needsUpdate = true; }); return off;
  }
}

/* ---------- the people who come out to listen: one for every day of your streak ---------- */
const WEAR = [[0x37475e, 0x22272f], [0x7a5a3c, 0x3a2a20], [0x5b4964, 0xd9c7a2], [0x2f5148, 0x1f2a2a], [0x8a3b36, 0x2a2328], [0x6e7177, 0x3c4049], [0xa98a55, 0x4b3a2c], [0x2c3350, 0x8c2f38], [0x4f6b72, 0xe6dccb], [0x6b3f4f, 0x2b2530], [0x45523a, 0x2c2a22], [0x9c7f74, 0x4a3b45]];
export class Crowd {
  constructor(parent) {
    const m = M(0xffffff, { vertexColors: true, roughness: .78 }), skins = [0xf0cbb0, 0xb97f5c, 0xe9bd9c, 0x8a5a40, 0xd9a383]; this.p = WEAR.map(([coat, hat], i) => {
      const g = new THREE.Group(), h = new THREE.Group(), A = new Batch(), B = new Batch(), skin = skins[i % 5], lady = i % 3 === 1, S = (r, c, x, y, z, a = 1, b = 1, d = 1) => { const q = new THREE.SphereGeometry(r, 16, 12); q.scale(a, b, d); return [m, tint(q, c), x, y, z]; };
      A.add(m, tint(turned(lady ? [[0, .01], [.52, .01], [.53, .06], [.43, .7], [.3, 1.3], [.21, 1.72], [.25, 2.02], [.25, 2.16], [.14, 2.32], [.07, 2.4]] : [[0, .01], [.3, .01], [.31, .05], [.29, .7], [.33, 1.2], [.31, 1.7], [.36, 2.05], [.32, 2.24], [.16, 2.36], [.08, 2.42]], 20), coat)); for (const s of [-1, 1]) A.add(m, tint(new THREE.CylinderGeometry(.075, .06, .82, 8), coat), s * (lady ? .29 : .38), 1.78, -.05, .12, 0, s * .1).add(...S(.062, skin, s * (lady ? .33 : .42), 1.36, -.1));
      B.add(...S(.165, skin, 0, 0, 0, .93, 1.14, 1)).add(...S(.034, skin, 0, -.01, -.165)); if (lady) B.add(...S(.18, [0x3b2118, 0x8a5a2c, 0x1d1a1c, 0xb9a48c][i % 4], 0, .045, .035, .97, 1.04, .98)).add(m, tint(new THREE.CylinderGeometry(.27, .3, .03, 20), hat), 0, .13, .01, .1).add(...S(.17, hat, 0, .16, .02, 1, .7, 1)); else B.add(...S(.172, 0x3a2a20, 0, .02, .03, .97, 1, .95)).add(m, tint(new THREE.CylinderGeometry(.28, .28, .025, 20), hat), 0, .1, 0).add(m, tint(new THREE.CylinderGeometry(.165, .175, i % 2 ? .2 : .32, 18), hat), 0, i % 2 ? .2 : .26, 0);
      A.into(g); B.into(h); h.position.y = lady ? 2.58 : 2.6; g.add(h); g.scale.setScalar(.8 + (i * 7 % 5) * .022); g.visible = false; parent.add(g); return { g, h, f: i * 1.7 };
    });
  }
  // in a loose half circle on the far side of the piano
  gather(n, x, z) { this.p.forEach((p, i) => { p.g.visible = i < n; const a = [.16, -.42, .62, -.9, 1.02, -.12, .38, -.66, .84, 1.24, -1.14, .02][i], d = 4.4 + (i * 5 % 4) * .55 + (i > 5 ? 1.5 : 0); p.x = x - Math.cos(a) * d; p.z = Math.max(1, z + .6 + Math.sin(a) * d); p.g.position.set(p.x, 0, p.z); p.a = Math.atan2(-(x - p.x), -(z + .5 - p.z)); p.g.rotation.y = p.a; }); }
  step(dt, t, { flinch = 0, clap = 0, sway = 0 }) { this.p.forEach((p, i) => { if (!p.g.visible) return; p.h.rotation.set(-flinch * .16 + Math.sin(t * .7 + p.f) * .03, Math.sin(t * .5 + p.f * 2) * .08 + flinch * (i % 2 ? .3 : -.2), Math.sin(t * .6 + p.f) * .03); p.g.rotation.z = sway * .5 * (i % 2 ? 1 : -1) + flinch * .03 * (i % 2 ? 1 : -1); p.g.position.y = clap * Math.abs(Math.sin(t * 8 + p.f)) * .1; }); }
}
