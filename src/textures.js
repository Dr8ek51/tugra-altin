// Gerçek yüzeylerden taranmış dokular (site/dokular.js, araclar/doku.py ile hazırlanır)
import * as THREE from 'three';

// ad: [genişlik, yükseklik] metre
const SIZE = { walnut: [1.8, 1.8], travertine: [1.2, 1.2], marble: [1.8, 1.8], stone: [3, 3], paving: [2, 2], bark: [.6, .9], velvet: [.284, .284] };

// Arka planda, paralel açılır; ana iş parçacığını tutmaz
const image = async (src, k) => {
  const bin = atob(src.slice(src.indexOf(',') + 1)), u = new Uint8Array(bin.length); for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i);
  const blob = new Blob([u], { type: 'image/webp' }), o = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  const b = await createImageBitmap(blob, o); if (k === 1) return b;
  const c = await createImageBitmap(b, { resizeWidth: b.width * k, resizeHeight: b.height * k, resizeQuality: 'high' }); b.close(); return c;
};
export async function loadTextures(small) {
  const D = window.TUGRA_DOKU || {}, X = {}, K = small ? .5 : 1;
  await Promise.all(Object.entries(SIZE).map(async ([name, [sx, sy]]) => {
    const one = async (k, srgb) => {
      const src = D[name + '_' + k]; if (!src) return; const t = new THREE.Texture(await image(src, K));
      t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / sx, 1 / sy); t.anisotropy = small ? 4 : 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
    };
    const [map, normalMap, roughnessMap] = await Promise.all([one('c', true), one('n'), one('r')]);
    if (map) { X[name] = { map, normalMap }; if (roughnessMap) X[name].roughnessMap = roughnessMap; }
  }));
  if (D.piazza) { const t = X.piazza = new THREE.Texture(await image(D.piazza, 1)); t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
  window.TUGRA_DOKU = null; return X;
}
