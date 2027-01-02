// A Piano für Elise: the street. One tall house front, different every day, and the view down the road for the concert.
import * as THREE from "./lib/three.js?v=18";
import { Batch, M, box, put, canvas, lathe, scrap, V } from "./kit.js?v=18";
import { GROUND, FLOOR, FLOORS, TOP, PIVOT, rng, clamp } from "./core.js?v=18";

export const Z = 3.9, HALF = 12.25; // the piano hangs this far out from the wall

// The light, one for each day of the week. dark: the colour behind white words. share: how many windows are lit.
export const LOOKS = [
  { name: "morning", sky: [0xffe3cf, 0xc3cfe8, 0x6c93cf, 0xffc9a0], sun: [0xffe7cf, 2.9, -.52, .46, .72], hemi: [0xc3d6ff, 0xa48c80, 1.25], rim: [0xffc08f, 1.6], quiet: [.66, .62, .66], expose: .92, lit: .42, share: .16, lamp: .12, haze: 0xd9b7bb, dark: "44, 48, 88" },
  { name: "noon", sky: [0xe9f3ff, 0x9fcaf2, 0x2f74c8, 0xfff1d0], sun: [0xfff3e0, 3.5, -.3, .72, .62], hemi: [0xbfdcff, 0xb29a84, 1.3], rim: [0xfff0d6, 1.3], quiet: [.66, .68, .72], expose: .86, lit: .2, share: .06, lamp: 0, haze: 0xb9cfe4, dark: "22, 52, 98" },
  { name: "afternoon", sky: [0xfff0d6, 0xa9cde9, 0x3f7fc4, 0xffdca0], sun: [0xffe4b8, 3.5, -.58, .46, .67], hemi: [0xb9d3f5, 0xb08f72, 1.2], rim: [0xffc98a, 2.2], quiet: [.68, .64, .62], expose: .88, lit: .3, share: .1, lamp: 0, haze: 0xd8c6b4, dark: "40, 46, 78" },
  { name: "rain", sky: [0xb4bcc8, 0x8893a3, 0x5a6678, 0xc9ced6], sun: [0xdbe6f5, 1.25, -.3, .7, .65], hemi: [0xc2cfe0, 0x76717c, 1.75], rim: [0xffb878, 1.5], quiet: [.62, .65, .7], expose: .86, lit: .8, share: .46, lamp: .5, haze: 0x98a1b0, dark: "28, 34, 50", rain: true },
  { name: "dusk", sky: [0xffc08f, 0xc793a6, 0x33406f, 0xff9a55], sun: [0xffd9ae, 3.1, -.42, .5, .76], hemi: [0x9db2e6, 0x8a5f4c, 1.15], rim: [0xff9d5c, 3], quiet: [.72, .63, .61], expose: .92, lit: .85, share: .32, lamp: .5, haze: 0xd58d78, dark: "24, 16, 32" },
  { name: "gold", sky: [0xffbe83, 0xe58d77, 0x5a5b93, 0xff9440], sun: [0xffc37c, 3.5, -.66, .36, .66], hemi: [0xb9b0d8, 0x9a6444, 1.05], rim: [0xffa24a, 3.4], quiet: [.74, .62, .56], expose: .9, lit: .7, share: .24, lamp: .35, haze: 0xe79f6c, dark: "44, 22, 30" },
  { name: "night", sky: [0x4d4778, 0x262d5e, 0x0b1032, 0x7a6bb0], sun: [0xa9c1ff, 1.5, .4, .62, .68], hemi: [0x5d70c4, 0x2c2738, .85], rim: [0x7e92e6, .9], quiet: [.39, .43, .62], expose: 1.0, lit: 1.15, share: .44, lamp: .8, haze: 0x23234a, houses: .42, dark: "9, 10, 28", stars: true },
];

const HOUSES = [ // stone, pattern, shutters, doors and shop, blinds
  [0xe8d6bd, "ashlar", 0x7f9a98, 0x1f3d38], [0xc9826a, "brick", 0xe9dfcd, 0x22303f], [0xe3b7a4, "plain", 0x5f7f74, 0x47262a], [0xd7cfbd, "ashlar", 0, 0x21384a], [0xe2c07f, "plain", 0x4f7379, 0x3a2a22],
  [0xb9785f, "brick", 0, 0x2b3b33], [0xcfd3d6, "ashlar", 0x6b7f95, 0x4a1f28], [0xbccab9, "plain", 0xf0e6d4, 0x2e3a46], [0xe6cdbd, "ashlar", 0x8d5f55, 0x25413f],
];
const SHOPS = ["MUSIKHAUS", "BÄCKEREI", "BLUMEN", "BÜCHER", "UHREN", "HÜTE", "CAFÉ"];

const r = rng(11), noise = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < .5 ? "60,40,20" : "255,250,240"},${r() * a})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } };
const rr = (g, x, y, w, h, q) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, q); else g.rect(x, y, w, h); g.fill(); };

export function makeSky() {
  const u = { lo: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hi: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sun: { value: V(-1, .1, .02).normalize() } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(190, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: u,
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 d; uniform vec3 lo, mid, hi, glow, sun;
      void main(){ vec3 n = normalize(d); float h = clamp(n.y, 0., 1.); vec3 c = mix(lo, mid, smoothstep(.05, .42, h)); c = mix(c, hi, smoothstep(.3, .9, h));
      float s = max(dot(n, sun), 0.); c += glow * (pow(s, 5.) * .17 + pow(s, 40.) * .24); gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
      }`,
  })); m.renderOrder = -10; m.frustumCulled = false; m.set = l => { ["lo", "mid", "hi", "glow"].forEach((k, i) => u[k].value.set(l.sky[i])); }; return m;
}

// what shiny things reflect
function makeEnv(renderer, l) {
  const s = new THREE.Scene(), p = new THREE.PMREMGenerator(renderer), sky = makeSky(); sky.set(l); s.add(sky);
  const g = new THREE.Mesh(new THREE.CircleGeometry(100, 24), new THREE.MeshBasicMaterial({ color: 0x4a3f48 })); g.rotation.x = -Math.PI / 2; g.position.y = -6; s.add(g);
  const k = l.stars ? 2.4 : l.rain ? 3 : 5, card = (w, h, c, x, y, z) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); q.position.set(x, y, z); q.lookAt(0, 0, 0); s.add(q); };
  card(34, 12, 0xffe3c0, -30, 26, 34); card(10, 30, 0xfff1de, 46, 14, 20); card(30, 5, 0xffb27a, -46, 4, 0);
  const t = p.fromScene(s, .025); p.dispose(); scrap(s); return t;
}

// pictures used again and again, drawn once
let T; const textures = () => T ||= {
  ashlar: canvas(512, 512, (g, W, H) => { g.fillStyle = "#b9ab9a"; g.fillRect(0, 0, W, H); for (let y = 0; y < 4; y++) for (let x = -1; x < 2; x++) { const q = 236 + r() * 19; g.fillStyle = `rgb(${q},${q - 2},${q - 5})`; g.fillRect(x * 256 + (y % 2) * 128 + 1.5, y * 128 + 1.5, 253, 125); } noise(g, W, H, 2600, .07); }, { tile: true }),
  brick: canvas(512, 512, (g, W, H) => { g.fillStyle = "#e6d9cc"; g.fillRect(0, 0, W, H); for (let y = 0; y < 16; y++) for (let x = -1; x < 6; x++) { const q = 205 + r() * 50; g.fillStyle = `rgb(${q},${q - 6},${q - 10})`; g.fillRect(x * 102.4 + (y % 2) * 51.2 + 2, y * 32 + 2, 98.4, 28); } noise(g, W, H, 3200, .09); }, { tile: true }),
  plain: canvas(512, 512, (g, W, H) => { g.fillStyle = "#f6f1ea"; g.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${r() < .5 ? "120,90,60" : "255,255,255"},.035)`; g.beginPath(); g.ellipse(r() * W, r() * H, 30 + r() * 80, 20 + r() * 50, r() * 3, 0, 7); g.fill(); } noise(g, W, H, 4200, .07); }, { tile: true }),
  curtains: canvas(128, 176, (g, W, H) => {
    const q = g.createRadialGradient(64, 60, 8, 64, 80, 120); q.addColorStop(0, "#fff2cf"); q.addColorStop(.5, "#ffc27a"); q.addColorStop(1, "#b8643a"); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (const s of [0, 1]) { g.fillStyle = "rgba(120,52,30,.6)"; g.beginPath(); const x = s * W, d = s ? -1 : 1; g.moveTo(x, 0); g.lineTo(x + d * 46, 0); g.quadraticCurveTo(x + d * 42, 90, x + d * 14, 118); g.lineTo(x + d * 20, H); g.lineTo(x, H); g.fill(); }
  }),
  slats: canvas(64, 256, (g, W, H) => { g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); for (let y = 14; y < H - 12; y += 11) { if (Math.abs(y - 128) < 9) continue; g.fillStyle = "rgba(0,0,0,.34)"; g.fillRect(8, y, W - 16, 4); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(8, y + 4, W - 16, 2); } }),
  slabs: canvas(512, 512, (g, W, H) => { g.fillStyle = "#8b8088"; g.fillRect(0, 0, W, H); for (let y = 0; y < 4; y++) for (let x = -1; x < 4; x++) { const q = 205 + r() * 40; g.fillStyle = `rgb(${q},${q - 4},${q - 8})`; rr(g, x * 128 + (y % 2) * 64 + 2, y * 128 + 2, 124, 124, 5); } noise(g, W, H, 3000, .09); }, { tile: true }),
  cobbles: canvas(512, 512, (g, W, H) => { g.fillStyle = "#4b444e"; g.fillRect(0, 0, W, H); for (let y = 0; y < 16; y++) for (let x = -1; x < 13; x++) { const q = 150 + r() * 80; g.fillStyle = `rgb(${q},${q - 3},${q + 4})`; rr(g, x * 42.7 + (y % 2) * 21 + 3, y * 32 + 3, 37, 27, 9); } noise(g, W, H, 2400, .1); }, { tile: true }),
  far: canvas(256, 256, (g, W, H) => { g.fillStyle = "#cfc0b4"; g.fillRect(0, 0, W, H); for (let y = 0; y < 2; y++) { g.fillStyle = "#e6d8c8"; g.fillRect(0, y * 128, W, 7); for (let x = 0; x < 2; x++) { g.fillStyle = "#efe3d4"; g.fillRect(x * 128 + 31, y * 128 + 22, 66, 92); g.fillStyle = "#39465c"; g.fillRect(x * 128 + 38, y * 128 + 30, 52, 78); } } }, { tile: true }),
  farLit: canvas(1024, 1024, (g, W, H) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (r() < .34) { g.fillStyle = r() < .5 ? "#ffb765" : "#e08a45"; g.fillRect(x * 128 + 38, y * 128 + 30, 52, 78); } }, { tile: true }),
  rug: canvas(512, 448, (g, W, H) => {
    g.fillStyle = "#7c1d26"; g.fillRect(0, 0, W, H); const f = (c, i, w) => { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(i, i, W - i * 2, H - i * 2); }; f("#e8d2a6", 12, 6); f("#1f2c46", 32, 26); f("#e8d2a6", 52, 4);
    g.fillStyle = "#e8d2a6"; for (let i = 0; i < 24; i++) { const a = 20 + i * 20.5; for (const [x, y] of [[a, 32], [a, H - 32]]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } } g.save(); g.translate(W / 2, H / 2); for (let k = 3; k > 0; k--) { g.fillStyle = ["#e8d2a6", "#1f2c46", "#b2483b"][k - 1]; g.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2, q = (40 + k * 34) * (1 + .16 * Math.cos(a * 8)); g.lineTo(Math.cos(a) * q * 1.15, Math.sin(a) * q * .9); } g.fill(); } g.restore(); noise(g, W, H, 2600, .08);
  }),
  halo: canvas(128, 128, g => { const q = g.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, "rgba(255,226,170,.95)"); q.addColorStop(.16, "rgba(255,190,110,.5)"); q.addColorStop(.5, "rgba(255,160,80,.12)"); q.addColorStop(1, "rgba(255,150,70,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }),
};

// what stands in each shop's window, as dark shapes against the light
const GOODS = [
  (g, x) => { const h = 54 + r() * 20; g.beginPath(); g.ellipse(x + 14, 150, 16, 20, 0, 0, 7); g.ellipse(x + 14, 124, 11, 14, 0, 0, 7); g.fill(); g.fillRect(x + 11, 136 - h, 6, h); },
  (g, x) => { for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x + 14 + (i - 1) * 3, 158 - i * 21, 23 - i * 3, 11, 0, 0, 7); g.fill(); } },
  (g, x) => { g.beginPath(); g.moveTo(x + 2, 128); g.lineTo(x + 30, 128); g.lineTo(x + 25, 168); g.lineTo(x + 7, 168); g.fill(); for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(x + 16 + Math.cos(i * 2.4) * 15, 108 + Math.sin(i * 2.4) * 15, 9, 0, 7); g.fill(); } },
  (g, x) => { let y = 168; for (let i = 0; i < 6; i++) { const h = 9 + r() * 6, w = 32 + r() * 12; y -= h; g.fillRect(x - 4 + r() * 6, y, w, h - 1.5); } },
  (g, x) => { const s = 20 + r() * 6; g.beginPath(); g.arc(x + 15, 118, s, 0, 7); g.fill(); g.fillRect(x + 4, 118, 22, 50); g.fillStyle = "rgba(255,226,170,.9)"; g.beginPath(); g.arc(x + 15, 118, s - 5, 0, 7); g.fill(); g.fillStyle = "rgba(70,26,12,.9)"; g.fillRect(x + 14, 104, 3, 15); g.fillRect(x + 15, 117, 11, 3); g.fillStyle = "rgba(70,26,12,.75)"; },
  (g, x) => { g.fillRect(x + 12, 130, 6, 38); g.beginPath(); g.ellipse(x + 15, 130, 25, 6, 0, 0, 7); g.fill(); rr(g, x + 1, 102 + r() * 8, 28, 28, 7); },
  (g, x) => { g.beginPath(); g.moveTo(x, 138); g.lineTo(x + 28, 138); g.quadraticCurveTo(x + 26, 166, x + 14, 167); g.quadraticCurveTo(x + 2, 166, x, 138); g.fill(); g.lineWidth = 4; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(x + 31, 148, 7, -1.4, 1.5); g.stroke(); for (const k of [0, 9]) { g.beginPath(); g.moveTo(x + 9 + k, 130); g.bezierCurveTo(x + 3 + k, 118, x + 15 + k, 112, x + 8 + k, 98); g.stroke(); } },
];
const shopPic = i => canvas(256, 192, (g, W, H) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, "#ffe9bf"); q.addColorStop(.6, "#ffb765"); q.addColorStop(1, "#8a4524"); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = "rgba(70,26,12,.75)"; for (let k = 0; k < 4; k++) GOODS[i](g, 22 + k * 58); g.fillRect(0, 168, W, 24); });
const signPic = s => canvas(1024, 96, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = "#f0c877"; g.font = '600 62px "Bodoni Moda Variable", Didot, Georgia, serif'; g.textAlign = "center"; g.textBaseline = "middle"; try { g.letterSpacing = "26px"; } catch { /* older browsers */ } g.fillText(s, W / 2 + 13, H / 2 + 4); });
const plane = (w, h, tw, th) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tw, uv.getY(i) * h / th); return g; };

export function makeWorld(scene, renderer) {
  const X = textures(), root = new THREE.Group(), sky = makeSky(); scene.add(sky, root);
  const mats = {
    stone: M(0xe8d6bd, { map: X.ashlar, roughness: .96 }), trim: M(0xf3e6d2, { roughness: .9 }), frame: M(0xf6efe4, { roughness: .7 }), glass: M(0x2b3b52, { roughness: .1, metalness: .35, envMapIntensity: 1.3 }),
    lit: M(0x3a2413, { emissive: 0xffffff, emissiveMap: X.curtains, emissiveIntensity: .85, roughness: .5 }), shutter: M(0x7f9a98, { map: X.slats }), zinc: M(0x66788f, { roughness: .5, metalness: .3 }), door: M(0x1f3d38, { roughness: .42 }),
    gold: M(0xe0b25c, { metalness: .75, roughness: .32 }), iron: M(0x202227, { roughness: .55, metalness: .4 }), wood: M(0x6b4630, { roughness: .8 }), shop: M(0x3a2413, { emissive: 0xffffff, emissiveIntensity: .95, roughness: .35 }),
  };

  // During a run the wall steps back: its colours close in on one quiet tone, so whatever can be hit stands out. 0 is the street as it is, 1 is a run.
  const calm = { value: 0 }, tone = { value: new THREE.Color() }, quiet = s => { s.uniforms.calm = calm; s.uniforms.tone = tone; s.fragmentShader = "uniform float calm; uniform vec3 tone;\n" + s.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\n float gl = dot(gl_FragColor.rgb, vec3(.3, .59, .11)); gl_FragColor.rgb = mix(gl_FragColor.rgb, tone * (.72 + .5 * gl), calm * .74);"); };
  for (const k of ["stone", "trim", "frame", "glass", "lit", "shutter"]) mats[k].onBeforeCompile = quiet;

  /* ---------- the house front, built again for each address ---------- */
  let front = null, sign = null, shown = "";
  function dress(seed, look) {
    const l = LOOKS[look], q = rng(seed ^ 0x5bd1e995), H = HOUSES[Math.floor(q() * HOUSES.length)], shop = Math.floor(q() * SHOPS.length), head = Math.floor(q() * 3), id = `${seed}|${look}`; if (id === shown) return; shown = id;
    if (front) { scrap(front); root.remove(front); if (sign) sign.material.map.dispose(); mats.shop.emissiveMap?.dispose(); } front = new THREE.Group(); root.add(front);
    mats.stone.color.set(H[0]); mats.stone.map = X[H[1]]; mats.stone.needsUpdate = true; mats.shutter.color.set(H[2] || 0xffffff); { const c = new THREE.Color(H[0]), a = []; c.convertLinearToSRGB().toArray(a); const g = (a[0] + a[1] + a[2]) / 3, t = a.map((v, i) => (g + (v - g) * .8) * l.quiet[i]), m = (t[0] + t[1] + t[2]) / 3; tone.value.setRGB(...t.map(v => v * Math.min(1, .46 / m))); } // never so pale that the bright edges get lost mats.door.color.set(H[3]); mats.shop.emissiveMap = shopPic(shop); mats.shop.needsUpdate = true;
    const B = new Batch(), PL = new THREE.PlaneGeometry(1.5, 2.02), ARCH = new THREE.TorusGeometry(.82, .1, 6, 18, Math.PI), wide = H[2] ? 0 : .12;
    B.add(mats.stone, plane(HALF * 2, FLOORS * FLOOR + .5, 3.5, 3), 0, GROUND + FLOORS * FLOOR / 2 + .25, 0);
    for (let f = 0; f < FLOORS; f++) {
      const y0 = GROUND + f * FLOOR; B.box(mats.trim, HALF * 2, .1, .16, 0, y0 + .02, .08); if (f % 4 === 0 && f) B.box(mats.trim, HALF * 2, .18, .42, 0, y0 - .08, .2);
      for (let c = -3; c <= 3; c++) {
        const x = c * 3.5, y = y0 + 1.62; B.add(q() < l.share ? mats.lit : mats.glass, PL, x, y, .05);
        B.box(mats.frame, .07, 2.02, .07, x, y, .08).box(mats.frame, 1.5, .06, .07, x, y + .42, .08).box(mats.frame, 1.5, .05, .06, x, y - .35, .08);
        for (const s of [-1, 1]) { B.box(mats.trim, .15 + wide, 2.16, .2, x + s * (.82 + wide / 2), y, .1); if (H[2]) B.box(mats.shutter, .62, 2.06, .08, x + s * 1.23, y, .1); }
        if (head === 1) B.add(mats.trim, ARCH, x, y + 1.02, .12).box(mats.trim, .2, .34, .3, x, y + 1.24, .15).box(mats.trim, 1.5, .5, .1, x, y + 1.1, .06);
        else if (head === 2) B.box(mats.trim, 2.05, .13, .3, x, y + 1.1, .15).box(mats.trim, 1.16, .1, .3, x - .51, y + 1.34, .15, 0, 0, .36).box(mats.trim, 1.16, .1, .3, x + .51, y + 1.34, .15, 0, 0, -.36);
        else B.box(mats.trim, 2.05, .2, .3, x, y + 1.13, .15).box(mats.trim, .24, .3, .34, x, y + 1.16, .17);
        B.box(mats.trim, 1.95, .13, .42, x, y - 1.08, .21);
      }
    }
    // corner stones, top edge, roof
    for (const s of [-1, 1]) for (let y = GROUND; y < TOP; y += 1.5) B.box(mats.trim, .9, .7, .2, s * (HALF - .45), y + .5, .08);
    B.box(mats.trim, HALF * 2 + .8, .35, 1.1, 0, TOP + .62, .5).box(mats.trim, HALF * 2 + .5, .3, .8, 0, TOP + .32, .36); for (let x = -12; x <= 12; x += .75) B.box(mats.trim, .24, .3, .55, x, TOP + .1, .3);
    B.add(mats.zinc, new THREE.PlaneGeometry(HALF * 2, 6.6), 0, TOP + 3.9, -1.1, -.36); for (let x = -11.4; x < 12; x += 1.9) B.box(mats.zinc, .07, 6.6, .1, x, TOP + 3.9, -1.07, -.36);
    for (const c of [-2, 0, 2]) B.box(mats.trim, 2.1, 2.9, 2.4, c * 3.5, TOP + 2.2, -.9).box(mats.zinc, 2.5, .18, 2.9, c * 3.5, TOP + 3.75, -.75).add(c && !(l.share > .2) ? mats.glass : mats.lit, new THREE.PlaneGeometry(1.35, 2.1), c * 3.5, TOP + 2.2, .32);
    B.box(mats.wood, .34, .38, 7, 0, PIVOT + .5, Z - 2.7).box(mats.wood, .24, .24, 4.4, 0, PIVOT - .95, Z - 3.6, .5).box(mats.iron, .4, .1, .16, 0, PIVOT + .5, Z + .5);
    // shop
    B.box(mats.trim, HALF * 2, .34, .55, 0, GROUND - .05, .26).box(mats.door, HALF * 2, GROUND - .2, .22, 0, (GROUND - .2) / 2, .02).box(mats.door, HALF * 2, .78, .5, 0, 4.25, .2).box(mats.gold, HALF * 2 - .6, .03, .02, 0, 4.56, .46).box(mats.gold, HALF * 2 - .6, .03, .02, 0, 3.94, .46).box(mats.trim, HALF * 2, .4, .32, 0, .2, .14);
    for (let c = -2; c <= 2; c++) {
      const x = c * 4.6; if (!c) { B.add(mats.lit, new THREE.PlaneGeometry(2.1, 3.1), 0, 1.95, .15).box(mats.gold, .05, .6, .08, .14, 1.6, .2).box(mats.gold, .05, .6, .08, -.14, 1.6, .2).box(mats.door, .12, 3.2, .14, 0, 1.9, .17).box(mats.door, 2.1, .9, .1, 0, .82, .17); continue; }
      B.add(mats.shop, new THREE.PlaneGeometry(3.5, 2.7), x, 2.25, .15).box(mats.door, .09, 2.7, .12, x - .6, 2.25, .17).box(mats.door, .09, 2.7, .12, x + .6, 2.25, .17).box(mats.door, 3.5, .09, .12, x, 3, .17).box(mats.trim, 3.8, .12, .36, x, .86, .2);
    }
    B.into(front); const pic = signPic(SHOPS[shop]); sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, .6), new THREE.MeshStandardMaterial({ map: pic, transparent: true, roughness: .4, metalness: .3, emissive: 0xf0c877, emissiveMap: pic, emissiveIntensity: .25 })); sign.position.set(0, 4.25, .47); front.add(sign);
  }

  /* ---------- the ground, and the houses around ---------- */
  const flat = (w, d, tex, tw, color, x, y, z) => { const m = new THREE.Mesh(plane(w, d, tw, tw), M(color, { map: tex, roughness: .9 })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; root.add(m); return m; };
  const pave = flat(260, 8.4, X.slabs, 5, 0xc3b4a4, -40, 0, 4.2), road = flat(260, 60, X.cobbles, 4.4, 0x9a90a0, -40, -.16, 38.3); root.add(box(260, .2, .34, M(0xd8cabb), -40, -.09, 8.5));
  const rug = new THREE.Mesh(new THREE.BoxGeometry(5, .04, 4.4), M(0xffffff, { map: X.rug, roughness: 1 })); rug.position.set(0, .02, Z + .35); rug.receiveShadow = true; root.add(rug);
  const houses = [], paint = [], house = (w, h, d, x, z, color, side) => {
    const tex = X.far.clone(), lit = X.farLit.clone(), g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) { const l = Math.abs(n.getX(i)) > .5 ? d : w; uv.setXY(i, uv.getX(i) * Math.round(l / 6.4), uv.getY(i) * Math.round(h / 6.4)); } lit.repeat.set(.25, .25); tex.needsUpdate = lit.needsUpdate = true;
    const m = new THREE.Mesh(g, M(color, { map: tex, emissive: 0xffffff, emissiveMap: lit, emissiveIntensity: .8 })); m.position.set(x, h / 2, z); m.receiveShadow = true; const top = box(w + .5, .5, d + .5, mats.trim, x, h + .2, z); top.castShadow = false; side.add(m, top); houses.push(m.material); paint.push(color);
  };
  const late = new THREE.Group(); root.add(late); // only needed at the concert
  [[20, 38.4, 0xd8b9a2], [14, 32, 0xc9c0b0], [22, 44.8, 0xd3a98e], [18, 32, 0xbfb6b6], [30, 38.4, 0xc8a890]].reduce((x, [w, h, c]) => { house(w, h, 9, x - w / 2, -4.6, c, root); return x - w - .1; }, -HALF - .1);
  [[18, 32, 0xc9b8aa], [26, 44.8, 0xbfa79a]].reduce((x, [w, h, c]) => { house(w, h, 9, x + w / 2, -4.6, c, root); return x + w + .1; }, HALF + .1);
  [[18, 32, 0xb8a7a6], [22, 25.6, 0xc4ab9a], [16, 38.4, 0xab9c9f], [26, 32, 0xb9a091], [26, 25.6, 0xa8989a]].reduce((x, [w, h, c]) => { house(w, h, 9, x - w / 2, 24, c, late); return x - w - .1; }, -4);
  // a dome at the end of the road, against the light
  const haze = new THREE.MeshBasicMaterial({ color: 0xd58d78 }), dome = new THREE.Group(), dd = (g, y) => { const m = new THREE.Mesh(g, haze); m.position.y = y; dome.add(m); };
  dd(new THREE.BoxGeometry(14, 12, 30), 6); dd(new THREE.CylinderGeometry(6.4, 6.8, 7, 28), 15); dd(new THREE.SphereGeometry(6.6, 28, 16, 0, 7, 0, 1.6), 18.4); dd(new THREE.CylinderGeometry(1.1, 1.3, 3, 12), 25.6); dd(new THREE.ConeGeometry(.9, 3, 12), 28.4); dome.position.set(-150, -2, 9); late.add(dome);
  for (const z of [-7, 25]) { const m = new THREE.Mesh(new THREE.ConeGeometry(1.9, 9, 10), haze); m.position.set(-148, 20, z); const q = new THREE.Mesh(new THREE.BoxGeometry(3.4, 18, 3.4), haze); q.position.set(-148, 7, z); late.add(m, q); }

  // street lamps
  const bulb = new THREE.MeshBasicMaterial({ color: 0xffe2ad }), halo = new THREE.SpriteMaterial({ map: X.halo, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .5 });
  let close; for (const x of [-9.6, -19, -30, -43, -58, 13]) {
    const g = new THREE.Group(); if (x > 0) close = g; g.add(lathe([[.3, 0], [.28, .1], [.16, .4], [.2, .55], [.09, .8], [.075, 2.6], [.07, 4.6], [.14, 4.75], [.1, 4.85]], mats.iron, 16)); const l = new THREE.Mesh(new THREE.CylinderGeometry(.26, .17, .62, 6), bulb); l.position.y = 5.2;
    const t = put(new THREE.Mesh(new THREE.ConeGeometry(.36, .34, 6), mats.iron), 0, 5.68, 0), s = new THREE.Sprite(halo); s.scale.setScalar(3.8); s.position.y = 5.2; g.add(l, t, s); g.position.set(x, 0, 7.6); root.add(g);
  }

  // stars, and rain
  const at = (n, f) => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(f(), i * 3); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3)); return g; };
  const stars = new THREE.Points(at(420, () => { const a = r() * 6.28, y = .06 + r() * .9, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q * 180, y * 180, Math.sin(a) * q * 180]; }), new THREE.PointsMaterial({ color: 0xdfe6ff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: .85, depthWrite: false })); stars.frustumCulled = false; stars.visible = false; root.add(stars);
  const drop = canvas(32, 128, g => { const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, "rgba(225,235,250,0)"); q.addColorStop(.7, "rgba(225,235,250,.75)"); q.addColorStop(1, "rgba(225,235,250,0)"); g.fillStyle = q; g.fillRect(15, 0, 2.4, 128); });
  const RH = 34, rain = new THREE.Points(at(520, () => [(r() - .5) * 30, r() * RH, 1 + r() * 20]), new THREE.PointsMaterial({ map: drop, size: 1.5, transparent: true, opacity: .55, depthWrite: false })); rain.frustumCulled = false; rain.visible = false; scene.add(rain); const fall = Float32Array.from({ length: 520 }, () => 20 + r() * 12);

  /* ---------- light ---------- */
  const sun = new THREE.DirectionalLight(0xffd9ae, 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 16, bottom: -16, near: 2, far: 74 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 3;
  const hemi = new THREE.HemisphereLight(), rim = new THREE.DirectionalLight(), lamp = new THREE.SpotLight(0xffd49a, 0, 30, .62, .7, 1.4), dir = new THREE.Vector3(); rim.position.set(-30, 7, 4); scene.add(sun, sun.target, hemi, rim, lamp, lamp.target);
  let step = .0168, env = null, look = -1, L = LOOKS[4];
  return {
    mats, late, sky, dress,
    get look() { return L; },
    get calm() { return calm.value; }, set calm(v) { calm.value = v; },
    // the whole mood of a day
    light(i) {
      if (i === look) return; look = i; L = LOOKS[i]; sky.set(L); renderer.toneMappingExposure = L.expose; if (env) env.dispose(); env = makeEnv(renderer, L); scene.environment = env.texture;
      sun.color.set(L.sun[0]); sun.intensity = L.sun[1]; dir.set(L.sun[2], L.sun[3], L.sun[4]).normalize(); step = (32 / 2048) / Math.sqrt(1 - dir.y * dir.y); hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; rim.color.set(L.rim[0]); rim.intensity = L.rim[1] * .3;
      mats.lit.emissiveIntensity = L.lit; mats.shop.emissiveIntensity = clamp(L.lit * 1.1, .35, 1.1); houses.forEach((m, i) => { m.emissiveIntensity = L.lit * .95; m.color.set(paint[i]).multiplyScalar(L.houses || 1); }); haze.color.set(L.haze); halo.opacity = L.lamp; bulb.color.set(L.lamp > .2 ? 0xffe2ad : 0xe9e4d8); stars.visible = !!L.stars; rain.visible = !!L.rain;
      pave.material.roughness = L.rain ? .56 : .9; road.material.roughness = L.rain ? .5 : .9; pave.material.color.set(L.rain ? 0x8f8a8e : L.stars ? 0x8f8796 : 0xc3b4a4); road.material.color.set(L.rain ? 0x6b6874 : L.stars ? 0x6f6c86 : 0x9a90a0);
    },
    concert(on, x = 0) { late.visible = on; close.visible = !on; rim.intensity = L.rim[1] * (on ? 1 : .3); lamp.intensity = on ? L.lamp * (L.stars ? 300 : 190) : 0; lamp.position.set(x - 2.4, 9.4, Z + 5.2); lamp.target.position.set(x, .6, Z + .6); },
    // the shadows follow the camera, in whole steps so their edges don't crawl
    aim(y) { const q = Math.round(y / step) * step; sun.target.position.set(0, q, 1); sun.position.set(dir.x * 36, q + dir.y * 36, 1 + dir.z * 36); },
    weather(dt, y) { if (!rain.visible) return; const a = rain.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let v = a.getY(i) - fall[i] * dt; const lo = y - RH / 2; while (v < lo) v += RH; while (v > lo + RH) v -= RH; a.setY(i, v); } a.needsUpdate = true; },
  };
}
