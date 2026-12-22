// İç mekân: ceviz duvar + ışıklı nişler, L tezgâh, traverten, avize, orta vitrin, lacivert koltuklar
import * as THREE from 'three';
import { S, V, M, rnd, reseed, slab, mesh, inst, bake, setTess, surf, merge, limb, lathe, canvas, tex, worldUV } from './kit.js';
import { parts, lowParts, model, logoGeometry, brilliant, bust } from './jewelry.js';
import { DOOR } from './exterior.js';

export const ROOM = { x0: -4.6, x1: 5.6, z0: -10, z1: -.3, h: 3.3 };
const H = ROOM.h, PI = Math.PI;

function ao(w, d, x, y, z, parent, o = .55) { // yalnızca küçük ayaklıklar; gerisi hesaplanmış ışıkta
  if (w > .3) return;
  const k = mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), ao.m || (ao.m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: o, map: tex(canvas(128, 128, g => {
    const im = g.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const f = t => { const q = Math.min(t, 127 - t) / 30; return q >= 1 ? 1 : q * q * (3 - 2 * q); }; im.data[(j * 128 + i) * 4 + 3] = 255 * f(i) * f(j); } g.putImageData(im, 0, 0); })) })), parent, { at: [x, y, z], cast: false, receive: false });
  k.renderOrder = 1; return k;
}
// Köşelerde yumuşak kararma şeridi (yatay)
function edge(x0, x1, y0, y1, z, ry, parent, flip) {
  return;
  const m = edge.m || (edge.m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .42, map: tex(canvas(4, 64, (g) => { const l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, 'rgba(20,8,0,0)'); l.addColorStop(1, 'rgba(20,8,0,1)'); g.fillStyle = l; g.fillRect(0, 0, 4, 64); })) }));
  const p = new THREE.PlaneGeometry(x1 - x0, y1 - y0); if (flip) p.rotateZ(PI); p.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
  const k = mesh(p, m, parent, { cast: false, receive: false }); k.rotation.y = ry; k.position.copy(z); k.renderOrder = 1;
}
function glassCase(w, h, d, y, m, g, o = {}) {
  const t = .006, q = { cast: false, receive: false }, a = w / 2, b = d / 2;
  slab(-a, a, y + h, y + h + t, -b, b, m.glass, g, q); slab(-a, a, y, y + h, b - t, b, m.glass, g, q);
  slab(-a, -a + t, y, y + h, -b, b, m.glass, g, q); slab(a - t, a, y, y + h, -b, b, m.glass, g, q);
  if (o.back) slab(-a, a, y, y + h, -b, -b + t, m.glass, g, q);
  const e = .005;
  for (const z of [-b, b - e]) slab(-a, a, y + h, y + h + t + .001, z, z + e, m.glassEdge, g, q);
  for (const x of [-a, a - e]) { slab(x, x + e, y + h, y + h + t + .001, -b, b, m.glassEdge, g, q); slab(x, x + e, y, y + h, b - e, b, m.glassEdge, g, q); if (o.back) slab(x, x + e, y, y + h, -b, -b + e, m.glassEdge, g, q); }
}
// Yüzük tepsileri: w x d alanına
function trays(w, d, y, nx, nz, m, g, dark, pick) {
  const tw = w / nx, td = d / nz, slot = [], sets = {};
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const cx = -w / 2 + tw * (i + .5), cz = -d / 2 + td * (j + .5);
    slab(cx - tw / 2 + .012, cx + tw / 2 - .012, y, y + .022, cz - td / 2 + .012, cz + td / 2 - .012, dark ? m.trayDark : m.tray, g);
    const id = pick(i, j), rx = Math.floor((tw - .05) / .042), rz = Math.floor((td - .05) / .05);
    for (let r = 0; r < rz; r++) {
      slot.push(M(cx, y + .026, cz + (r - (rz - 1) / 2) * .05, 0, 0, PI / 2, 1, (tw - .04) / 1, 1));
      for (let c = 0; c < rx; c++) (sets[id] = sets[id] || []).push(M(cx + (c - (rx - 1) / 2) * .042, y + .04, cz + (r - (rz - 1) / 2) * .05, -.35, rnd(-.12, .12), 0, 1.45));
    }
  }
  inst(new THREE.CylinderGeometry(.013, .013, 1, 10), dark ? m.trayDark : m.tray, slot, g);
  for (const [id, l] of Object.entries(sets)) for (const [k, geo] of Object.entries(lowParts(id))) inst(geo, m[k], l, g).userData.kucuk = true;
}
function counter(len, dep, m, g, pick) {
  const y = .92, a = len / 2, b = dep / 2;
  slab(-a, a, .1, y - .04, -b, b - .03, m.cream, g); slab(-a + .02, a - .02, 0, .1, -b + .04, b - .07, m.marbleDark, g);
  const s = new THREE.Shape(); s.moveTo(-a, y - .04); s.lineTo(-a, y - .2); s.bezierCurveTo(-a * .35, y - .62, a * .3, y - .72, a, y - .22); s.lineTo(a, y - .04); s.closePath();
  const e = new THREE.ExtrudeGeometry(s, { depth: .035, bevelEnabled: false, curveSegments: 40 }); e.translate(0, 0, b - .03); mesh(worldUV(e), m.walnut, g);
  slab(-a - .015, a + .015, y - .04, y, -b - .01, b + .02, m.walnut, g);
  for (let i = 1; i < 4; i++) slab(-a + i * len / 4 - .003, -a + i * len / 4 + .003, .1, y - .1, b - .031, b - .028, m.marbleDark, g, { cast: false });
  glassCase(len - .02, .17, dep - .02, y, m, g); trays(len - .1, dep - .1, y, Math.round(len / .3), 2, m, g, false, pick);
  ao(len + .5, dep + .5, 0, .004, 0, g);
}
function niche(w, h, m, g) {
  const d = .34, t = .1;
  slab(-w / 2 - t, w / 2 + t, h, h + t, 0, d, m.white, g); slab(-w / 2 - t, w / 2 + t, -t, 0, 0, d, m.white, g);
  slab(-w / 2 - t, -w / 2, 0, h, 0, d, m.white, g); slab(w / 2, w / 2 + t, 0, h, 0, d, m.white, g);
  const p = new THREE.PlaneGeometry(w, h, 24, 14); p.translate(0, h / 2, .02); p.userData.slab = [1, 1, 1]; mesh(worldUV(p), m.tuft, g, { cast: false });
  const l = []; for (let i = 0; i < 18; i++) l.push(M(-w / 2 + .1 + i * (w - .2) / 17, h - .006, d - .07)); inst(new THREE.BoxGeometry(.05, .008, .02), m.lamp, l, g);
}
function chair(m, high) {
  const g = new THREE.Group();
  const seat = new THREE.BoxGeometry(.56, .12, .54, 8, 2, 8), p = seat.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > .05) p.setY(i, .06 + .035 * Math.cos(p.getX(i) / .56 * PI) * Math.cos(p.getZ(i) / .54 * PI)); seat.computeVertexNormals();
  mesh(seat, m.navyPlain, g, { at: [0, .47, 0] });
  slab(-.29, .29, .37, .415, -.28, .28, m.white, g);
  const hh = high ? .92 : .66, s = new THREE.Shape(); s.moveTo(-.24, 0); s.bezierCurveTo(-.3, hh * .4, -.34, hh * .6, -.3, hh * .78);
  s.bezierCurveTo(-.27, hh * .9, -.2, hh * .84, -.17, hh * .92); s.bezierCurveTo(-.1, hh * 1.02, -.07, hh * .95, 0, hh * 1.08); s.bezierCurveTo(.07, hh * .95, .1, hh * 1.02, .17, hh * .92);
  s.bezierCurveTo(.2, hh * .84, .27, hh * .9, .3, hh * .78); s.bezierCurveTo(.34, hh * .6, .3, hh * .4, .24, 0); s.closePath();
  const bk = new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 4, curveSegments: 14 }); mesh(bk, m.navy, g, { at: [0, .52, -.3], rot: [-.14, 0, 0] });
  const w = [];
  for (const x of [-1, 1]) {
    w.push(limb([V(x * .26, .39, .25), V(x * .31, .27, .3), V(x * .27, .1, .27), V(x * .29, 0, .3)], [.034, .03, .018, .022], 10, 14), limb([V(x * .25, .39, -.25), V(x * .26, .2, -.28), V(x * .27, 0, -.36)], [.03, .024, .018], 10, 8));
    w.push(limb([V(x * .28, .8, -.3), V(x * .33, .77, -.12), V(x * .34, .73, .08), V(x * .33, .72, .17), V(x * .335, .67, .19), V(x * .31, .55, .1), V(x * .285, .41, .17)], [.02, .024, .026, .03, .022, .018, .022], 10, 34));
  }
  mesh(merge(w), m.white, g); ao(.85, .85, 0, .005, 0, g);
  return g;
}
function chandelier(m) {
  const g = new THREE.Group(), q = { cast: false, receive: false }, cr = [], tq = [], drops = [], bulbs = [];
  const drop = (x, y, z, s = 1) => drops.push(M(x, y, z, 0, rnd(0, 3), 0, s, s * 1.7, s));
  cr.push(lathe([[0, -.02], [.05, 0], [.075, .05], [.04, .1], [.03, .16], [.05, .2], [.03, .26], [.025, .4], [.05, .46], [.02, .52], [.018, .74]], 20), lathe([[.02, .02], [.16, .05], [.2, .1], [.19, .1], [.15, .06], [.02, .035]], 28), lathe([[.02, .5], [.1, .52], [.13, .57], [.125, .57], [.09, .53]], 24));
  tq.push(new THREE.SphereGeometry(.052, 18, 12).scale(1, 1.25, 1).translate(0, .33, 0), new THREE.SphereGeometry(.03, 14, 10).translate(0, .6, 0), new THREE.SphereGeometry(.03, 14, 10).translate(0, -.04, 0));
  const tier = (n, R, y, up, s, off) => {
    for (let i = 0; i < n; i++) {
      const a = i / n * 2 * PI + off, c = Math.cos(a), k = Math.sin(a), P = (r, h) => V(c * r, h, k * r);
      cr.push(limb([P(.03, y + .06), P(R * .35, y - .05), P(R * .75, y - .06), P(R, y + up)], [.013, .012, .011, .012], 8, 18));
      const ty = y + up;
      cr.push(lathe([[.01, 0], [.06, .01], [.066, .018], [.02, .02]].map(p => [p[0] * s, p[1]]), 16).translate(c * R, ty, k * R));
      cr.push(surf((u, v) => { const an = u * 2 * PI, r = s * (.03 + .032 * Math.sin(v * 2.5) + .03 * v * v * v) * (1 + .08 * v * Math.cos(an * 8)); return [c * R + Math.cos(an) * r, ty + .025 + v * .19 * s, k * R + Math.sin(an) * r]; }, 32, 12, true, false));
      tq.push(new THREE.SphereGeometry(.02 * s, 12, 8).translate(c * R, ty - .012, k * R)); bulbs.push(M(c * R, ty + .08 * s, k * R, 0, 0, 0, s, s * 2.4, s));
      for (let d = 0; d < 7; d++) { const b = d / 7 * 2 * PI; drop(c * R + Math.cos(b) * .055 * s, ty - .035, k * R + Math.sin(b) * .055 * s, .8 * s); }
    }
  };
  tier(8, .43, .06, .1, 1, 0); tier(6, .22, .5, .07, .72, .3);
  for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI; for (let k = 0; k < 3; k++) drop(Math.cos(a) * (.18 - k * .045), .045 - k * .045, Math.sin(a) * (.18 - k * .045)); if (i % 2) drop(Math.cos(a) * .115, .5, Math.sin(a) * .115, .8); }
  mesh(merge(cr), m.crystal, g, q); mesh(merge(tq), m.turquoise, g, q);
  inst(new THREE.OctahedronGeometry(.0125, 0), m.gemFlat, drops, g); inst(new THREE.SphereGeometry(.013, 10, 8), m.lampWarm, bulbs, g);
  mesh(new THREE.CylinderGeometry(.006, .006, .6, 8), m.brass, g, { at: [0, 1.02, 0] });
  return g;
}
function ficus(x, z, m, g) {
  reseed(91); mesh(lathe([[0, 0], [.18, 0], [.24, .4], [.22, .42], [0, .38]], 28), m.white, g, { at: [x, 0, z] });
  const w = [], l = [];
  for (let i = 0; i < 5; i++) w.push(limb([V(x + rnd(-.05, .05), .35, z), V(x + rnd(-.1, .1), 1.1, z + rnd(-.1, .1)), V(x + rnd(-.2, .2), 2.1, z + rnd(-.15, .15))], [.02, .015, .008], 6, 8));
  for (let i = 0; i < 1700; i++) { const y = rnd(.75, 2.45), a = rnd(0, 6.28), r = (.3 + .2 * Math.sin(y * 7 + a * 2) * Math.sin(a * 3 + 1)) * Math.pow(Math.sin((y - .55) / 2.05 * PI), .5) * Math.sqrt(rnd(.1, 1)) + .03; l.push(M(x + Math.cos(a) * r, y, z + Math.sin(a) * r, PI * .7 + rnd(-.5, .5), -a + PI / 2, rnd(-.4, .4), rnd(.7, 1.2))); }
  mesh(merge(w), m.bark, g);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, .026, .05, .008, 0, .13, -.01, -.026, .05, .008], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(8), 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
  const k = inst(geo, m.leafIn, l, g, { cast: true }), c = new THREE.Color(); l.forEach((_, i) => k.setColorAt(i, c.setHSL(.29 + rnd(-.02, .02), .5, rnd(.05, .15))));
}

export function buildInterior(m) {
  reseed(41); setTess(.12);
  const g = new THREE.Group(), { x0, x1, z0, z1 } = ROOM, no = { cast: false }, heroes = {};
  m.leafIn = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35, side: THREE.DoubleSide });

  /* kabuk */
  const fl = new THREE.PlaneGeometry(x1 - x0, z1 + .3 - z0, 170, 166); fl.rotateX(-PI / 2); fl.translate((x0 + x1) / 2, 0, (z0 + z1 + .3) / 2); fl.userData.slab = [1, 1, 1]; mesh(worldUV(fl), m.marble, g, no);
  slab(x0, x1, H, H + .05, z0, z1, m.plaster, g);
  slab(x0 - .1, x0, 0, H, -8.05, z1, m.walnut, g); slab(x0 - .1, x0, 0, H, z0, -8.05, m.travertine, g);
  slab(x0, x1, 0, H, z0 - .1, z0, m.travertine, g); slab(x1, x1 + .1, 0, H, z0, z1, m.travertine, g);
  slab(x0, -2.15, 0, H, -.33, -.29, m.travertine, g); slab(DOOR.x1, x1, 0, H, -.33, -.29, m.travertine, g); slab(1.137, DOOR.x1, 2.66, H, -.33, -.29, m.travertine, g);
  slab(-2.15, 1.137, 0, H, -1.05, -.98, m.walnut, g); slab(-2.15, -2.115, 0, H, -1, -.3, m.walnut, g); slab(1.119, 1.137, 0, H, -1, -.3, m.walnut, g);
  // kapı kenarı ceviz pervaz
  slab(DOOR.x1, DOOR.x1 + .12, 0, 2.78, -.37, -.33, m.walnut, g); slab(1.137, DOOR.x1 + .12, 2.66, 2.78, -.37, -.33, m.walnut, g);
  // süpürgelik
  for (const q of [[x0, x1, z0, z0 + .02], [x1 - .02, x1, z0, z1], [DOOR.x1 + .12, x1, -.35, -.33]]) slab(q[0], q[1], 0, .1, q[2], q[3], m.marbleDark, g, no);
  // köşe kararmaları
  edge(x0, x1, 0, .5, V(0, 0, z0 + .004), 0, g); edge(x0, x1, H - .4, H, V(0, 0, z0 + .004), 0, g, true);
  edge(-10, 0, H - .5, H, V(x0 + .004, 0, -10), PI / 2 + PI * 0, g, true); edge(-.3 + .3, 9.7, 0, .5, V(x1 - .004, 0, z0), -PI / 2, g); edge(0, 9.7, H - .4, H, V(x1 - .004, 0, z0), -PI / 2, g, true);

  /* tavan */
  const cx = .7, cz = -5.3;
  const P = (a, b, c, d, w, y0, y1, mt) => { slab(a, b, y0, y1, c, c + w, mt, g, no); slab(a, b, y0, y1, d - w, d, mt, g, no); slab(a, a + w, y0, y1, c + w, d - w, mt, g, no); slab(b - w, b, y0, y1, c + w, d - w, mt, g, no); };
  slab(cx - 2.2, cx + 2.2, H - .02, H, cz - 1.8, cz + 1.8, m.lightPanel, g, no); P(cx - 2.34, cx + 2.34, cz - 1.94, cz + 1.94, .16, H - .09, H, m.walnutDark);
  for (const [r, w, h] of [[1.25, .15, .08], [.5, .14, .1]]) mesh(lathe([[r - w, 0], [r - w, -h], [r - w * .7, -h - .02], [r - .03, -h], [r, -h * .5], [r, 0]], 80), m.walnutDark, g, { at: [cx, H - .015, cz], cast: false }).scale.set(1.25, 1, 1);
  mesh(new THREE.CylinderGeometry(.37, .37, .02, 48), m.walnutDark, g, { at: [cx, H - .03, cz], cast: false }).scale.set(1.25, 1, 1);
  P(x0 + .75, x1 - .75, z0 + .85, -1.55, .24, H - .05, H, m.walnutDark);
  const led = []; const run = (n, f) => { for (let i = 0; i < n; i++) { const [x, z, r] = f(i / (n - 1)); if (i % 9 < 7) led.push(M(x, H - .052, z, 0, r + .5, 0)); } };
  run(80, t => [x0 + .87, -9 + t * 7.2, 0]); run(80, t => [x1 - .87, -9 + t * 7.2, 0]); run(90, t => [x0 + 1.1 + t * 7.9, z0 + .97, PI / 2]);
  inst(new THREE.BoxGeometry(.11, .006, .022), m.lamp, led, g);
  const dl = []; for (const x of [x0 + .38, x1 - .38]) for (let i = 0; i < 6; i++) dl.push(M(x, H - .006, -1.2 - i * 1.65)); for (let i = 0; i < 6; i++) dl.push(M(x0 + 1.6 + i * 1.45, H - .006, z0 + .42)); for (const x of [-2.55, 3.95]) for (const z of [-2.7, -5.3, -7.9]) dl.push(M(x, H - .006, z));
  inst(new THREE.CylinderGeometry(.085, .085, .01, 28), m.lamp, dl, g); inst(new THREE.TorusGeometry(.095, .012, 8, 32).rotateX(PI / 2), m.white, dl, g);
  slab(-2.95, -2.15, H - .05, H, -4.4, -3.6, m.white, g, no); for (const [a, b, c, d] of [[-2.85, -2.25, -4.33, -4.28], [-2.85, -2.25, -3.72, -3.67], [-2.88, -2.83, -4.25, -3.75], [-2.27, -2.22, -4.25, -3.75]]) slab(a, b, H - .053, H - .049, c, d, m.dark, g, no);
  const ch = chandelier(m); ch.position.set(cx, H - 1.32, cz); ch.scale.setScalar(1.08); g.add(ch);

  /* nişler */
  slab(x0, x0 + .3, .86, 1.02, -7.95, -1.6, m.walnut, g); slab(x0, x0 + .26, 0, .86, -7.95, -1.6, m.walnutDark, g);
  const bg = bust(), ids = ['gerdanlik', 'zincir', 'inci'];
  [-2.75, -4.8, -6.85].forEach((z, n) => {
    const k = new THREE.Group(); k.position.set(x0, 1.2, z); k.rotation.y = PI / 2; g.add(k); niche(1.62, .98, m, k);
    [-.58, -.24, .24, .58].forEach((x, i) => {
      const dark = (i + n) % 2, id = ids[(i + n) % 3], o = model(id, m, { bust: dark ? 'velvetBlack' : 'bust' }); o.position.set(x, 0, i % 3 ? .13 : .18); o.rotation.y = -x * .35; o.scale.setScalar(1.18 + (i % 2) * .22); k.add(o);
    });
    // zincir askıları
    const ov = []; for (const x of [-.41, .41]) for (let c = 0; c < 2; c++) for (let r = 0; r < 4; r++) ov.push(M(x - .05 + c * .1, .52 - r * .1, .07, .06, 0, 0, 1, 1.25, 1));
    inst(new THREE.TorusGeometry(.03, .006, 6, 26), m.gold, ov, k); inst(new THREE.CylinderGeometry(.021, .021, .006, 20).rotateX(PI / 2), m.silver, ov, k);
    const bx = [], rr = []; for (let i = 0; i < 11; i++) { const x = -.7 + i * .14; bx.push(M(x, .025, .28)); rr.push(M(x, .064, .28, -.15, 0, 0, 1.6)); }
    inst(new THREE.BoxGeometry(.06, .05, .05), m.tray, bx, k); inst(parts('tektas').silver, m.silver, rr, k); inst(parts('tektas').gem, m.gem, rr, k);
    const hid = ids[n], ho = model(hid, m, { bust: n ? 'velvetBlack' : 'bust' }); ho.position.set(0, .06, .2); ho.scale.setScalar(1.75); k.add(ho); heroes[hid] = ho;
    slab(-.17, .17, 0, .06, .1, .32, m.white, k);
  });

  // vitrinin iç yüzünde bir niş daha; arka duvardaki aynaya da yansır
  const F = new THREE.Group(); F.position.set(-.5, 1.15, -1.05); F.rotation.y = PI; g.add(F); niche(2.1, 1.05, m, F);
  [-.8, -.4, 0, .4, .8].forEach((x, i) => { const o = model(ids[i % 3], m, { bust: i % 2 ? 'velvetBlack' : 'bust' }); o.position.set(x, 0, .17); o.scale.setScalar(i === 2 ? 1.8 : 1.45); F.add(o); });

  /* L tezgâh */
  const A = new THREE.Group(); A.position.set(-2.75, 0, -5.15); A.rotation.y = PI / 2; g.add(A); counter(5.7, .72, m, A, (i, j) => ['tektas', 'alyans', 'bestas', 'halo'][(i + j) % 4]);
  const B = new THREE.Group(); B.position.set(-.95, 0, -8.36); g.add(B); counter(2.9, .7, m, B, (i, j) => ['halo', 'tektas', 'alyansBeyaz'][(i + j) % 3]);
  slab(-3.11, -2.39, 0, .92, -8.71, -7.99, m.walnut, g); slab(-3.13, -2.37, .92, .94, -8.73, -7.97, m.white, g);
  // süslü beyaz ayna
  const mir = new THREE.Group(); mir.position.set(-2.72, .94, -8.3); mir.rotation.y = .5; g.add(mir);
  const oval = (a, b) => { const s = new THREE.Shape(); s.absellipse(0, 0, a, b, 0, 2 * PI); return s; }, of = oval(.13, .19); of.holes.push(oval(.1, .16));
  mesh(new THREE.ExtrudeGeometry(of, { depth: .02, bevelSize: .012, bevelThickness: .012, bevelSegments: 3, curveSegments: 32 }), m.white, mir, { at: [0, .27, 0] }); mesh(new THREE.ShapeGeometry(oval(.105, .165), 32), m.mirror, mir, { at: [0, .27, .008] });
  mesh(merge([...[-.05, 0, .05].map((x, i) => new THREE.SphereGeometry(i === 1 ? .035 : .024, 14, 10).translate(x, i === 1 ? .515 : .485, .01)), lathe([[0, 0], [.1, 0], [.08, .03], [.03, .05], [.025, .08]], 24)]), m.white, mir);
  // tezgâhtaki öne çıkan yüzükler
  const stand = (id, px, py, pz, ry, sc, dark) => {
    const s = new THREE.Group(); s.position.set(px, py, pz); s.rotation.y = ry; g.add(s);
    mesh(lathe([[0, 0], [.055, 0], [.055, .012], [.02, .02], [.016, .035], [.03, .045], [.03, .052], [0, .052]], 28), dark ? m.velvetBlack : m.white, s);
    const o = model(id, m), b = new THREE.Box3().setFromObject(o); o.scale.setScalar(sc); o.position.y = .05 - b.min.y * sc; s.add(o); heroes[id] = o; ao(.16, .16, 0, .002, 0, s);
  };
  stand('alyans', -2.62, 1.098, -4.75, PI / 2, 4.6); stand('bestas', -2.62, 1.098, -5.55, PI / 2, 4.6);

  /* arka duvar: ayna, ceviz kolon + kapı, hasır pano */
  const zb = z0; const glass = mesh(new THREE.PlaneGeometry(1.75, 1.35), m.mirrorBack = new THREE.MeshBasicMaterial({ color: 0xffffff }), g, { at: [.125, 1.525, zb + .05], cast: false, receive: false });
  for (const q of [[-.85, 1.1, 2.18, 2.3], [-.85, 1.1, .75, .87], [-.85, -.73, .87, 2.18], [.98, 1.1, .87, 2.18]]) slab(...q, zb, zb + .12, m.walnut, g);
  slab(1.35, 1.6, 0, H, zb, zb + .14, m.walnut, g); slab(2.45, 2.7, 0, H, zb, zb + .14, m.walnut, g); slab(1.6, 2.45, 2.12, H, zb, zb + .14, m.walnut, g); slab(1.6, 2.45, 0, 2.12, zb, zb + .03, m.dark, g);
  slab(3.05, 5.35, 1.15, 2.6, zb, zb + .05, m.weave, g); for (const q of [[2.95, 5.45, 2.56, 2.7], [2.95, 5.45, 1.05, 1.19], [2.95, 3.09, 1.19, 2.56], [5.31, 5.45, 1.19, 2.56]]) slab(...q, zb, zb + .11, m.walnut, g);
  const lg = logoGeometry(5), ls = 1.85 / 430; lg.scale(ls, ls, ls); mesh(lg, m.goldSatin, g, { at: [4.2, 1.95, zb + .06] });
  ficus(-1.6, -9.5, m, g);

  /* orta vitrin masası */
  const C = new THREE.Group(); C.position.set(1.35, 0, -5.35); C.rotation.y = -.12; g.add(C);
  slab(-.82, .82, .76, .92, -.47, .47, m.walnut, C); slab(-.84, .84, .9, .925, -.49, .49, m.walnutDark, C); mesh(new THREE.SphereGeometry(.012, 12, 8), m.brass, C, { at: [0, .84, .475] });
  glassCase(1.62, .2, .92, .925, m, C, { back: true }); trays(1.5, .82, .925, 5, 3, m, C, true, (i, j) => ['halo', 'tektas', 'bestas'][(i + j) % 3]);
  const lg4 = []; for (const x of [-1, 1]) for (const z of [-1, 1]) lg4.push(limb([V(x * .68, .78, z * .36), V(x * .74, .62, z * .4), V(x * .66, .3, z * .34), V(x * .73, .015, z * .4)], [.042, .04, .022, .026], 12, 22));
  mesh(merge(lg4), m.cream, C); ao(2, 1.3, 0, .005, 0, C);
  const put = (id, dx, dz, sc, ry) => { const p = V(dx, 1.133, dz).applyAxisAngle(V(0, 1, 0), -.12).add(C.position); stand(id, p.x, p.y, p.z, ry, sc, true); };
  put('tektas', -.52, 0, 4.8, .1); put('halo', -.17, 0, 4.8, 0); put('kupe', .19, 0, 3.2, 0); put('suyolu', .56, 0, 2, -.1);

  /* sağ duvar: bilezik nişi */
  const K = new THREE.Group(); K.position.set(x1, 1.1, -4.3); K.rotation.y = -PI / 2; g.add(K); niche(2.1, 1.05, m, K); slab(-1.35, 1.35, -1.1, -.1, 0, .3, m.walnut, K); slab(-1.45, 1.45, 1.15, 1.75, 0, .04, m.walnut, K);
  const rod = [], bn = []; for (let r = 0; r < 3; r++) for (const x of [-.68, 0, .68]) { rod.push(M(x, .84 - r * .125, .12, 0, 0, PI / 2)); for (let i = 0; i < 24; i++) bn.push(M(x - .25 + i * .0218, .84 - r * .125, .12, 0, PI / 2, rnd(0, 6), 1.18)); }
  inst(new THREE.CylinderGeometry(.03, .03, .58, 14), m.tray, rod, K); inst(new THREE.TorusGeometry(.0335, .0062, 8, 34), m.gold, bn, K);
  [['burma', -.64], ['ajda', 0], ['hasir', .64]].forEach(([id, x]) => {
    const o = model(id, m); slab(x - .15, x + .15, 0, .1, .1, .3, m.white, K); o.scale.setScalar(3); o.position.set(x, .205, .2); o.rotation.y = .5; K.add(o); heroes[id] = o;
  });

  /* satış masası + koltuklar */
  const D = new THREE.Group(); D.position.set(4.05, 0, -8.15); g.add(D);
  slab(-1.2, 1.2, .08, .78, -.36, .36, m.walnutDark, D); slab(-1.15, 1.15, 0, .08, -.32, .32, m.marbleDark, D); slab(-1.24, 1.24, .78, .83, -.4, .4, m.walnutDark, D); ao(2.8, 1.1, 0, .005, 0, D);
  glassCase(2.4, .14, .72, .83, m, D, { back: true }); 
  const cn = [], br = []; slab(-1.12, 1.12, .83, .85, -.3, .3, m.velvetBlack, D);
  for (let i = 0; i < 26; i++) for (let j = 0; j < 5; j++) (i % 13 < 9 ? cn : br).push(M(-1.05 + i * .084, .857, -.23 + j * .115, -PI / 2 + .12, 0, 0, i % 13 < 9 ? 2.6 : 2.4));
  for (const [id, l] of [['ceyrek', cn], ['kulce', br]]) for (const [k, geo] of Object.entries(parts(id))) inst(geo, m[k], l, D);
  stand('ceyrek', 3.7, .978, -8.05, 0, 5, true); stand('kulce', 4.35, .978, -8.05, 0, 4.4, true);
  for (const [x, z, r, h] of [[3.35, -7.05, PI + .35, 0], [4.8, -7.05, PI - .35, 0], [4.05, -9.05, 0, 1]]) { const c = chair(m, h); c.position.set(x, 0, z); c.rotation.y = r; g.add(c); }

  // yürürken girilmeyecek alanlar [x0,x1,z0,z1]
  const solids = [[-4.6, -2.38, -8.8, -2.25], [-3.2, .55, -8.8, -7.95], [.45, 2.25, -5.95, -4.75], [2.8, 5.3, -8.6, -7.7], [3, 3.75, -7.5, -6.7], [4.4, 5.2, -7.5, -6.7], [5.2, 5.6, -5.8, -2.8], [-2.2, 1.12, -1.1, 0]];
  bake(g, [glass, ...Object.values(heroes)]);
  // ışık hesabı için armatürler: k = kandela, dir = baktığı yön
  const W = [1, .87, .7], N = [1, .93, .82], lights = [{ t: 'panel', c: [cx, H - .03, cz], w: 4.3, d: 3.5, L: 1.2, col: [1, .91, .78] }], q = new THREE.Vector3();
  for (const o of dl) { q.setFromMatrixPosition(o); lights.push({ t: 'spot', p: q.toArray(), dir: [0, -1, 0], pow: 5, k: 3.4, r: .08, col: W }); }
  for (const [a, b] of [[[x0 + .87, -9], [x0 + .87, -1.8]], [[x1 - .87, -9], [x1 - .87, -1.8]], [[x0 + 1.1, z0 + .97], [x0 + 9, z0 + .97]]]) for (let i = 0; i < 6; i++) { const L = t => [a[0] + (b[0] - a[0]) * t, H - .07, a[1] + (b[1] - a[1]) * t]; lights.push({ t: 'line', a: L(i / 6), b: L((i + 1) / 6), dir: [0, -1, 0], pow: 1, k: .55, col: N }); }
  const nl = (a, b, k) => lights.push({ t: 'line', a, b, dir: [0, -1, 0], pow: 1, k, col: N });
  for (const z of [-2.75, -4.8, -6.85]) nl([x0 + .27, 2.165, z - .75], [x0 + .27, 2.165, z + .75], .62);
  nl([-1.45, 2.185, -1.32], [.45, 2.185, -1.32], .7); nl([x1 - .27, 2.135, -5.25], [x1 - .27, 2.135, -3.35], .7);
  lights.push({ t: 'ball', p: [cx, H - .95, cz], r: .42, k: .7, col: [1, .78, .5] });
  return { group: g, heroes, solids, glass, lights };
}
