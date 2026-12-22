// Dış cephe: ölçüler referans fotoğraftan piksel piksel alındı (X/Y yardımcıları)
import * as THREE from 'three';
import { X, Y, S, V, M, rnd, reseed, slab, mesh, inst, bake, setTess, surf, merge, limb, lathe, canvas, tex } from './kit.js';
import { parts, logoGeometry } from './jewelry.js';

export const DOOR = { x0: X(967), x1: X(1061), h: Y(368) };

function frame(px0, py0, px1, py1, m, g) {
  const a = X(px0), b = X(px1), c = Y(py1), d = Y(py0);
  for (const [i, w, t] of [[0, .035, .06], [.075, .05, .035]]) {
    const o = { cast: true };
    slab(a + i, b - i, d - i - w, d - i, 0, t, m, g, o); slab(a + i, b - i, c + i, c + i + w, 0, t, m, g, o);
    slab(a + i, a + i + w, c + i, d - i, 0, t, m, g, o); slab(b - i - w, b - i, c + i, d - i, 0, t, m, g, o);
  }
}
const leafGeo = (l, w) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, w, l * .5, .003, 0, l, 0, -w, l * .5, .003], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return g;
};
function leaves(mats, geo, m, parent, hue) {
  const k = inst(geo, m, mats, parent, { cast: true }), c = new THREE.Color();
  mats.forEach((_, i) => k.setColorAt(i, c.setHSL(hue[0] + rnd(-.02, .03), hue[1] + rnd(-.1, .1), hue[2] + rnd(-.09, .11))));
  return k;
}
const randRot = (x, y, z, s) => M(x, y, z, rnd(0, 6.28), rnd(0, 6.28), rnd(0, 6.28), s);

function olive(cx, cz, side, m, g) {
  const wood = [], lm = [], tips = [];
  const grow = (p, d, len, r, k) => {
    const q = p.clone().addScaledVector(d, len), mid = p.clone().lerp(q, .5).add(V(rnd(-.12, .12), rnd(-.05, .1), rnd(-.12, .12)).multiplyScalar(len));
    wood.push(limb([p, mid, q], [r, r * .82, r * .62], k > 2 ? 8 : 5, k > 2 ? 8 : 5, k > 2 ? .1 : 0, 3));
    if (k <= 2) tips.push([p, mid, q]);
    if (!k) return;
    const n = k > 2 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.28 + rnd(0, 1.4), t = rnd(.45, .95);
      const e = V(Math.cos(a) * t + d.x * .55, .42 + rnd(-.25, .35), Math.sin(a) * t + d.z * .45).normalize();
      grow(q, e, len * rnd(.66, .86), r * .6, k - 1);
    }
  };
  const b = 1.18;
  wood.push(limb([V(cx, b, cz), V(cx + .1 * side, b + .5, cz), V(cx - .06 * side, b + 1, cz + .04), V(cx + .08 * side, b + 1.55, cz)], [.36, .23, .2, .19], 22, 26, .13, 5));
  const top = V(cx + .08 * side, b + 1.5, cz);
  for (const [x, y, z, l] of [[.75, .6, .2, .9], [-.7, .7, .3, .9], [.05, 1, 0, 1], [.1, .75, .7, .7]]) grow(top, V(x * side, y, z).normalize(), l, .12, 3);
  mesh(merge(wood), m.bark, g);
  for (const [p, q, r] of tips) for (let i = 0; i < 58; i++) {
    const t = rnd(), w = t < .5 ? p.clone().lerp(q, t * 2) : q.clone().lerp(r, t * 2 - 1), s = .2;
    lm.push(randRot(w.x + rnd(-s, s), w.y + rnd(-s, s), Math.max(.12, w.z + rnd(-s, s)), rnd(.7, 1.25)));
  }
  leaves(lm, leafGeo(.14, .021), m.leaf, g, [.2, .32, .25]);
  // saksı
  mesh(lathe([[0, 0], [.42, 0], [.5, .06], [.66, .55], [.73, .95], [.72, 1.17], [.66, 1.2], [.64, 1.14], [0, 1.1]], 48), m.pot, g, { at: [cx, 0, cz] });
  const tr = [];
  for (let i = 0; i < 900; i++) { const a = rnd(0, 6.28), r = .72 * Math.sqrt(rnd(.1, 1.25)); tr.push(randRot(cx + Math.cos(a) * r, r > .68 ? 1.2 - rnd(0, .5) * rnd() * (1 + Math.sin(a * 5)) : 1.14 + rnd(0, .17), cz + Math.sin(a) * r, rnd(.6, 1.1))); }
  leaves(tr, leafGeo(.07, .022), m.leaf, g, [.24, .4, .27]);
}
function boxwood(cx, cz, m, g) {
  mesh(lathe([[0, 0], [.18, 0], [.2, .02], [.29, .72], [.27, .74], [.25, .7], [0, .68]], 40), m.pot, g, { at: [cx, 0, cz] });
  mesh(new THREE.IcosahedronGeometry(.31, 3), m.boxCore, g, { at: [cx, .97, cz] });
  const l = [];
  for (let i = 0; i < 4600; i++) {
    const y = rnd(-1, 1), a = rnd(0, 6.28), r = Math.sqrt(1 - y * y), R = .3 + rnd(0, .07);
    l.push(M(cx + Math.cos(a) * r * R, .97 + y * R, cz + Math.sin(a) * r * R, rnd(-.9, .9), -a + rnd(-.9, .9), rnd(-1.4, .2), rnd(.7, 1.2)));
  }
  leaves(l, leafGeo(.034, .011), m.leaf, g, [.225, .6, .22]);
}

export function buildExterior(m) {
  reseed(23); setTess(.25);
  const g = new THREE.Group();
  m.boxCore = new THREE.MeshStandardMaterial({ color: 0x2f4416, roughness: 1 });
  const L = X(525), R = X(1150), T = Y(152);

  /* duvar */
  slab(-18, L, 0, 11, -.3, 0, m.stone, g); slab(R, 18, 0, 11, -.3, 0, m.stone, g); slab(L, R, T, 11, -.3, 0, m.stone, g);
  const strip = (a, b, p0, p1, z) => slab(a, b, Y(p1), Y(p0), 0, z, m.stone, g);
  strip(-18, 18, 112, 122, .3); strip(-18, 18, 122, 138, .2); strip(-18, 18, 138, 150, .1);
  for (const [a, b] of [[-18, L], [R, 18]]) { strip(a, b, 585, 632, .1); strip(a, b, 572, 585, .15); strip(a, b, 560, 572, .08); }
  for (const [a, b] of [[487, 523], [1152, 1190]]) { slab(X(a), X(b), 0, Y(150), 0, .13, m.stone, g); slab(X(a) - .03, X(b) + .03, Y(292), Y(278), 0, .19, m.stone, g); }
  for (const [a, b] of [[505, 552], [1128, 1174]]) slab(X(a), X(b), Y(112), 11, 0, .1, m.stone, g);
  for (const q of [[240, 182, 473, 523], [-90, 182, 180, 523], [1210, 182, 1440, 523], [1500, 182, 1770, 523],
    [300, -190, 490, 100], [0, -190, 270, 100], [575, -190, 718, 100], [757, -190, 1105, 100], [1190, -190, 1400, 100], [1430, -190, 1700, 100]]) frame(...q, m.stone, g);

  /* zemin + meydanın karşı yüzü */
  const gr = new THREE.PlaneGeometry(44, 30, 176, 120); gr.rotateX(-Math.PI / 2); gr.translate(0, 0, 14.9);
  const uv = gr.attributes.uv, ps = gr.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i), ps.getZ(i));
  mesh(gr, m.paving, g, { cast: false });
  slab(-20, 20, 0, 9, 27, 27.3, m.stone, g, { cast: false });
  for (let i = -3; i <= 3; i++) { slab(i * 5 - 1.1, i * 5 + 1.1, 0, 3, 26.9, 27, m.black, g, { cast: false }); slab(i * 5 - .8, i * 5 + .8, 4.6, 7.2, 26.9, 27, m.black, g, { cast: false }); }

  /* siyah vitrin çerçevesi */
  const vx0 = X(597), vx1 = X(961), vy0 = Y(522), vy1 = Y(347), dx0 = DOOR.x0, dx1 = DOOR.x1;
  slab(L, vx0, 0, Y(278), -.3, .1, m.black, g); slab(dx1, R, 0, Y(278), -.3, .1, m.black, g);
  slab(vx0, dx1, Y(345), Y(278), -.3, .05, m.black, g);
  slab(vx1, dx0, 0, Y(345), -.3, .06, m.black, g); slab(dx0, dx1, Y(328), Y(345), -.3, .05, m.black, g);
  slab(L - .02, R + .02, Y(278), T, -.1, .26, m.black, g); slab(L - .05, R + .05, T - .05, T + .02, -.1, .32, m.black, g); slab(L - .05, R + .05, Y(278) - .03, Y(278) + .02, 0, .3, m.black, g);
  slab(vx0, vx1, 0, Y(615), -.1, .1, m.blackMatte, g); slab(vx0, vx1, Y(615), Y(524), -.1, .07, m.stone, g); slab(vx0, vx1, Y(526), Y(521), -.1, .1, m.white, g);
  for (const [a, b] of [[530, 588], [1066, 1142]]) for (const y of [325, 374, 422, 470, 523, 577]) slab(X(a), X(b), Y(y) - .02, Y(y) + .02, .1, .125, m.brass, g);
  slab(dx0, dx1, 0, .06, -.3, .22, m.black, g);

  /* tabela */
  const lg = logoGeometry(7); lg.scale(1 / S, 1 / S, 1 / S);
  mesh(lg, m.sign, g, { at: [X(846), Y(219), .27] });

  /* nazar, kamera, kapı no */
  const disc = (r, c, z) => mesh(new THREE.CylinderGeometry(r, r, .015, 32).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: c, roughness: .12 }), g, { at: [X(1082), Y(308), z], cast: false });
  disc(.075, 0x0b2f94, .11); disc(.042, 0xf4f8ff, .12); disc(.03, 0x5fb4ea, .127); disc(.015, 0x050a18, .133);
  mesh(new THREE.CylinderGeometry(.045, .05, .2, 20).rotateX(Math.PI / 2), m.white, g, { at: [X(1129), Y(297), .27], rot: [.35, -.5, 0] });
  slab(X(1127), X(1132), Y(295), Y(289), .1, .24, m.white, g);
  mesh(new THREE.PlaneGeometry(.15, .11), new THREE.MeshStandardMaterial({ roughness: .4, map: tex(canvas(192, 140, (c, w, h) => { c.fillStyle = '#b3131c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '600 92px Barlow, sans-serif'; c.textAlign = 'center'; c.fillText('17', w / 2, 104); })) }), g, { at: [X(1132), Y(333), .13], cast: false });

  /* vitrin içi */
  setTess(.1);
  const vz = -.92;
  slab(vx0, vx1, vy0 - .04, vy0, vz, 0, m.tray, g); slab(vx0, vx1, vy1, vy1 + .04, vz, 0, m.creamWarm, g);
  slab(vx0, vx1, vy0, vy1, vz - .03, vz, m.blackMatte, g); slab(vx0 - .03, vx0, vy0, vy1, vz, 0, m.black, g); slab(vx1, vx1 + .03, vy0, vy1, vz, 0, m.black, g);
  slab(vx0, vx1, vy0, vy1, .015, .025, m.shopGlass, g, { cast: false, receive: false });
  const lamps = []; for (let i = 0; i < 13; i++) for (const z of [-.18, -.62]) lamps.push(M(vx0 + .15 + i * (vx1 - vx0 - .3) / 12, vy1 - .003, z));
  inst(new THREE.BoxGeometry(.13, .006, .03), m.lampWarm, lamps, g);
  // bilezik ruloları
  const rods = [], hang = [], bz = [];
  for (let c = 0; c < 5; c++) {
    const x = vx0 + .68 + c * .6;
    hang.push(M(x, vy1 - .1, -.42, 0, 0, 0, 1, 1, 1));
    for (let r = 0; r < 7; r++) { const y = vy1 - .24 - r * .088; rods.push(M(x, y, -.42, 0, 0, Math.PI / 2)); for (let k = 0; k < 22; k++) if (k !== 10 && k !== 11) bz.push(M(x - .18 + k * .0171, y, -.42, rnd(0, 6), 0, 0, 1)); }
  }
  inst(new THREE.CylinderGeometry(.027, .027, .4, 12), m.bustGold, rods, g);
  inst(new THREE.CylinderGeometry(.004, .004, .22, 6), m.brass, hang, g);
  inst(surf((u, v) => { const a = u * 6.283, b = v * 6.283, r = .034 + .0065 * Math.cos(b) + .0012 * Math.sin(a * 14 + b); return [Math.sin(b) * .0072, Math.cos(a) * r, Math.sin(a) * r]; }, 26, 5, true, true), m.gold, bz, g);
  // büstler
  const A = [], B = [], C = [];
  for (let i = 0; i < 12; i++) [A, B, C][i % 3].push(M(vx0 + .26 + i * (vx1 - vx0 - .52) / 11, vy0, -.62, 0, rnd(-.1, .1), 0, 1.32));
  for (const [id, l] of [['gerdanlik', A], ['zincir', B], ['inci', C]]) for (const [k, geo] of Object.entries(parts(id))) inst(geo, k === 'bust' ? m.bustGold : k === 'pearl' ? m.gold : m[k], l, g);
  const cone = [], rg = [], bb = [], low = [];
  for (let i = 0; i < 40; i++) { const x = vx0 + .1 + i * (vx1 - vx0 - .2) / 39, z = -.13 - (i % 3) * .07, h = rnd(.06, .1); cone.push(M(x, vy0 + h / 2, z, -.25, 0, 0, 1, h / .1, 1)); rg.push(M(x, vy0 + h * .62, z + .012, 1.25, 0, 0, 1.5)); }
  for (let i = 0; i < 46; i++) low.push(M(vx0 + .08 + i * (vx1 - vx0 - .16) / 45, vy0 + .012, -.06 - rnd(0, .04), 1.35, rnd(-.3, .3), 0, .75));
  inst(new THREE.CylinderGeometry(.01, .024, .1, 14), m.bustGold, cone, g); inst(parts('alyans').gold, m.gold, rg, g);
  inst(new THREE.TorusGeometry(.03, .004, 6, 26), m.gold, low, g);

  /* kapı */
  const door = new THREE.Group(); door.position.set(dx1 - .05, 0, -.06); g.add(door);
  const W = dx1 - dx0 - .1, H = DOOR.h, f = .055;
  slab(dx0, dx0 + .05, 0, Y(328), -.12, .02, m.white, g); slab(dx1 - .05, dx1, 0, Y(328), -.12, .02, m.white, g); slab(dx0, dx1, H, Y(328), -.12, .02, m.white, g); frameMini(dx0, dx1, H, Y(328), m.white, g);
  for (const q of [[-W, -W + f, .07, H], [-f, 0, .07, H], [-W, 0, .07, .16], [-W, 0, H - f, H]]) slab(q[0], q[1], q[2], q[3], -.025, .025, m.white, door);
  slab(-W + f, -f, .16, H - f, -.006, .006, m.shopGlass, door, { cast: false, receive: false });
  for (const z of [.075, -.075]) { const h = limb([V(-W + .03, .92, z / 3), V(-W + .03, .95, z), V(-W + .03, 1.2, z), V(-W + .03, 1.23, z / 3)], [.011, .011], 10, 20); mesh(h, m.brass, door); }

  /* ağaçlar */
  olive(X(114), 1.15, -1, m, g); olive(X(1569), 1.15, 1, m, g);
  boxwood(X(546), .5, m, g); boxwood(X(1117), .5, m, g);

  /* kadraj dışındaki ağaçların yalnızca gölgesi */
  const sh = [], ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, y, z, r] of [[-9.6, 7.5, 9.5, 2.6], [-6.5, 9.5, 14, 2.3], [1.2, 8.8, 14.5, 2.2], [3.4, 7.8, 10.6, 1.7], [-12, 7, 5.5, 2.2]])
    for (let c = 0; c < 34; c++) { const p = V(rnd(-1, 1), rnd(-.5, .5), rnd(-1, 1)).multiplyScalar(r); for (let i = 0; i < 90; i++) sh.push(randRot(x + p.x + rnd(-.42, .42), y + p.y + rnd(-.2, .2), z + p.z + rnd(-.42, .42), rnd(.8, 1.3))); }
  inst(leafGeo(.14, .028), ghost, sh, g, { cast: true, receive: false }).frustumCulled = false;
  bake(g, [door]);
  return { group: g, door };
}
function frameMini(a, b, c, d, m, g) { for (const [x0, x1, y0, y1] of [[a + .1, b - .1, c + .06, c + .075], [a + .1, b - .1, d - .075, d - .06], [a + .1, a + .115, c + .06, d - .06], [b - .115, b - .1, c + .06, d - .06]]) slab(x0, x1, y0, y1, .02, .032, m, g); }
