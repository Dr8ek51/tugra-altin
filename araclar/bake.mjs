// Işık hesabı: her köşeye, 3 sekmeli yol izleme ile düşen ışık. Çıktı: site/isik.js
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import fs from 'node:fs'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { buildBVH } from './bvh.mjs';
const px = new Proxy(function () { }, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : k === Symbol.toPrimitive ? () => 0 : px, apply: () => px, set: () => true });
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => new Proxy({}, { get: (t, k) => k === 'createImageData' || k === 'getImageData' ? (a, b, w, h) => ({ data: new Uint8ClampedArray((w || a) * (h || b) * 4) }) : () => px, set: () => true }) }) };
const { makeMaterials } = await import('../src/materials.js'), { addReliefMaterials } = await import('../src/jewelry.js'), { buildExterior } = await import('../src/exterior.js'), { buildInterior } = await import('../src/interior.js'), { LIGHT } = await import('../src/kit.js');
const SCALE = 14, SPP = +(process.env.SPP || 256), s2l = c => Math.pow(c / 255, 2.2), RGB = (r, g, b) => [s2l(r), s2l(g), s2l(b)];
const ALB = { stone: RGB(221, 202, 182), paving: RGB(184, 163, 146), walnut: RGB(110, 73, 50), walnutDark: RGB(80, 45, 26), travertine: RGB(222, 201, 170), marble: RGB(230, 216, 195), bark: RGB(120, 100, 80), weave: RGB(214, 193, 160), tuft: RGB(235, 230, 218), leaf: RGB(92, 100, 60), leafIn: RGB(30, 62, 24), gold: RGB(235, 180, 90), brass: RGB(200, 150, 75) };
function setup() {
  const m = makeMaterials(); addReliefMaterials(m); const ext = buildExterior(m), inn = buildInterior(m);
  const P = [], I = [], alb = [], rel = []; let base = 0;
  const box = (g, mat, mm) => { // bölünmüş levha yerine sade kutu / dörtgen
    g.computeBoundingBox(); const { min: a, max: b } = g.boundingBox, v = new THREE.Vector3(), al = ALB[mm.name] || [mm.color.r, mm.color.g, mm.color.b].map(c => Math.min(.82, c)), thin = Math.min(b.x - a.x, b.y - a.y, b.z - a.z) < 1e-6;
    for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.x : a.x, i & 2 ? b.y : a.y, i & 4 ? b.z : a.z).applyMatrix4(mat); P.push(v.x, v.y, v.z); }
    const F = thin ? (b.y - a.y < 1e-6 ? [[0, 4, 5, 1]] : [[0, 1, 3, 2]]) : [[4, 5, 7, 6], [1, 0, 2, 3], [5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4]];
    for (const [p, q, r, s] of F) { I.push(base + p, base + q, base + r, base + p, base + r, base + s); alb.push(...al, ...al); rel.push(thin ? 0 : 1, thin ? 0 : 1); } base += 8; };
  const add = (o, mat, slabs) => { const g = o.geometry, p = g.attributes.position, v = new THREE.Vector3(), a = ALB[o.material.name] || [o.material.color.r, o.material.color.g, o.material.color.b].map(c => Math.min(.82, c));
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mat); P.push(v.x, v.y, v.z); }
    const ix = g.index ? g.index.array : null, n = ix ? ix.length : p.count; for (let i = 0; i < n; i += 3) { const q = ix ? [ix[i], ix[i + 1], ix[i + 2]] : [i, i + 1, i + 2]; I.push(...q.map(k => k + base)); alb.push(...a); rel.push(slabs ? slabs[q[0]] : 0); } base += p.count; };
  ext.door.updateMatrixWorld(true); const M = new THREE.Matrix4();
  for (const g of [ext.group, inn.group]) { g.updateMatrixWorld(true); g.traverse(o => {
    if (!o.isMesh || !o.material.isMeshStandardMaterial || o.material.transparent) return;
    if (o.isInstancedMesh) { if (o.count > 9000 || !['leaf', 'leafIn', 'bustGold', 'trayDark'].includes(o.material.name) || o.count * (o.geometry.index?.count || 0) > 4e5) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); add(o, M.premultiply(o.matrixWorld), null); } }
    else if (LIGHT.meshes.includes(o)) { const g = o.geometry; let at = 0, ip = 0; const ix = g.index.array, pa = g.attributes.position.array;
      for (const q of LIGHT.parts[LIGHT.meshes.indexOf(o)]) { let e = ip; while (e < ix.length && ix[e] < at + q.n) e++;
        if (q.slab) box(q.g, q.m, o.material); else { const a = ALB[o.material.name] || [o.material.color.r, o.material.color.g, o.material.color.b].map(c => Math.min(.82, c)); for (let i = at * 3; i < (at + q.n) * 3; i++) P.push(pa[i]); for (let i = ip; i < e; i++) I.push(ix[i] - at + base); for (let i = ip; i < e; i += 3) { alb.push(...a); rel.push(0); } base += q.n; }
        ip = e; at += q.n; } }
    else if (o.material.name !== 'pearl' && o.geometry.index?.count < 3e4) add(o, o.matrixWorld, null); }); }
  return { inn, bvh: buildBVH(new Float32Array(P), new Uint32Array(I), alb, rel) };
}
if (!isMainThread) {
  const { inn, bvh } = setup(), L = inn.lights, { trace, H } = bvh;
  let sd = workerData.id * 7919 + 13; const R = () => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return (sd >>> 0) / 4294967296; };
  const sun = new THREE.Vector3(-7, 13, 15).normalize(), SUN = [5.2, 4.0, 2.65], w = new Float64Array(L.length), D = new THREE.Vector3();
  // güneş rengi: 0xffe2bd * 5.2 (doğrusal)
  const hitAny = (p, d, far) => trace(p.x, p.y, p.z, d.x, d.y, d.z, far, true);
  const cen = L.map(l => new THREE.Vector3(...(l.c || l.p || l.a.map((v, i) => (v + l.b[i]) / 2)))), pw = L.map(l => l.t === 'panel' ? l.L * l.w * l.d : l.k), q = new THREE.Vector3(), d = new THREE.Vector3();
  function nee(p, n, out, t, sunToo) { // out += t * düşen ışık
    if (sunToo) { const c = n.dot(sun); if (c > 0 && !hitAny(p, sun, 60)) for (let k = 0; k < 3; k++) out[k] += t[k] * SUN[k] * c; }
    if (p.z > 1.5) return; let s = 0; for (let i = 0; i < L.length; i++) { const e = pw[i] / (p.distanceToSquared(cen[i]) + (L[i].t === 'panel' ? 3 : .06)); w[i] = s += e; }
    const u = R() * s; let i = 0; while (w[i] < u && i < L.length - 1) i++; const l = L[i], pr = (w[i] - (i ? w[i - 1] : 0)) / s; let E;
    if (l.t === 'panel') q.set(l.c[0] + (R() - .5) * l.w, l.c[1], l.c[2] + (R() - .5) * l.d);
    else if (l.t === 'spot') { const a = R() * 6.283, r = l.r * Math.sqrt(R()); q.set(l.p[0] + Math.cos(a) * r, l.p[1] - .02, l.p[2] + Math.sin(a) * r); }
    else if (l.t === 'line') { const a = R(); q.set(l.a[0] + (l.b[0] - l.a[0]) * a, l.a[1], l.a[2] + (l.b[2] - l.a[2]) * a); }
    else q.set(l.p[0] + (R() - .5) * 2 * l.r, l.p[1] + (R() - .5) * .3, l.p[2] + (R() - .5) * 2 * l.r);
    d.copy(q).sub(p); const d2 = d.lengthSq(), dl = Math.sqrt(d2); d.divideScalar(dl); const c = n.dot(d); if (c <= 0) return; const down = d.y; // ışık aşağı bakar
    if (l.t !== 'ball' && down <= 0) return;
    E = l.t === 'panel' ? l.L * l.w * l.d * down * c / Math.max(d2, .05) : l.t === 'ball' ? l.k * c / Math.max(d2, .04) : l.k * Math.pow(down, l.pow) * c / Math.max(d2, .012);
    if (hitAny(p, d, dl - .01)) return; E /= pr; for (let k = 0; k < 3; k++) out[k] += t[k] * E * l.col[k]; }
  const tan = new THREE.Vector3(), bit = new THREE.Vector3(), dir = new THREE.Vector3(), P2 = new THREE.Vector3(), N2 = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const cosd = (n, u, v) => { tan.set(Math.abs(n.x) > .8 ? 0 : 1, Math.abs(n.x) > .8 ? 1 : 0, 0).cross(n).normalize(); bit.crossVectors(n, tan); const r = Math.sqrt(u), a = v * 6.28318; return dir.copy(n).multiplyScalar(Math.sqrt(1 - u)).addScaledVector(tan, r * Math.cos(a)).addScaledVector(bit, r * Math.sin(a)); };
  function gather(p, n, spp, out) { // dönüş: geçersiz (katı içinde) ışın oranı
    out[0] = out[1] = out[2] = 0; let bad = 0; const sq = Math.floor(Math.sqrt(spp)), tot = sq * sq;
    for (let s = 0; s < tot; s++) {
      nee(p, n, out, [1, 1, 1], false); P2.copy(p); N2.copy(n); const t = [1, 1, 1];
      for (let b = 0; b < 4; b++) {
        const dd = b ? cosd(N2, R(), R()) : cosd(N2, (s % sq + R()) / sq, (Math.floor(s / sq) + R()) / sq); D.copy(dd); if (!trace(P2.x, P2.y, P2.z, D.x, D.y, D.z, 1e9, false)) { const y = Math.max(0, D.y), sk = [.40 + .06 * (1 - y), .50 + .04 * (1 - y), .66]; if (D.y > -.05) for (let k = 0; k < 3; k++) out[k] += t[k] * Math.PI * sk[k]; break; }
        const f = H.i, ht = H.t; N2.set(bvh.N[f * 3], bvh.N[f * 3 + 1], bvh.N[f * 3 + 2]);
        if (N2.dot(D) > 0) { if (bvh.F[f]) { if (!b) bad++; break; } N2.negate(); }
        for (let k = 0; k < 3; k++) t[k] *= bvh.A[f * 3 + k]; const mx = Math.max(...t); if (b > 1) { if (R() > mx) break; for (let k = 0; k < 3; k++) t[k] /= mx; }
        P2.addScaledVector(D, ht).addScaledVector(N2, .002); nee(P2, N2, out, t, true); // E tahmini: albedo zaten t içinde, π sadeleşir
      }
    }
    for (let k = 0; k < 3; k++) out[k] /= tot; return bad / tot;
  }
  // köşe listesi
  const tot = LIGHT.at, res = new Float32Array(new SharedArrayBuffer(4)).length && workerData.res, out = [0, 0, 0], o2 = [0, 0, 0]; let gi = 0; const p = new THREE.Vector3(), n = new THREE.Vector3(), cc = new THREE.Vector3(), ext = new THREE.Vector3();
  LIGHT.meshes.forEach((k, mi) => { const pa = k.geometry.attributes.position, na = k.geometry.attributes.normal; let o = 0;
    for (const q of LIGHT.parts[mi]) { let bb = null;
      if (q.slab) { bb = new THREE.Box3(); for (let i = 0; i < q.n; i++) bb.expandByPoint(p.fromBufferAttribute(pa, o + i)); bb.getCenter(cc); bb.getSize(ext); }
      for (let i = 0; i < q.n; i++) { const g = gi + o + i; if (Atomics.compareExchange(workerData.done, g >> 6, 0, workerData.id) !== 0 && workerData.done[g >> 6] !== workerData.id) continue;
        p.fromBufferAttribute(pa, o + i); n.fromBufferAttribute(na, o + i).normalize();
        if (bb) for (const ax of ['x', 'y', 'z']) if (Math.abs(n[ax]) < .5) { const e = cc[ax] - p[ax]; p[ax] += Math.sign(e) * Math.min(Math.abs(e), .015, ext[ax] * .3); }
        const far = Math.abs(p.x) > 9 || p.z > 14 || p.y > 7, spp = far ? SPP / 4 : SPP; P2.copy(p); const pp = p.clone().addScaledVector(n, .003); let bad = gather(pp, n.clone(), spp, out);
        if (!q.slab) { gather(p.clone().addScaledVector(n, -.003), n.clone().negate(), 36, o2); if (o2[0] + o2[1] + o2[2] > (out[0] + out[1] + out[2]) * 1.6) { gather(p.clone().addScaledVector(n, -.003), n.clone().negate(), spp, out); } bad = 0; }
        res[g * 4] = out[0]; res[g * 4 + 1] = out[1]; res[g * 4 + 2] = out[2]; res[g * 4 + 3] = bad > .35 ? 1 : 0;
      } o += q.n; } gi += pa.count; });
  parentPort.postMessage('ok');
} else {
  const t0 = Date.now(), q0 = setup(); const n = LIGHT.at; console.log('kose', n, 'ucgen', q0.bvh.n, 'dugum', q0.bvh.nodes, (Date.now() - t0) + 'ms');
  if (process.env.DRY) process.exit();
  const res = new Float32Array(new SharedArrayBuffer(n * 16)), done = new Int32Array(new SharedArrayBuffer(((n >> 6) + 1) * 4));
  const T = +(process.env.THREADS || Math.max(2, os.cpus().length - 4));
  await Promise.all(Array.from({ length: T }, (_, i) => new Promise((r, j) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { id: i + 1, res, done }, resourceLimits: { maxOldGenerationSizeMb: 4096 } }); w.on('message', r); w.on('error', j); })));
  // katı içindeki köşeleri komşudan doldur, sonra hafif yumuşat
  const nb = Array.from({ length: n }, () => null); let gi = 0; for (const k of LIGHT.meshes) { const x = k.geometry.index.array; for (let i = 0; i < x.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = x[i + a] + gi, q = x[i + b] + gi; (nb[p] ||= new Set()).add(q); (nb[q] ||= new Set()).add(p); } gi += k.geometry.attributes.position.count; }
  let inval = 0; for (let i = 0; i < n; i++) inval += res[i * 4 + 3];
  for (let it = 0; it < 12; it++) { const fix = []; for (let i = 0; i < n; i++) if (res[i * 4 + 3] && nb[i]) { const s = [0, 0, 0]; let c = 0; for (const q of nb[i]) if (!res[q * 4 + 3]) { c++; for (let k = 0; k < 3; k++) s[k] += res[q * 4 + k]; } if (c) fix.push([i, s.map(v => v / c)]); } for (const [i, s] of fix) { res.set(s, i * 4); res[i * 4 + 3] = 0; } }
  let sm = res.slice(); const rep = new Uint8Array(n); gi = 0; for (const k of LIGHT.meshes) { const c = k.geometry.attributes.position.count; rep.fill(k.material.name === 'plaster' ? 10 : 2, gi, gi + c); gi += c; }
  for (let it = 0; it < 10; it++) { const src = sm.slice(); for (let i = 0; i < n; i++) if (nb[i] && it < rep[i]) for (let k = 0; k < 3; k++) { let s = 0; for (const q of nb[i]) s += src[q * 4 + k]; sm[i * 4 + k] = src[i * 4 + k] * .5 + .5 * s / nb[i].size; } }
  const out = Buffer.alloc(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) out[i * 3 + k] = Math.min(255, Math.round(Math.sqrt(Math.min(1, Math.max(0, sm[i * 4 + k]) / SCALE)) * 255));
  fs.writeFileSync(process.argv[2], `window.TUGRA_ISIK="${out.toString('base64')}";`);
  gi = 0; for (const k of LIGHT.meshes) { const c = k.geometry.attributes.position.count, s = [0, 0, 0]; let mx = 0; for (let i = gi; i < gi + c; i++) for (let j = 0; j < 3; j++) { s[j] += sm[i * 4 + j] / c; mx = Math.max(mx, sm[i * 4 + j]); } console.log(k.material.name, c, s.map(v => v.toFixed(2)).join(' '), 'max', mx.toFixed(1)); gi += c; }
  console.log('gecersiz', inval, 'sure', ((Date.now() - t0) / 1000).toFixed(0) + 's', (out.length / 1e6).toFixed(2) + 'MB');
}
