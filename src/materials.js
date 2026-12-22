import * as THREE from 'three';
import { canvas, tex, paint, normalFrom, rnd, reseed } from './kit.js';
import { glassMaterial } from './glass.js';

export function makeMaterials(X = {}) {
  reseed(11);
  const m = {}, kadife = X.velvet ? { map: X.velvet.map, normalMap: X.velvet.normalMap } : {};
  const std = o => new THREE.MeshStandardMaterial(o);

  /* dış */
  m.stone = std({ ...X.stone, roughness: 1 });
  m.paving = std({ ...X.paving, roughness: 1 });
  m.black = std({ color: 0x0c0d10, roughness: .34, metalness: .2 });
  m.blackMatte = std({ color: 0x08080a, roughness: .7 });
  m.brass = std({ color: 0xd9a650, roughness: .28, metalness: 1 });
  m.sign = std({ color: 0xf3d6a8, roughness: .38, metalness: .55, emissive: 0xffc67a, emissiveIntensity: .55 });
  m.pot = std({ color: 0x33363a, roughness: .62 });
  m.white = std({ color: 0xf2efe9, roughness: .42 });
  m.bark = std({ ...X.bark, roughness: 1 });
  m.leaf = std({ color: 0xffffff, roughness: .6, side: THREE.DoubleSide });
  m.soil = std({ color: 0x3b2c20, roughness: 1 });

  /* iç */
  m.walnut = std({ ...X.walnut, roughness: 1 });
  m.walnutDark = std({ ...X.walnut, color: 0xa08a7e, roughness: .9 });
  m.travertine = std({ ...X.travertine, roughness: 1 });
  m.marble = std({ ...X.marble, roughness: 1 });
  m.marbleDark = std({ color: 0x33231a, roughness: .2 });
  m.plaster = std({ color: 0xf3efe8, roughness: .9 });
  m.cream = std({ color: 0xece4d6, roughness: .38 });
  m.weave = (() => {
    const t = canvas(512, 512, g => {
      g.fillStyle = '#8d7657'; g.fillRect(0, 0, 512, 512); const s = 64, tas = X.travertine?.map.image; // çubuklar gerçek travertenden kesilir
      if (tas) { g.fillStyle = '#6d583e'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) for (let k = 0; k < 2; k++) { const d = (x + y) % 2, w = d ? s - 3 : 29, h = d ? 29 : s - 3, q = tas.width / 2048 * 2.4; g.filter = `brightness(${rnd(.84, 1.06)})`; g.drawImage(tas, rnd(0, tas.width - w * q), rnd(0, tas.height - h * q), w * q, h * q, x * s + 1.5 + (d ? 0 : k * 32), y * s + 1.5 + (d ? k * 32 : 0), w, h); } g.filter = 'none'; return; }
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) for (let k = 0; k < 2; k++) {
        const f = rnd(0, 26); g.fillStyle = `rgb(${204 + f | 0},${182 + f | 0},${150 + f | 0})`;
        (x + y) % 2 ? g.fillRect(x * s + 2, y * s + 2 + k * 32, s - 4, 28) : g.fillRect(x * s + 2 + k * 32, y * s + 2, 28, s - 4);
      }
    });
    const k = tex(t, .62); return std({ map: k, bumpMap: k, bumpScale: 3, roughness: .5 });
  })();
  const tuftH = (u, v) => Math.pow(Math.abs(Math.sin((u + v) * Math.PI * 2) * Math.sin((u - v) * Math.PI * 2)), .42);
  const tuftN = () => tex(normalFrom(256, tuftH, 9), .34, .34, false);
  const tuftC = tex(paint(256, (x, y) => { const h = .72 + .28 * tuftH(x / 256, y / 256); return [255 * h, 252 * h, 244 * h]; }), .34);
  m.tuft = std({ map: tuftC, normalMap: tuftN(), roughness: .45, emissive: 0xfff0d8, emissiveMap: tuftC, emissiveIntensity: .1 });
  m.navy = new THREE.MeshPhysicalMaterial({ map: kadife.map || null, color: 0x0c2342, roughness: .75, sheen: 1, sheenColor: new THREE.Color(0x3f6da0), sheenRoughness: .4, normalMap: tuftN(), normalScale: new THREE.Vector2(.55, .55) });
  m.navyPlain = new THREE.MeshPhysicalMaterial({ ...kadife, color: 0x0c2342, roughness: .75, sheen: 1, sheenColor: new THREE.Color(0x3f6da0), sheenRoughness: .4 });
  // germe tavan: arkasındaki LED'lerin yumuşak izi belli olur, bembeyaz patlamaz
  m.lightPanel = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, .91, .77), map: tex(paint(128, (x, y) => { const k = 226 + 29 * Math.pow(.5 - .5 * Math.cos(x / 64 * Math.PI), 1) * (.5 - .5 * Math.cos(y / 64 * Math.PI)); return [k, k, k]; }), .5) });
  m.lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 2.25, 1.85) });
  m.lampWarm = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.5, 1.3) });
  m.creamWarm = std({ color: 0xd9b678, roughness: .7, emissive: 0xc98a35, emissiveIntensity: .1 });
  m.dark = std({ color: 0x0b0909, roughness: .9 });
  m.mirror = std({ color: 0xe8e8e8, roughness: .02, metalness: 1 });
  m.tray = std({ ...kadife, color: 0xfaf5ea, roughness: .85 });
  m.trayDark = std({ ...kadife, color: 0x5a463a, roughness: .85 });
  m.velvetBlack = std({ ...kadife, color: 0x15120f, roughness: .85 });
  m.bust = std({ color: 0xe9dcc4, roughness: .7 });
  m.bustGold = std({ color: 0xe0c08a, roughness: .7 });
  m.crystal = glassMaterial(3);
  m.turquoise = std({ color: 0x1f8f92, roughness: .06, metalness: .3, transparent: true, opacity: .82 });
  m.glass = glassMaterial(0);
  m.glassEdge = glassMaterial(2);
  m.shopGlass = glassMaterial(1);

  /* mücevher */
  m.gold = std({ color: 0xf7bf58, roughness: .17, metalness: 1 });
  m.goldSatin = std({ color: 0xf2b84e, roughness: .34, metalness: 1 });
  m.silver = std({ color: 0xe9e8e6, roughness: .1, metalness: 1 });
  m.gem = std({ color: 0xffffff, roughness: 0, metalness: 1, flatShading: true });
  m.gemFlat = m.gem.clone();
  m.pearl = new THREE.MeshPhysicalMaterial({ color: 0xf6ece0, roughness: .22, clearcoat: 1, clearcoatRoughness: .1, sheen: .6, sheenColor: new THREE.Color(0xffd9e0) });
  for (const k of Object.values(m)) if (k.isMeshStandardMaterial && !k.transparent) k.side = THREE.DoubleSide;
  for (const [k, v] of Object.entries(m)) v.name = k;
  return m;
}
