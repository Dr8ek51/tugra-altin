// Takılar. Her parça { malzemeAdı: geometri } sözlüğü döner; ölçüler gerçek (metre).
import * as THREE from 'three';
import { surf, merge, lathe, V, canvas, tex, limb, mesh } from './kit.js';
import logo from './logo.json';

const T = Math.PI * 2;
const mv = (g, x, y, z) => g.translate(x, y, z);
const torus = (R, r, a = 8, b = 40, arc = T) => new THREE.TorusGeometry(R, r, a, b, arc);

let lo = false; // tepsilerdeki küçük kopyalar için sade geometri
// Yuvarlak kesim: tabla, 8 bezel + 16 üst kuşak yüzeyi, 16 yüzlü pavyon
const gemTris = (() => {
  const p = (r, y, a) => [Math.cos(a * T / 16) * r, y, Math.sin(a * T / 16) * r], t = [], tb = .56, yt = .32, c = [0, -.86, 0];
  for (let i = 0; i < 16; i += 2) {
    const A = p(tb, yt, i), B = p(tb, yt, i + 2), G0 = p(1, 0, i), G1 = p(1, 0, i + 1), G2 = p(1, 0, i + 2), K = p(.86, .135, i), K2 = p(.86, .135, i + 2), Q = p(.66, .262, i + 1);
    t.push([[0, yt, 0], B, A], [A, B, Q], [A, Q, K], [B, K2, Q], [K, Q, G1], [Q, K2, G1], [K, G1, G0], [K2, G2, G1], [G0, G1, c], [G1, G2, c]);
  }
  return t.map(q => { const [a, b, d] = q.map(v => V(...v)), n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(); return n.dot(a.clone().add(b).add(d).divideScalar(3).sub(V(0, -.1, 0))) < 0 ? [q[0], q[2], q[1]] : q; });
})();
export function gemPlanes() {
  const out = []; for (const q of gemTris) { const [a, b, d] = q.map(v => V(...v)), n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(), w = n.dot(a); if (!out.some(o => o.x * n.x + o.y * n.y + o.z * n.z > .9999 && Math.abs(o.w - w) < 1e-3)) out.push(new THREE.Vector4(n.x, n.y, n.z, w)); } return out;
}
export function brilliant(d = .006) {
  const g = new THREE.BufferGeometry(), f = gemTris.flat(2), gp = new Float32Array(f);
  g.setAttribute('position', new THREE.Float32BufferAttribute(f.map(v => v * d / 2), 3)); g.setAttribute('gp', new THREE.BufferAttribute(gp, 3)); g.computeVertexNormals(); return g;
}
// Yüzük halkası: ekseni z, tepe +y
const band = (R, w, t, round = 1) => {
  const p = []; for (let i = 0; i <= (lo ? 4 : 10); i++) { const a = -Math.PI / 2 + i / (lo ? 4 : 10) * Math.PI; p.push([R + t * Math.pow(Math.cos(a), round), Math.sin(a) * w / 2]); }
  p.push([R, w / 2], [R, -w / 2], p[0]);
  return lathe(p, lo ? 18 : 72).rotateX(Math.PI / 2);
};
const prongs = (y, r, h, n = 6) => lo ? [new THREE.CylinderGeometry(r, .0006, h, 6, 1, true).translate(0, y - h * .4, 0)] : Array.from({ length: n }, (_, i) => {
  const a = i / n * T; return limb([V(0, y - h, 0), V(Math.cos(a) * r * .7, y - h * .4, Math.sin(a) * r * .7), V(Math.cos(a) * r, y + h * .22, Math.sin(a) * r)], [.0004, .00035, .00035], 5, 5);
});
const R = .0092;

// Burma, ajda, hasır bilezikler: ekseni z
const bangle = (Rb, prof, nu = 220, nv = 16) => surf((u, v) => { const a = u * T, [r, z] = prof(u, v); return [Math.cos(a) * (Rb + r), Math.sin(a) * (Rb + r), z]; }, nu, nv, true, true);
const flat = (w, t, relief) => (u, v) => {
  // dikdörtgen kesit: dış yüz kabartmalı
  if (v < .7) { const s = v / .7, z = (s - .5) * w, e = Math.min(1, Math.min(s, 1 - s) * 9); return [t * (.55 + .45 * e) + relief(u, s) * e, -z]; }
  const s = (v - .7) / .3; return [0, -(.5 - s) * w];
};

/* Büst yüzeyi */
const prof = [[0, .076, .055], [.03, .068, .05], [.1, .048, .038], [.17, .078, .05], [.232, .1, .052], [.258, .09, .047], [.28, .052, .042], [.298, .041, .039], [.345, .037, .036], [.366, .038, .037]];
export function bustAt(y) {
  let i = 0; while (i < prof.length - 2 && y > prof[i + 1][0]) i++;
  const t = Math.max(0, Math.min(1, (y - prof[i][0]) / (prof[i + 1][0] - prof[i][0]))), P = k => prof[Math.max(0, Math.min(prof.length - 1, k))];
  const h = k => { const m = (a, b) => (b[k] - a[k]) / (b[0] - a[0] || 1), L = prof[i + 1][0] - prof[i][0];
    const m0 = m(P(i - 1), P(i + 1)) * L, m1 = m(P(i), P(i + 2)) * L, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * P(i)[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * P(i + 1)[k] + (t3 - t2) * m1; };
  return [h(1), h(2)];
}
export function bust(nu = 32, nv = 34) {
  const s = surf((u, v) => { const y = v * .366, [w, d] = bustAt(y), a = -u * T; return [Math.cos(a) * w, y, Math.sin(a) * d]; }, nu, nv, true, false);
  const c = new THREE.CircleGeometry(1, nu); c.scale(.038, .037, 1); c.rotateX(-Math.PI / 2); c.translate(0, .366, 0);
  return merge([s, c]);
}
// Büst üzerinde kolye yolu, s ∈ [-1,1]
const drape = (yl, yh = .302, off = .0025, pow = 1.7) => s => {
  const y = yl + (yh - yl) * Math.pow(Math.abs(s), pow), we = bustAt(yh)[0], x = we * Math.sin(s * Math.PI / 2);
  const [w, d] = bustAt(y), z = d * Math.sqrt(Math.max(0, 1 - (x / w) ** 2));
  return V(x * (1 + off / w), y + off * .5, z + off);
};
const along = (f, n, make) => {
  // eşit aralıklı n parça
  const c = new THREE.CatmullRomCurve3(Array.from({ length: 61 }, (_, i) => f(-1 + i / 30))), out = [];
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, p = c.getPointAt(t), q = c.getTangentAt(t); const g = make(t * 2 - 1, i, q); if (g) out.push(...[].concat(g).map(k => k.translate(p.x, p.y, p.z))); }
  return out;
};
const chain = (f, r = .0008) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => f(-1 + i / 20))), 90, r, 5);
const teardrop = (h, r) => lathe([[0, 0], [r * .75, h * .1], [r, h * .3], [r * .7, h * .6], [r * .2, h * .9], [0, h]], 12).translate(0, -h, 0);

function reliefTex(draw, w = 512, h = 512) {
  return tex(canvas(w, h, (g, W, H) => { g.fillStyle = '#555'; g.fillRect(0, 0, W, H); g.fillStyle = g.strokeStyle = '#ddd'; draw(g, W, H); }), 1, 1, false);
}
export function addReliefMaterials(m) {
  const T0 = logo.reduce((p, c) => c.h.length > p.h.length && c.p[0][0] < 760 ? c : p, { h: [] , p: [[0]] });
  const T1 = logo.filter(o => Math.min(...o.p.map(q => q[0])) < 645)[0] || T0;
  const coin = reliefTex((g, W) => {
    const c = W / 2; g.lineWidth = 9; g.beginPath(); g.arc(c, c, 236, 0, T); g.stroke();
    for (let i = 0; i < 60; i++) { const a = i / 60 * T; g.beginPath(); g.arc(c + Math.cos(a) * 216, c + Math.sin(a) * 216, 5, 0, T); g.fill(); }
    for (let i = 0; i < 34; i++) { // çelenk
      const a = Math.PI / 2 + (i % 2 ? 1 : -1) * (.12 + (i >> 1) * .165); g.save(); g.translate(c + Math.cos(a) * 172, c + Math.sin(a) * 172); g.rotate(a + (i % 2 ? .6 : 2.5)); g.beginPath(); g.ellipse(0, 0, 21, 8, 0, 0, T); g.fill(); g.restore();
    }
    g.save(); g.translate(c, c); g.scale(2.5, 2.5); g.translate(-689, -219); g.beginPath();
    for (const q of [T1.p, ...T1.h]) { q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); } g.fill('evenodd'); g.restore();
  });
  m.coin = m.gold.clone(); m.coin.bumpMap = coin; m.coin.bumpScale = 6; m.coin.roughness = .24;
  const bar = reliefTex((g, W, H) => {
    g.lineWidth = 8; g.strokeRect(24, 24, W - 48, H - 48); g.textAlign = 'center';
    g.font = '600 58px Barlow, sans-serif'; g.fillText('TUĞRA ALTIN', W / 2, 150);
    g.font = '600 150px Barlow, sans-serif'; g.fillText('10 g', W / 2, 400);
    g.font = '600 60px Barlow, sans-serif'; g.fillText('24 AYAR', W / 2, 540); g.fillText('999.9', W / 2, 650);
  }, 512, 800);
  m.bar = m.gold.clone(); m.bar.bumpMap = bar; m.bar.bumpScale = 6; m.bar.roughness = .26;
}

export const pieces = {
  alyans: () => ({ gold: band(R, .0046, .0017, .7) }),
  alyansBeyaz: () => ({ silver: band(R, .0042, .0016, .7) }),
  tektas: () => ({ silver: merge([band(R, .002, .0014), ...prongs(R + .0052, .0033, .0036)]), gem: brilliant(.0068).translate(0, R + .0054, 0) }),
  bestas: () => {
    const g = [], p = [];
    for (let i = -2; i <= 2; i++) { const a = i * .36, d = .0042 - Math.abs(i) * .0005; g.push(brilliant(d).translate(0, R + .0032, 0).rotateZ(-a)); if (!lo) p.push(torus(d * .5, .0004, 5, 14).rotateX(Math.PI / 2).translate(0, R + .003, 0).rotateZ(-a)); }
    return { gold: merge([band(R, .0024, .0014), ...p]), gem: merge(g) };
  },
  halo: () => {
    const g = [brilliant(.0062).translate(0, R + .0054, 0)], y = R + .005;
    for (let i = 0; i < (lo ? 0 : 14); i++) { const a = i / 14 * T; g.push(brilliant(.0019).translate(Math.cos(a) * .0046, y, Math.sin(a) * .0046)); }
    for (let i = -6; i <= 6 && !lo; i++) if (Math.abs(i) > 2) g.push(brilliant(.0015).translate(0, R + .0016, 0).rotateZ(-i * .17));
    return { silver: merge([band(R, .0022, .0013), torus(.0046, .0011, lo ? 4 : 6, lo ? 12 : 28).rotateX(Math.PI / 2).translate(0, y - .0008, 0), ...prongs(y, .0031, .0034)]), gem: merge(g) };
  },
  burma: () => ({ gold: bangle(.031, (u, v) => { const a = -v * T, r = .0036 * (.76 + .24 * Math.abs(Math.cos(2 * a + 26 * u * T / 2 * 1))) ; return [Math.cos(a) * r, Math.sin(a) * r]; }, 420, 20) }),
  ajda: () => ({ gold: bangle(.031, flat(.0105, .0016, (u, s) => .0011 * Math.abs(Math.sin(u * T * 26 + Math.abs(s - .5) * 7))), 420, 22) }),
  hasir: () => ({ goldSatin: bangle(.0315, flat(.03, .0014, (u, s) => .0011 * Math.sin(u * T * 46 + Math.round(s * 14) * Math.PI) * Math.sin(s * Math.PI * 14)), 460, 42) }),
  suyolu: () => {
    const g = [], b = [], n = 44, Rb = .03;
    for (let i = 0; i < n; i++) { const a = i / n * T, k = q => q.rotateX(Math.PI / 2).rotateY(Math.PI / 2).translate(Rb, 0, 0).rotateZ(a); g.push(brilliant(.0037).rotateZ(-Math.PI / 2).translate(Rb + .001, 0, 0).rotateZ(a)); b.push(k(torus(.0019, .00042, 5, 12).rotateX(Math.PI / 2))); }
    return { silver: merge([torus(Rb - .0008, .0007, 6, 80), ...b]), gem: merge(g) };
  },
  kupe: () => {
    const s = [], g = [];
    for (const x of [-.011, .011]) {
      s.push(torus(.0052, .00045, 6, 24, Math.PI * 1.25).rotateY(Math.PI / 2).translate(x, .022, -.004), torus(.0066, .0008, 6, 28).scale(.8, 1.2, 1).translate(x, .003, 0), limb([V(x, .0215, .001), V(x, .011, 0)], [.0005, .0005], 5, 3));
      g.push(brilliant(.0034).rotateX(Math.PI / 2).translate(x, .015, .001), brilliant(.0064).scale(1, 1, 1).rotateX(Math.PI / 2).translate(x, .003, 0));
      for (let i = 0; i < 18; i++) { const a = i / 18 * T; g.push(brilliant(.0018).rotateX(Math.PI / 2).translate(x + Math.cos(a) * .0053, .003 + Math.sin(a) * .0079, .0007)); }
    }
    return { silver: merge(s), gem: merge(g) };
  },
  gerdanlik: () => {
    const f = drape(.198), f2 = drape(.228, .306);
    const g = [chain(f, .0014), chain(f2, .0012), ...along(f2, 46, () => new THREE.IcosahedronGeometry(.0019, 1))];
    g.push(...along(f, 21, s => { const k = 1 - Math.abs(s); return [teardrop(.008 + .02 * k * k, .0028 + .0024 * k).translate(0, 0, .0012), new THREE.IcosahedronGeometry(.0026, 1)]; }));
    return { bust: bust(), gold: merge(g), gem: merge(along(f, 21, s => brilliant(.0036).rotateX(Math.PI / 2).translate(0, 0, .0036))) };
  },
  zincir: () => {
    const f = drape(.176, .303, .002, 1.35), p = f(0);
    const links = along(f, 120, (s, i, q) => { const g = torus(.0019, .0005, 4, 8).scale(1.4, 1, 1); if (i % 2) g.rotateX(Math.PI / 2); return g.rotateZ(Math.atan2(q.y, Math.hypot(q.x, q.z))).rotateY(-Math.atan2(q.z, q.x)); });
    return { bust: bust(), gold: merge([...links, torus(.0082, .0013, 8, 30).translate(p.x, p.y - .0095, p.z + .001)]), gem: brilliant(.0098).rotateX(Math.PI / 2).translate(p.x, p.y - .0095, p.z + .002) };
  },
  inci: () => ({ bust: bust(), pearl: merge([...along(drape(.206, .304, .004), 46, s => new THREE.SphereGeometry(.0031 + .0009 * (1 - Math.abs(s)), 12, 8)), ...along(drape(.182, .31, .004), 58, s => new THREE.SphereGeometry(.0031 + .0009 * (1 - Math.abs(s)), 12, 8))]) }),
  ceyrek: () => { const r = .011, t = .0011; const f = new THREE.CircleGeometry(r * .97, 48).translate(0, 0, t / 2), k = new THREE.CircleGeometry(r * .97, 48).rotateY(Math.PI).translate(0, 0, -t / 2);
    return { coin: merge([f, k]), gold: lathe([[r * .95, -t * .6], [r, -t * .6], [r, t * .6], [r * .95, t * .6]], 90).rotateX(Math.PI / 2) }; },
  kulce: () => { const w = .015, h = .0235, t = .0016; return { bar: merge([new THREE.PlaneGeometry(w, h).translate(0, 0, t / 2 + .00002), new THREE.PlaneGeometry(w, h).rotateY(Math.PI).translate(0, 0, -t / 2 - .00002)]), gold: new THREE.BoxGeometry(w, h, t) }; }
};
const cache = {};
export const parts = id => cache[id] || (cache[id] = pieces[id]());
export const lowParts = id => { const k = id + ':lo'; if (!cache[k]) { lo = true; cache[k] = pieces[id](); lo = false; } return cache[k]; };
export function model(id, m, over = {}) {
  const g = new THREE.Group();
  for (const [k, geo] of Object.entries(parts(id))) mesh(geo, m[over[k] || k], g, { receive: false });
  return g;
}
// Tabela harfleri
export function logoGeometry(depth) {
  const v = p => new THREE.Vector2((p[0] - 846), -(p[1] - 219));
  const shapes = logo.map(o => { const s = new THREE.Shape(o.p.map(v)); s.holes = o.h.map(h => new THREE.Path(h.map(v))); return s; });
  const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: .35, bevelSize: .15, bevelSegments: 1 });
  return g;
}
export const logoSVG = () => `<svg viewBox="636 172 430 92" role="img" aria-label="Tuğra Altın"><path fill="currentColor" fill-rule="evenodd" d="${logo.map(o => [o.p, ...o.h].map(q => 'M' + q.map(p => p.join(' ')).join('L') + 'Z').join('')).join('')}"/></svg>`;
