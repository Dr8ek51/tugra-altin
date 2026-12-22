import * as THREE from 'three';
import './style.css';
import { V, LIGHT } from './kit.js';
import { patchBaked, patchGem } from './shade.js';
import { makePost } from './post.js';
import { makeMaterials } from './materials.js';
import { loadTextures } from './textures.js';
import { glassUniforms, MEYDAN, PROBE } from './glass.js';
import { addReliefMaterials, model, logoSVG } from './jewelry.js';
import { buildExterior } from './exterior.js';
import { buildInterior, ROOM } from './interior.js';

const $ = s => document.querySelector(s), D = window.TUGRA || { urunler: {} }, U = D.urunler;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
document.querySelectorAll('[data-logo]').forEach(e => { e.innerHTML = logoSVG(); });

const STATIONS = [
  { id: 'genel', ad: 'Salon', at: [1.75, 1.62, -1.75], look: [-.55, 1.5, -6.6], u: [] },
  { id: 'kolye', ad: 'Kolye', at: [-1.75, 1.62, -4.8], look: [-4.6, 1.55, -4.8], u: ['gerdanlik', 'zincir', 'inci'] },
  { id: 'yuzuk', ad: 'Yüzük', at: [-1.72, 1.66, -5.1], look: [-2.75, 1.0, -5.15], u: ['alyans', 'bestas'] },
  { id: 'pirlanta', ad: 'Pırlanta', at: [1.25, 1.72, -4.12], look: [1.36, .98, -5.4], u: ['tektas', 'halo', 'kupe', 'suyolu'] },
  { id: 'bilezik', ad: 'Bilezik', at: [3.55, 1.6, -4.3], look: [5.6, 1.45, -4.3], u: ['burma', 'ajda', 'hasir'] },
  { id: 'altin', ad: 'Altın', at: [4.05, 1.62, -7.0], look: [4.03, .92, -8.2], u: ['ceyrek', 'kulce'] }
];

// Dik ekranda (telefon) duraklar biraz geriden bakar ki ürünler kadraja sığsın
for (const s of STATIONS) s.yakin = s.at;
function stations() { for (const s of STATIONS.slice(1)) { const [x, y, z] = s.yakin, dx = x - s.look[0], dz = z - s.look[2], l = Math.hypot(dx, dz), k = innerWidth < innerHeight ? .75 : 0; s.at = [x + dx / l * k, y, z + dz / l * k]; } }
stations();

/* ---------- sahne ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#sahne'), antialias: false, powerPreference: 'high-performance' }); }
catch (e) { document.body.classList.add('yok'); throw e; }
renderer.toneMapping = THREE.NoToneMapping; // ton eşleme post.js içinde
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.autoClear = false;
let dpr = Math.min(devicePixelRatio, touch ? 1.75 : 1.5);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x2c3650);
const cam = new THREE.PerspectiveCamera(40, 1, .05, 70); cam.rotation.order = 'YXZ';
const over = new THREE.Scene(), ocam = new THREE.PerspectiveCamera(32, 1, .1, 20); ocam.position.z = 5;
const veil = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x07070a, transparent: true, opacity: 0, depthWrite: false })); veil.position.z = -6; over.add(veil);

const post = makePost(renderer, scene, cam, over, ocam);
let ext, inn, mats, heroList = [];
const tick = () => new Promise(r => setTimeout(r, 0));
const say = (p) => { $('#yukle i').style.transform = `scaleX(${p})`; };

function skyEnv(pm) { // açık hava yansıması
  const s = new THREE.Scene(), b = (c, i, x, y, z, w, h, d) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); k.position.set(x, y, z); s.add(k); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(40, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: glassUniforms, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: `uniform sampler2D uMeydan; varying vec3 d; ${MEYDAN} void main() { gl_FragColor = vec4( meydan( uMeydan, normalize( d ) ), 1. ); }` }))); 
  const t = pm.fromScene(s, .02).texture; return t;
}
function studioEnv(pm) { // takılar için kontrastlı stüdyo ışığı
  const s = new THREE.Scene(); s.background = new THREE.Color(0x15100c);
  const b = (c, i, x, y, z, w, h) => { const k = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); k.position.set(x, y, z); k.lookAt(0, 0, 0); s.add(k); };
  b(0xfff3e0, 9, 0, 6, 1, 7, 3); b(0xffffff, 7, -6, 1.5, 3, 2, 6); b(0xffe2b8, 5, 6, 0, 2, 1.6, 6); b(0xffffff, 3, 0, 1, 7, 5, 1.2); b(0x9a6a3a, 1.2, 0, -6, 0, 12, 12); b(0xffffff, 5, 3, 3, -6, 2, 3); b(0xffd9a0, 3, -4, -1, -6, 1.5, 4);
  b(0xffeed6, 1.5, 0, .5, 9, 11, 7);
  for (let i = 0; i < 14; i++) b(0xffffff, 14, Math.cos(i * 2.4) * 7, 2 + (i % 5), Math.sin(i * 2.4) * 7, .35, .35);
  return pm.fromScene(s, 0).texture;
}
const setEnv = (g, t, k) => g.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.material.envMap = t; o.material.envMapIntensity = k; } });
// Aynı malzeme dışarıda ve içeride farklı yansıma alsın
function isolate(g, oda) {
  const c = new Map(); g.traverse(o => { if (!o.isMesh || o.material.isShaderMaterial) return; const f = o.userData.firin && !!LIGHT.data, k = o.material.uuid + f;
    if (!c.has(k)) { const m = o.material.clone(); if (m.name === 'gem') patchGem(m); else if (f) { if (m.name === 'marble') { m.userData.refl = refl.u; refl.floor = o; } m.userData.oda = oda; patchBaked(m); } c.set(k, m); }
    o.material = c.get(k); });
}
// Zemindeki yansıma: oda, zeminin altından aynalanmış kamerayla çizilir
const refl = { u: { uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uReflOn: { value: 0 } }, on: !touch, cam: new THREE.PerspectiveCamera(), rt: null, floor: null, hide: [] };
const MY = new THREE.Matrix4().makeScale(1, -1, 1);
function reflect() {
  const want = refl.on && refl.floor && p > .3 && showT < 1; refl.u.uReflOn.value = want ? 1 : refl.u.uReflOn.value * (showT >= 1 ? 1 : 0); if (!want) return;
  if (!refl.rt) { refl.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); refl.u.uRefl.value = refl.rt.texture; }
  const w = Math.round(innerWidth * dpr * .5), h = Math.round(innerHeight * dpr * .5); if (refl.rt.width !== w || refl.rt.height !== h) refl.rt.setSize(w, h);
  cam.updateMatrixWorld(); const c = refl.cam; c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.matrixWorld.copy(MY).multiply(cam.matrixWorld).multiply(MY); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  refl.u.uReflM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  refl.floor.visible = false; ext.group.visible = p < .9; refl.hide.forEach(o => { o.visible = false; });
  renderer.setRenderTarget(refl.rt); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(null);
  refl.floor.visible = ext.group.visible = true; refl.hide.forEach(o => { o.visible = smallOn; });
}

// Arka duvardaki ayna: girişten bakan gözün göreceği yansıma bir kez çizilir
function mirror() {
  const k = inn.glass, c = k.position, e = V(STATIONS[0].at[0], 1.62, 2 * c.z - STATIONS[0].at[2]), n = c.z - e.z + .02, w = 1.75 / 2, h = 1.35 / 2;
  const q = new THREE.PerspectiveCamera(); q.position.copy(e); q.rotation.y = Math.PI; q.updateMatrixWorld();
  q.projectionMatrix.makePerspective(-(c.x + w - e.x), -(c.x - w - e.x), c.y + h - e.y, c.y - h - e.y, n, 40); q.projectionMatrixInverse.copy(q.projectionMatrix).invert();
  const t = new THREE.WebGLRenderTarget(1024, 790, { type: THREE.HalfFloatType, samples: 4 }); t.texture.wrapS = THREE.RepeatWrapping; t.texture.repeat.x = -1; k.visible = false;
  renderer.setRenderTarget(t); renderer.clear(); renderer.render(scene, q); renderer.setRenderTarget(null); k.visible = true;
  k.material.map = t.texture; k.material.color.set(0xd9d2c8); k.material.needsUpdate = true;
}

async function build() {
  await document.fonts.load('600 40px Barlow', 'TUĞRA').catch(() => {});
  say(.1); await tick(); { const b = window.TUGRA_ISIK && atob(window.TUGRA_ISIK), n = b ? b.length / 3 : 0; if (n) { const d = LIGHT.data = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { d[i * 4] = b.charCodeAt(i * 3); d[i * 4 + 1] = b.charCodeAt(i * 3 + 1); d[i * 4 + 2] = b.charCodeAt(i * 3 + 2); } window.TUGRA_ISIK = null; } }
  const X = await loadTextures(touch); glassUniforms.uMeydan.value = X.piazza; say(.3); await tick(); mats = makeMaterials(X); addReliefMaterials(mats);
  say(.4); await tick(); ext = buildExterior(mats); scene.add(ext.group);
  say(.7); await tick(); inn = buildInterior(mats); scene.add(inn.group);
  if (LIGHT.data && LIGHT.at * 4 !== LIGHT.data.length) console.warn('isik.js güncel değil; araclar/bake.mjs yeniden çalıştırılmalı', LIGHT.at, LIGHT.data.length / 4);
  isolate(ext.group); isolate(inn.group, true); patchGem(mats.gem);
  const sun = new THREE.DirectionalLight(0x9db2e0, .5); sun.position.set(-7, 14.5, 13); sun.target.position.set(0, 1.5, -2); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 14, bottom: -10, near: 1, far: 48 }); sun.shadow.mapSize.setScalar(touch ? 1024 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .025; sun.shadow.radius = 2; scene.add(sun, sun.target);
  for (const x of [-1.45, -.5, .45]) scene.add(new THREE.PointLight(0xffc987, 3.4, 2.6, 2).translateX(x).translateY(2.2).translateZ(-.1)); // vitrin parıltısı (hesaplanmayan takılar için)
  for (const [x, y, z, k, d] of [[.09, 4.3, 2.1, 3.4, 4.2], [-3, .5, 1.5, 2.2, 3], [2.4, .5, 1.5, 2.2, 3], [-6.3, .7, 3.2, 7, 5], [6.3, .7, 3.2, 7, 5]]) scene.add(new THREE.PointLight(0xffb86b, k, d, 2).translateX(x).translateY(y).translateZ(z)); // tabela, şimşir ve ağaç aydınlatması
  const pm = new THREE.PMREMGenerator(renderer), sky = skyEnv(pm), studio = studioEnv(pm);
  setEnv(ext.group, sky, 1); setEnv(inn.group, studio, .5);
  renderer.shadowMap.needsUpdate = true;
  say(.8); await tick(); await renderer.compileAsync(scene, cam); say(.9); await tick(); // gölgelendiriciler paralel derlenir, sayfa donmaz
  // Dükkânın kendisini yansıma haritasına çek: parke, cam ve altın gerçek odayı yansıtır
  const cam3 = []; scene.traverse(o => { if (o.material?.isShaderMaterial) { cam3.push(o); o.visible = false; } });
  ext.group.visible = false; const bg = scene.background; scene.background = new THREE.Color(0x4a4a58);
  const room = pm.fromScene(scene, 0, .1, 30, { size: 256, position: V(...PROBE) }).texture;
  ext.group.visible = true; scene.background = bg;
  setEnv(inn.group, room, 1);
  inn.group.traverse(o => { const n = o.material; if (n?.metalness === 1 && n.name !== 'mirror') n.envMapIntensity = 1.6; }); // oda loş, takılar parlak kalsın
  // Camlar için keskin oda görüntüsü (kapıdan görünen sokakla birlikte)
  const kc = new THREE.WebGLCubeRenderTarget(touch ? 512 : 1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(.1, 40, kc); cc.position.set(...PROBE); cc.update(renderer, scene);
  glassUniforms.uOda.value = kc.texture; cam3.forEach(o => { o.visible = true; }); mirror();
  over.environment = studio;
  // vitrin içi sıcak ışıkta
  ext.group.traverse(o => { const n = o.material; if (o.isInstancedMesh && n?.metalness === 1) { n.envMap = room; n.envMapIntensity = 1.3; } });
  for (const [id, o] of Object.entries(inn.heroes)) if (U[id]) { o.traverse(k => { k.userData.id = id; }); heroList.push(o); }
  ext.group.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); }); ext.door.matrixAutoUpdate = true;
  inn.group.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); });
  renderer.shadowMap.needsUpdate = true;
  inn.group.traverse(o => { if (o.userData.kucuk) { small.push(o); refl.hide.push(o); } });
  inn.group.updateMatrixWorld(true); makeMarkers();
  resize(); draw(); say(1);
}

/* ---------- kamera ---------- */
const posPath = new THREE.CatmullRomCurve3([V(0, 2, 11.6), V(.45, 1.88, 7.2), V(1.3, 1.7, 3.2), V(1.535, 1.64, 1), V(1.55, 1.62, -.6), V(...STATIONS[0].at)], false, 'centripetal');
const lookPath = new THREE.CatmullRomCurve3([V(0, 2.55, 0), V(.5, 2.1, -1), V(1.4, 1.65, -3), V(1.4, 1.55, -5.5), V(.6, 1.5, -6.2), V(...STATIONS[0].look)], false, 'centripetal');
let mode = 'dis'; // dis | yol | ic | git | incele
let p = 0, pt = 0, auto = 0, station = null, trip = null;
let yaw = 0, pitch = 0, yT = 0, pT = 0, mx = 0, my = 0, smx = 0, smy = 0;
const pos = V(0, 2, 11.6), look = V(0, 0, 0), keys = new Set();
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angles = (from, to) => { const d = to.clone().sub(from); return [Math.atan2(-d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))]; };
const near = (a, b) => b + Math.atan2(Math.sin(a - b), Math.cos(a - b)); // a'yı b'ye en yakın tura getir

function resize() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); post.c.setPixelRatio(dpr); post.c.setSize(w, h); post.grade.uniforms.uA.value = w / h;
  const dik = w / h < 1.1; lookPath.points[0].set(dik ? 0 : -1.75, dik ? .95 : 1.98, 0); posPath.points[0].set(dik ? 0 : -.5, dik ? 1.9 : 1.75, 11.2); // girişte yazıya yer aç
  cam.aspect = ocam.aspect = w / h; ocam.updateProjectionMatrix(); fov();
}
function fov() {
  const a = innerWidth / innerHeight, o = a > 1.35 ? 40 : 2 * Math.atan(Math.tan(20 * Math.PI / 180) * Math.min(1.7, 1.35 / a)) * 180 / Math.PI, i = a > 1 ? 58 : 74;
  cam.fov = o + (i - o) * smooth(.35, 1, p); cam.updateProjectionMatrix();
}
addEventListener('resize', () => { stations(); resize(); imlec(); });

function setMode(k) { mode = k; document.body.dataset.mod = k; }
let hedef = null, peek = 0, peekT = 0; // girişten doğrudan gidilecek durak; kapının aralanması
function enter(s) { if (mode === 'dis' || mode === 'yol') { hedef = s?.at ? s : null; auto = 1; if (calm) cut(() => { p = pt = 1; arrive(); }); else setMode('yol'); } }
function cut(fn) { document.body.classList.add('karart'); setTimeout(() => { fn(); document.body.classList.remove('karart'); }, 260); }
function arrive() { auto = 0; setMode('ic'); setStation(STATIONS[0]); pos.set(...STATIONS[0].at); [yaw, pitch] = angles(pos, V(...STATIONS[0].look)); yT = yaw; pT = pitch; if (hedef && hedef !== STATIONS[0]) { const h = hedef; hedef = null; go(h); } }
function leave() {
  const out = () => { station = null; marks(); auto = -1; pt = p = 1; setMode('yol'); };
  if (calm) return cut(() => { p = pt = 0; station = null; marks(); auto = 0; setMode('dis'); });
  go(STATIONS[0], out);
}
function imlec() { // menüdeki altın işaret, bulunulan durağın altına kayar
  const b = $('#duraklar [aria-current=true]'), i = $('#imlec'), d = $('#duraklar'); i.style.opacity = b ? 1 : 0; if (!b) return;
  i.style.transform = `translateX(${b.offsetLeft + b.offsetWidth / 2}px)`; d.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - d.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' });
}
function setStation(s) { station = s; document.querySelectorAll('#duraklar button').forEach(b => b.setAttribute('aria-current', b.dataset.id === s?.id ? 'true' : 'false')); imlec(); marks(); }
const blocked = (x, z, r = .22) => x < ROOM.x0 + .3 || x > ROOM.x1 - .3 || z > -.65 || z < ROOM.z0 + .3 || inn.solids.some(s => x > s[0] - r && x < s[1] + r && z > s[2] - r && z < s[3] + r);
function go(s, done) {
  if (mode === 'incele') closeItem(true);
  const a = pos.clone(), b = V(...s.at), pts = [a];
  // düz hat orta masanın üstünden geçiyorsa önünden dolaş
  let hit = false; for (let i = 1; i < 12; i++) { const q = a.clone().lerp(b, i / 12); if (q.x > .3 && q.x < 2.4 && q.z > -6.1 && q.z < -4.6) hit = true; }
  if (hit) { if (Math.min(a.z, b.z) < -6.2) pts.push(Math.min(a.x, b.x) < .3 && Math.max(a.x, b.x) < 3 ? V(-.2, 1.64, -5.6) : V(2.75, 1.64, -5.6)); else pts.push(V(1.3, 1.64, -3.7)); }
  pts.push(b);
  const [y, q] = angles(b, V(...s.look)), len = pts.slice(1).reduce((n, v, i) => n + v.distanceTo(pts[i]), 0);
  setStation(s); $('#isaretler').classList.add('gizli');
  const end = () => { pos.copy(b); yaw = yT = y; pitch = pT = q; trip = null; setMode('ic'); $('#isaretler').classList.remove('gizli'); done?.(); };
  if (calm) return cut(end);
  yaw = near(yaw, y); trip = { c: pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, 'centripetal') : new THREE.LineCurve3(a, b), t: 0, d: clamp(.7 + len * .32, 1, 3.2), y0: yaw, p0: pitch, y1: y, p1: q, end }; setMode('git');
}
function walkTo(x, z) {
  if (blocked(x, z)) return;
  const b = V(x, 1.62, z), a = pos.clone(); for (let i = 1; i <= 20; i++) { const q = a.clone().lerp(b, i / 20); if (blocked(q.x, q.z, .12)) return; }
  setStation(null); trip = { c: new THREE.LineCurve3(a, b), t: 0, d: calm ? .01 : clamp(.5 + a.distanceTo(b) * .35, .6, 2.6), y0: null, end: () => { trip = null; setMode('ic'); } }; setMode('git');
}

/* ---------- işaretler ---------- */
const markers = {};
function makeMarkers() {
  for (const s of STATIONS) for (const id of s.u) {
    if (!inn.heroes[id] || !U[id]) continue;
    const b = document.createElement('button'), bx = new THREE.Box3().setFromObject(inn.heroes[id]); b.type = 'button'; b.className = 'isaret'; b.textContent = U[id].ad; b.hidden = true; b.onclick = () => openItem(id, b);
    $('#isaretler').append(b); markers[id] = { b, at: V((bx.min.x + bx.max.x) / 2, bx.min.y, (bx.min.z + bx.max.z) / 2), top: bx.max.y };
  }
}
function marks() { for (const [id, k] of Object.entries(markers)) k.b.hidden = !station?.u.includes(id); }
const _v = V(0, 0, 0);
function placeMarks() {
  if (!station || (mode !== 'ic' && mode !== 'git')) return;
  let row = 0, prev = [];
  for (const id of station.u) {
    const k = markers[id]; if (!k) continue; _v.copy(k.at).project(cam);
    const dik = innerWidth < innerHeight, on = _v.z < 1 && Math.abs(_v.x) < (dik ? 9 : 1.05); // dik ekranda kadraj dışındakiler kenara yaslanır k.b.style.visibility = on ? '' : 'hidden'; if (!on) continue;
    const w = k.b.offsetWidth, x = clamp((_v.x * .5 + .5) * innerWidth, w / 2 + 8, innerWidth - w / 2 - 8); let y = (-_v.y * .5 + .5) * innerHeight + 10;
    for (const q of prev) if (Math.abs(q[0] - x) < (q[2] + w) / 2 + 6 && Math.abs(q[1] - y) < 40) y = q[1] + 44;
    y = Math.min(y, innerHeight - 130); prev.push([x, y, w]); k.b.style.transform = `translate(${x}px,${y}px) translateX(-50%)`;
  }
}

/* ---------- ürün inceleme ---------- */
let item = null, spin = 0, tilt = 0, sT = 0, tT = 0, idle = 0, zoom = 1, back = null, showT = 0;
const tekil = { gerdanlik: .35, zincir: .2, inci: .3, kupe: .1, tektas: .5, halo: .5, alyans: .7, bestas: .5, suyolu: .5, burma: .6, ajda: .6, hasir: .6, ceyrek: .35, kulce: .35 };
function openItem(id, from) {
  if (mode !== 'ic') return;
  const u = U[id]; back = from || null;
  if (item) over.remove(item);
  const o = model(id, mats, { bust: 'velvetBlack' }), b = new THREE.Box3().setFromObject(o), c = b.getCenter(V(0, 0, 0)), r = b.getBoundingSphere(new THREE.Sphere()).radius;
  o.children.forEach(k => { k.position.sub(c); k.castShadow = k.receiveShadow = false; }); item = new THREE.Group(); item.add(o); o.scale.setScalar(1 / r); item.userData.id = id; over.add(item);
  sT = tekil[id] ?? .4; spin = sT - (calm ? 0 : 1.6); tT = tilt = ['ceyrek', 'kulce', 'gerdanlik', 'zincir', 'inci', 'kupe'].includes(id) ? .05 : .32; idle = 0; zoom = 1; showT = calm ? 1 : 0;
  $('#u-ad').textContent = u.ad; $('#u-ayar').textContent = u.ayar; $('#u-ac').textContent = u.aciklama; $('#u-fiyat').textContent = u.fiyat || 'Fiyatı mağazaya sorun'; const sor = $('#u-sor'); sor.hidden = !D.whatsapp; if (D.whatsapp) sor.href = `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(`Merhaba, sanal mağazanızda ${u.ad} (${u.ayar}) ürününü beğendim. Fiyat bilgisi alabilir miyim?`)}`;
  setMode('incele'); $('#urun').inert = false; $('#u-kapat').focus({ preventScroll: true });
}
function closeItem(quiet) { if (mode !== 'incele') return; setMode('ic'); $('#urun').inert = true; if (!quiet) back?.focus({ preventScroll: true }); }

$('#u-kapat').onclick = () => closeItem();

/* ---------- girdi ---------- */
for (const s of STATIONS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = s.id; b.textContent = s.ad; b.onclick = () => { if (mode === 'dis' || mode === 'yol') enter(s); else go(s); }; $('#duraklar').append(b); }
$('#gir').onclick = () => enter(); for (const [e, v] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) $('#gir').addEventListener(e, () => { peekT = v; });
 $('#cik').onclick = () => { if (mode === 'incele') closeItem(true); if (mode === 'ic') leave(); };
const cv = $('#sahne'), ray = new THREE.Raycaster(), ptrs = new Map(); let drag = null, pinch = 0;
const pick = (x, y) => { ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), cam); return ray.intersectObjects(heroList, true)[0]?.object.userData.id; };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); drag = { x: e.clientX, y: e.clientY, m: 0, sy: e.clientY }; pinch = 0; });
cv.addEventListener('pointermove', e => {
  mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1;
  if (!ptrs.has(e.pointerId)) { if (mode === 'ic' && !touch) cv.style.cursor = pick(e.clientX, e.clientY) ? 'pointer' : 'grab'; else cv.style.cursor = mode === 'incele' ? 'grab' : ''; return; }
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch && mode === 'incele') zoom = clamp(zoom * d / pinch, .7, 2.2); pinch = d; if (drag) drag.m = 99; return; }
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.m += Math.abs(dx) + Math.abs(dy);
  if (mode === 'ic') { const k = cam.fov / innerHeight * Math.PI / 180 * 1.25; yT += dx * k; pT = clamp(pT + dy * k, -1.1, .9); }
  else if (mode === 'incele') { sT += dx * .009; tT = clamp(tT + dy * .007, -1.2, 1.2); idle = -2.5; }
  else if ((mode === 'dis' || mode === 'yol') && e.pointerType !== 'mouse') nudge(-dy * .0022);
});
const up = e => {
  ptrs.delete(e.pointerId); if (!drag || ptrs.size) return; const click = drag.m < 7 && e.type === 'pointerup'; drag = null; if (!click) return;
  if (mode === 'incele') return closeItem(true); if (mode === 'dis') return enter(); if (mode !== 'ic') return;
  const id = pick(e.clientX, e.clientY); if (id) return openItem(id, markers[id]?.b);
  const d = ray.ray; if (d.direction.y < -.05) { const t = -d.origin.y / d.direction.y; walkTo(d.origin.x + d.direction.x * t, d.origin.z + d.direction.z * t); }
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
function nudge(d) { if (calm) { if (d > 0 && mode === 'dis') enter(); return; } auto = 0; pt = clamp(pt + d, 0, 1); if (mode === 'dis' && pt > 0) setMode('yol'); }
cv.addEventListener('wheel', e => { e.preventDefault(); const d = clamp(e.deltaY * (e.deltaMode ? 30 : 1), -140, 140);
  if (mode === 'dis' || mode === 'yol') nudge(d * .0008); else if (mode === 'incele') zoom = clamp(zoom * (1 - d * .0012), .7, 2.2); else if (mode === 'ic') step(0, -d * .004); }, { passive: false });
function step(sx, sz) { // engellerin çevresinden kayarak yürü
  const s = Math.sin(yaw), c = Math.cos(yaw), dx = c * sx - s * sz, dz = -s * sx - c * sz; let moved = false;
  const free = !blocked(pos.x, pos.z); // durak noktaları mobilyaya yakın olabilir
  if (!blocked(pos.x + dx, pos.z, free ? .22 : 0)) { pos.x += dx; moved = true; } if (!blocked(pos.x, pos.z + dz, free ? .22 : 0)) { pos.z += dz; moved = true; }
  if (moved && station && pos.distanceTo(V(...station.at)) > .9) setStation(null);
}
const KEY = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', KeyD: 'd', ArrowLeft: 'l', ArrowRight: 'r' };
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey) return; if (e.key === 'Escape') return closeItem(); if (KEY[e.code]) { if (mode === 'dis' && KEY[e.code] === 'w') return enter(); keys.add(KEY[e.code]); if (e.code.startsWith('Arrow')) e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(KEY[e.code])); addEventListener('blur', () => keys.clear());

/* ---------- döngü ---------- */
let expo = 1, last = 0, slow = 0, frames = 0, doorA = -1, smallOn = true; const small = [];
function update(dt) {
  smx += (mx - smx) * Math.min(1, dt * 3); smy += (my - smy) * Math.min(1, dt * 3);
  if (mode === 'dis' || mode === 'yol') {
    if (auto) { pt = clamp(pt + auto * dt / 7.5, 0, 1); }
    p += (pt - p) * Math.min(1, dt * (auto ? 6 : 4)); if (Math.abs(pt - p) < .0008) p = pt;
    const t = auto ? p : p, k = 1 - smooth(.2, .8, t);
    posPath.getPoint(t, pos); lookPath.getPoint(t, look);
    if (!touch && !calm) { pos.x += smx * .45 * k; pos.y -= smy * .12 * k; }
    [yaw, pitch] = angles(pos, look); yT = yaw; pT = pitch; fov();
    if (p >= 1 && auto >= 0) arrive(); else if (p <= 0 && auto <= 0) { auto = 0; if (mode !== 'dis') setMode('dis'); }
  } else if (mode === 'git') {
    trip.t = Math.min(1, trip.t + dt / trip.d); const e = ease(trip.t); trip.c.getPoint(e, pos);
    if (trip.y0 !== null) { yaw = yT = trip.y0 + (trip.y1 - trip.y0) * e; pitch = pT = trip.p0 + (trip.p1 - trip.p0) * e; }
    if (trip.t >= 1) trip.end();
  } else if (mode === 'ic') {
    const k = q => keys.has(q) ? 1 : 0, v = 1.9 * dt; if (keys.size) { step((k('d') - k('a')) * v, (k('w') - k('s')) * v); yT += (k('l') - k('r')) * dt * 1.4; }
    yaw += (yT - yaw) * Math.min(1, dt * 12); pitch += (pT - pitch) * Math.min(1, dt * 12);
  }
  cam.position.copy(pos); cam.rotation.set(pitch, yaw, 0);
  peek += ((mode === 'dis' ? peekT : 0) - peek) * Math.min(1, dt * 3.5); if (peek < .002) peek = 0; const a = Math.min(-1.75 * smooth(.42, .66, p), -.62 * peek); if (Math.abs(a - doorA) > .0005) { doorA = a; ext.door.rotation.y = a; renderer.shadowMap.needsUpdate = true; }
  const kk = p > .22; if (kk !== smallOn) { smallOn = kk; small.forEach(o => { o.visible = kk; }); }
  expo = 1.22;
  // ürün
  const on = mode === 'incele'; showT = clamp(showT + (on ? dt : -dt) / (calm ? .001 : .45), 0, 1); const s = ease(showT); veil.material.opacity = .945 * s;
  if (item) {
    if (on && !calm) { idle += dt; if (idle > 0) sT += dt * .28; }
    spin += (sT - spin) * Math.min(1, dt * 5); tilt += (tT - tilt) * Math.min(1, dt * 8); item.rotation.set(tilt, spin, 0);
    const wide = innerWidth > 760, fit = Math.min(1.12, (wide ? .62 : 1) * cam.aspect * 1.25); item.scale.setScalar(fit * (wide ? 1 : .92) * zoom * (.75 + .25 * s)); item.position.set(wide ? -.42 * Math.min(1, cam.aspect / 1.6) : 0, (wide ? 0 : .5) - (1 - s) * .25, 0); item.visible = s > .02;
    if (!on && showT <= 0) { over.remove(item); item = null; }
  }
}
function draw() { reflect(); const g = post.grade.uniforms; g.uE.value = expo; g.uT.value = (g.uT.value + .37) % 1; post.top.enabled = showT > 0; post.c.render(); }
function loop(t) {
  requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; if (document.hidden) return; const dt = Math.min(.05, raw);
  update(dt); draw(); placeMarks();
  // yavaş cihazda çözünürlüğü düşür
  if (raw < .2) { slow += raw; if (++frames === 40) { const f = slow / 40; if (f > .027) { if (dpr > 1) { dpr = Math.max(1, dpr * .8); resize(); } else if (refl.on) refl.on = false; else if (post.bloom.enabled) post.bloom.enabled = false; else if (dpr > .7) { dpr *= .85; resize(); } } slow = 0; frames = 0; } }
}
setMode('dis'); $('#urun').inert = true;
const t0 = performance.now();
build().then(() => { window.tugra.sure = Math.round(performance.now() - t0); requestAnimationFrame(t => { last = t; document.body.classList.add('hazir'); loop(t); }); }).catch(e => { console.error(e); document.body.classList.add('yok'); });
window.tugra = { STATIONS, go: i => go(STATIONS[i]), open: id => openItem(id), set: q => { auto = 0; p = pt = q; setMode('yol'); }, run: (sec = 1) => { for (let i = 0; i < sec * 30; i++) update(1 / 30); draw(); placeMarks(); }, refl, post, scene, info: () => ({ mode, refl: refl.on, p, pos: pos.toArray(), dpr, calls: renderer.info.render.calls, tri: renderer.info.render.triangles }), renderer };
