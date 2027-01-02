// A Piano für Elise: small helpers for making shapes.
import * as THREE from "./lib/three.js?v=18";
import { mergeGeometries } from "./lib/three.js?v=18";
import { clamp } from "./core.js?v=18";

export const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
export const put = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
export const box = (w, h, d, mat, x, y, z) => put(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z);
export const ball = (r, mat, x, y, z, s) => { const m = put(new THREE.Mesh(new THREE.SphereGeometry(r, 26, 20), mat), x, y, z); if (s) m.scale.set(...s); return m; };
export const lathe = (pts, mat, seg = 36) => {
  const c = new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))).getPoints(pts.length * 5); c.forEach(p => { p.x = Math.max(0, p.x); });
  return put(new THREE.Mesh(new THREE.LatheGeometry(c, seg), mat));
};
export const rod = (r, mat, seg = 10) => put(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, seg), mat));
const UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3();
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
// lay a rod between two points
export const stretch = (m, a, b) => { D.subVectors(b, a); const l = D.length() || .001; m.position.copy(a).addScaledVector(D, .5); m.quaternion.setFromUnitVectors(UP, D.divideScalar(l)); m.scale.set(1, l, 1); return m; };

export const canvas = (w, h, draw, o = {}) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (o.tile) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};

// A soft shape through a row of ovals: [y, z, half width, half depth, direction y, direction z]
export function loft(rings, mat, seg = 26, sub = 6, folds = 0) {
  const P = k => rings[clamp(k, 0, rings.length - 1)], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), rows = [];
  for (let k = 0; k < rings.length - 1; k++) for (let s = 0; s < sub; s++) rows.push([0, 1, 2, 3, 4, 5].map(i => cr(P(k - 1)[i], P(k)[i], P(k + 1)[i], P(k + 2)[i], s / sub)));
  rows.push(rings[rings.length - 1]); const p = [], ix = [];
  rows.forEach(([y, z, a, b, dy, dz], k) => {
    const l = Math.hypot(dy, dz) || 1, ny = -dz / l, nz = dy / l;
    for (let s = 0; s <= seg; s++) { const q = s / seg * Math.PI * 2, f = 1 + folds * Math.sin(q * 11 + y * 1.4) * clamp(1 - y, 0, 1) ** 1.3; p.push(a * f * Math.cos(q), y + b * f * Math.sin(q) * ny, z + b * f * Math.sin(q) * nz); }
    if (k) for (let s = 0; s < seg; s++) { const i = k * (seg + 1) + s, j = i - seg - 1; ix.push(j, i, j + 1, i, i + 1, j + 1); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  return put(new THREE.Mesh(g, mat));
}

// Many still shapes drawn as one
const H = new THREE.Object3D();
export class Batch {
  constructor() { this.m = new Map(); }
  add(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); H.position.set(x, y, z); H.rotation.set(rx, ry, rz); H.updateMatrix(); g.applyMatrix4(H.matrix);
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", ...(mat.vertexColors ? ["color"] : [])].includes(k)) g.deleteAttribute(k);
    if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return this;
  }
  box(mat, w, h, d, x, y, z, rx, ry, rz) { return this.add(mat, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
  into(parent, cast = true) { for (const [mat, list] of this.m) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); } return parent; }
}

// the same colour all over, for shapes that will be drawn together with others
export const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute("color", new THREE.Float32BufferAttribute(a, 3)); return g; };
export const turned = (pts, seg = 24) => { const c = new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))).getPoints(pts.length * 4); c.forEach(p => { p.x = Math.max(0, p.x); }); return new THREE.LatheGeometry(c, seg); };
// throw away what the graphics card was holding for these shapes
export const scrap = g => g.traverse(m => { if (m.geometry) m.geometry.dispose(); });

// A weight on a spring
export class Spring { constructor(k = 120, c = 9) { this.k = k; this.c = c; this.x = 0; this.v = 0; } step(dt, to = 0) { const n = Math.ceil(dt / .008); for (let i = 0; i < n; i++) { this.v += (-(this.x - to) * this.k - this.v * this.c) * dt / n; this.x += this.v * dt / n; } return this.x; } }

// Loose pieces: keys, splinters, petals, leaves, glass
export class Bits {
  constructor(n, parent) {
    this.n = n; this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M(0xffffff, { roughness: .55 }), n); this.m.castShadow = true; this.m.frustumCulled = false; parent.add(this.m);
    this.a = Array.from({ length: n }, () => ({ on: false })); this.i = 0; this.c = new THREE.Color(); this.clear();
  }
  clear() { H.scale.setScalar(0); H.updateMatrix(); for (let i = 0; i < this.n; i++) { this.a[i].on = false; this.m.setMatrixAt(i, H.matrix); this.m.setColorAt(i, this.c.set(0xffffff)); } H.scale.setScalar(1); this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; }
  add(o) { // p, v, size:[x,y,z], color, g, stay, life, spin, drag
    let i = this.i; for (let k = 0; k < this.n; k++) { const q = (this.i + k) % this.n; if (!this.a[q].on || !this.a[q].stay) { i = q; break; } } this.i = (i + 1) % this.n;
    const s = o.spin ?? 9; this.a[i] = { on: true, g: 22, life: 2.4, t: 0, drag: 0, stay: false, ...o, r: [Math.random() * 6, Math.random() * 6, Math.random() * 6], w: [(Math.random() - .5) * s, (Math.random() - .5) * s, (Math.random() - .5) * s] };
    this.m.setColorAt(i, this.c.set(o.color)); this.m.instanceColor.needsUpdate = true;
  }
  step(dt) {
    let any = false;
    for (let i = 0; i < this.n; i++) {
      const b = this.a[i]; if (!b.on || b.rest) continue; any = true; b.t += dt; const d = Math.exp(-b.drag * dt); b.v[1] -= b.g * dt; for (let k = 0; k < 3; k++) { b.v[k] *= d; b.p[k] += b.v[k] * dt; b.r[k] += b.w[k] * dt; }
      if (b.sway) b.p[0] += Math.sin(b.t * 3 + i) * b.sway * dt;
      const low = Math.min(...b.size) / 2 + .02; let s = 1;
      if (b.p[1] < low) { b.p[1] = low; if (b.stay) { if (Math.abs(b.v[1]) > 3 && b.g > 5) { b.v[1] *= -.28; b.v[0] *= .5; b.v[2] *= .5; } else { b.rest = true; b.r[0] = b.size[1] > Math.max(b.size[0], b.size[2]) ? Math.PI / 2 : 0; b.r[2] = 0; } } else { b.v = [b.v[0] * .6, Math.abs(b.v[1]) * .2, b.v[2] * .6]; b.life = Math.min(b.life, b.t + .5); } }
      if (!b.stay) { s = clamp((b.life - b.t) * 3, 0, 1); if (b.t > b.life) { b.on = false; s = 0; } }
      H.position.set(...b.p); H.rotation.set(...b.r); H.scale.set(b.size[0] * s, b.size[1] * s, b.size[2] * s); H.updateMatrix(); this.m.setMatrixAt(i, H.matrix);
    }
    H.scale.setScalar(1); H.rotation.set(0, 0, 0); if (any) this.m.instanceMatrix.needsUpdate = true;
  }
}
