// Ortak yardımcılar: ölçek, doku, geometri
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Cephe fotoğrafındaki piksel -> metre
export const S = 115, CX = 836, GY = 632;
export const X = px => (px - CX) / S;
export const Y = py => (GY - py) / S;

let seed = 7;
export const reseed = s => { seed = s; };
export const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (b - a) * (seed / 2147483647);
};
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- geometri ---------- */
// UV'leri metre cinsinden, dünya konumuna göre yazar; böylece dokular her parçada aynı ölçekte
export function worldUV(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ay > ax && ay > az) { uv[i * 2] = x; uv[i * 2 + 1] = z; }
    else if (ax > az) { uv[i * 2] = z; uv[i * 2 + 1] = y; }
    else { uv[i * 2] = x; uv[i * 2 + 1] = y; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
export function mesh(g, m, parent, o = {}) {
  const k = new THREE.Mesh(g, m);
  k.castShadow = o.cast ?? true; k.receiveShadow = o.receive ?? true;
  if (o.at) k.position.set(...o.at);
  if (o.rot) k.rotation.set(...o.rot);
  parent && parent.add(k);
  return k;
}
let TS = .12; // ışık örnekleri arası (m)
export const setTess = v => { TS = v; };
// x0..x1, y0..y1, z0..z1 sınırlarıyla kutu
export function slab(x0, x1, y0, y1, z0, z1, m, parent, o) {
  const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0), n = v => Math.min(160, Math.max(1, Math.round(v / TS)));
  const g = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)); g.userData.slab = [w, h, d];
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return mesh(worldUV(g), m, parent, o);
}
// u,v ∈ [0,1] parametrik yüzey
export function surf(fn, nu, nv, cu = false, cv = false) {
  const pos = [], uv = [], idx = [], U = cu ? nu : nu + 1, W = cv ? nv : nv + 1;
  for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) {
    const p = fn(i / nu, j / nv); pos.push(p[0], p[1], p[2]); uv.push(i / nu, j / nv);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * U + i, b = j * U + (i + 1) % U, c = ((j + 1) % W) * U + i, d = ((j + 1) % W) * U + (i + 1) % U;
    idx.push(a, b, d, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export function merge(list) {
  const gp = list.every(g => g.attributes.gp);
  const l = list.map(g => {
    const k = g.clone();
    for (const a of Object.keys(k.attributes)) if (!['position', 'normal', 'uv', gp ? 'gp' : ''].includes(a)) k.deleteAttribute(a);
    if (!k.attributes.uv) k.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(k.attributes.position.count * 2), 2));
    if (!k.index) k.setIndex(Array.from({ length: k.attributes.position.count }, (_, i) => i));
    k.morphAttributes = {}; return k;
  });
  return mergeGeometries(l);
}
// Değişken yarıçaplı boru: ağaç dalı, mobilya ayağı, avize kolu
export function limb(pts, radii, seg = 8, steps = 16, lobe = 0, twist = 0) {
  const c = new THREE.CatmullRomCurve3(pts), f = c.computeFrenetFrames(steps, false);
  const at = t => { const k = t * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(k)); return radii[i] + (radii[i + 1] - radii[i]) * (k - i); };
  const P = Array.from({ length: steps + 1 }, (_, i) => c.getPointAt(i / steps));
  return surf((u, v) => {
    const i = Math.round(v * steps), a = -u * Math.PI * 2;
    const r = at(v) * (1 + lobe * Math.cos(3 * a + twist * v) + lobe * .5 * Math.cos(5 * a - twist * 1.4 * v));
    const q = P[i].clone().addScaledVector(f.normals[i], Math.cos(a) * r).addScaledVector(f.binormals[i], Math.sin(a) * r);
    return [q.x, q.y, q.z];
  }, seg, steps, true, false);
}
export const lathe = (pts, seg = 32) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);

export function inst(g, m, mats, parent, o = {}) {
  const k = new THREE.InstancedMesh(g, m, mats.length);
  mats.forEach((x, i) => k.setMatrixAt(i, x));
  k.castShadow = o.cast ?? false; k.receiveShadow = o.receive ?? true;
  k.computeBoundingSphere();
  parent && parent.add(k);
  return k;
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
export function M(x, y, z, rx = 0, ry = 0, rz = 0, s = 1, sy = s, sz = s) {
  return new THREE.Matrix4().compose(V(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)).clone(), V(s, sy, sz));
}

// Sabit parçaları malzemeye göre tek geometride toplar (çizim çağrısı azalır)
// Işığı önceden hesaplanan parçalar 'isik' verisini sırayla LIGHT dizisinden alır
export const LIGHT = { data: null, at: 0, meshes: [], parts: [] };
export const bakeable = m => m.isMeshStandardMaterial && !m.transparent && m.metalness < .5 && m.name !== 'pearl' && m.name !== 'navy';
export function bake(group, keep = []) {
  group.updateMatrixWorld(true); const b = new Map(), skip = new Set(); keep.forEach(k => k.traverse(o => skip.add(o)));
  const dead = [];
  group.traverse(o => { if (!o.isMesh || o.isInstancedMesh || skip.has(o)) return;
    const k = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder].join(); if (!b.has(k)) b.set(k, []); b.get(k).push(o); dead.push(o); });
  for (const l of b.values()) {
    const g = merge(l.map(o => o.geometry.clone().applyMatrix4(o.matrixWorld)));
    const k = mesh(g, l[0].material, group, { cast: l[0].castShadow, receive: l[0].receiveShadow }); k.renderOrder = l[0].renderOrder;
    if (bakeable(k.material)) {
      const n = g.attributes.position.count; k.userData.firin = true; LIGHT.meshes.push(k);
      LIGHT.parts.push(l.map(o => ({ n: o.geometry.attributes.position.count, slab: o.geometry.userData.slab || null, g: o.geometry, m: o.matrixWorld.clone() })));
      if (LIGHT.data) g.setAttribute('isik', new THREE.BufferAttribute(LIGHT.data.subarray(LIGHT.at * 4, (LIGHT.at + n) * 4), 4, true));
      LIGHT.at += n;
    }
  }
  dead.forEach(o => o.removeFromParent());
}

/* ---------- dokular ---------- */
export function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h); return c;
}
export function tex(c, sx = 1, sy = sx, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / sx, 1 / sy); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// Döşenebilir değer gürültüsü
export function noise(n, cx, cy, oct = 4) {
  const out = new Float32Array(n * n); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const gx = cx << o, gy = cy << o, g = Float32Array.from({ length: gx * gy }, () => rnd());
    for (let y = 0; y < n; y++) {
      const fy = y / n * gy, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), a = (y0 % gy) * gx, b = ((y0 + 1) % gy) * gx;
      for (let x = 0; x < n; x++) {
        const fx = x / n * gx, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), c = x0 % gx, d = (x0 + 1) % gx;
        out[y * n + x] += amp * ((g[a + c] * (1 - sx) + g[a + d] * sx) * (1 - sy) + (g[b + c] * (1 - sx) + g[b + d] * sx) * sy);
      }
    }
    tot += amp; amp *= .5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
export function paint(n, fn) {
  return canvas(n, n, g => {
    const im = g.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const c = fn(x, y, y * n + x), i = (y * n + x) * 4;
      im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
}
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// Yükseklik alanından normal haritası
export function normalFrom(n, h, k) {
  return paint(n, (x, y) => {
    const g = (a, b) => h(((a + n) % n) / n, ((b + n) % n) / n);
    const dx = (g(x - 1, y) - g(x + 1, y)) * k, dy = (g(x, y + 1) - g(x, y - 1)) * k, l = Math.hypot(dx, dy, 1);
    return [127.5 + 127.5 * dx / l, 127.5 + 127.5 * dy / l, 127.5 + 127.5 / l];
  });
}
