// Küçük, tahsissiz ışın izleyici. nodes: [min3,max3, sol/ilk, sayı]
export function buildBVH(pos, idx, alb, rel) {
  const n = idx.length / 3, c = new Float32Array(n * 3), lo = new Float32Array(n * 3), hi = new Float32Array(n * 3), ord = new Uint32Array(n);
  for (let i = 0; i < n; i++) { ord[i] = i; for (let k = 0; k < 3; k++) { const a = pos[idx[i * 3] * 3 + k], b = pos[idx[i * 3 + 1] * 3 + k], d = pos[idx[i * 3 + 2] * 3 + k]; lo[i * 3 + k] = Math.min(a, b, d); hi[i * 3 + k] = Math.max(a, b, d); c[i * 3 + k] = (lo[i * 3 + k] + hi[i * 3 + k]) / 2; } }
  const B = new Float32Array(n * 2 * 6), L = new Int32Array(n * 2), C = new Int32Array(n * 2); let nn = 1; const st = [[0, 0, n]], NB = 12;
  const area = b => { const x = Math.max(0, b[3] - b[0]), y = Math.max(0, b[4] - b[1]), z = Math.max(0, b[5] - b[2]); return x * y + y * z + z * x; }, E = () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], grow = (b, t) => { for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], lo[t * 3 + k]); b[k + 3] = Math.max(b[k + 3], hi[t * 3 + k]); } }, uni = (a, b) => { for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], b[k]); a[k + 3] = Math.max(a[k + 3], b[k + 3]); } };
  while (st.length) {
    const [id, s, e] = st.pop(), bb = E(), cb = E(); for (let i = s; i < e; i++) { grow(bb, ord[i]); for (let k = 0; k < 3; k++) { const v = c[ord[i] * 3 + k]; cb[k] = Math.min(cb[k], v); cb[k + 3] = Math.max(cb[k + 3], v); } }
    B.set(bb, id * 6); let best = (e - s) * area(bb), ax = -1, at = 0;
    if (e - s > 3) for (let k = 0; k < 3; k++) { const w = cb[k + 3] - cb[k]; if (w < 1e-7) continue; const bs = Array.from({ length: NB }, E), ct = new Array(NB).fill(0); for (let i = s; i < e; i++) { const q = Math.min(NB - 1, (c[ord[i] * 3 + k] - cb[k]) / w * NB | 0); ct[q]++; grow(bs[q], ord[i]); }
      const R = E(), ra = new Array(NB); let rc = 0; for (let q = NB - 1; q > 0; q--) { uni(R, bs[q]); rc += ct[q]; ra[q] = rc ? area(R) * rc : 0; } const l = E(); let lc = 0; for (let q = 1; q < NB; q++) { uni(l, bs[q - 1]); lc += ct[q - 1]; if (!lc || lc === e - s) continue; const co = area(l) * lc + ra[q] + area(bb) * .6; if (co < best) { best = co; ax = k; at = cb[k] + w * q / NB; } } }
    if (ax < 0) { if (e - s > 8) { /* bölünemeyen küme */ } L[id] = s; C[id] = e - s; continue; }
    let i = s, j = e - 1; while (i <= j) { if (c[ord[i] * 3 + ax] < at) i++; else { const t = ord[i]; ord[i] = ord[j]; ord[j--] = t; } } if (i === s || i === e) i = (s + e) >> 1;
    L[id] = nn; C[id] = 0; st.push([nn, s, i], [nn + 1, i, e]); nn += 2;
  }
  const T = new Float32Array(n * 9), N = new Float32Array(n * 3), A = new Float32Array(n * 3), F = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const t = ord[i], a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, d = idx[t * 3 + 2] * 3; for (let k = 0; k < 3; k++) { T[i * 9 + k] = pos[a + k]; T[i * 9 + 3 + k] = pos[b + k] - pos[a + k]; T[i * 9 + 6 + k] = pos[d + k] - pos[a + k]; A[i * 3 + k] = alb[t * 3 + k]; } F[i] = rel[t];
    const x = T[i * 9 + 4] * T[i * 9 + 8] - T[i * 9 + 5] * T[i * 9 + 7], y = T[i * 9 + 5] * T[i * 9 + 6] - T[i * 9 + 3] * T[i * 9 + 8], z = T[i * 9 + 3] * T[i * 9 + 7] - T[i * 9 + 4] * T[i * 9 + 6], l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; }
  const stack = new Int32Array(128), sd = new Float64Array(128), H = { t: 0, i: -1 };
  const box = (id, ox, oy, oz, ix, iy, iz, far) => { const q = id * 6; let a = (B[q] - ox) * ix, b = (B[q + 3] - ox) * ix, t0 = a < b ? a : b, t1 = a < b ? b : a; a = (B[q + 1] - oy) * iy; b = (B[q + 4] - oy) * iy; let u = a < b ? a : b, v = a < b ? b : a; if (u > t0) t0 = u; if (v < t1) t1 = v; a = (B[q + 2] - oz) * iz; b = (B[q + 5] - oz) * iz; u = a < b ? a : b; v = a < b ? b : a; if (u > t0) t0 = u; if (v < t1) t1 = v; return t1 >= t0 && t1 > 0 && t0 < far ? t0 : 1e30; };
  function trace(ox, oy, oz, dx, dy, dz, far, any) {
    const inv = v => 1 / (Math.abs(v) < 1e-9 ? 1e-9 : v), ix = inv(dx), iy = inv(dy), iz = inv(dz); let sp = 0, id = 0; H.i = -1; H.t = far; stack[0] = 0;
    for (;;) {
      if (C[id]) { for (let i = L[id], e = i + C[id]; i < e; i++) { const q = i * 9, ex = T[q + 3], ey = T[q + 4], ez = T[q + 5], fx = T[q + 6], fy = T[q + 7], fz = T[q + 8], px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (det > -1e-12 && det < 1e-12) continue; const f = 1 / det, sx = ox - T[q], sy = oy - T[q + 1], sz = oz - T[q + 2], u = (sx * px + sy * py + sz * pz) * f; if (u < 0 || u > 1) continue; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (dx * qx + dy * qy + dz * qz) * f; if (v < 0 || u + v > 1) continue; const t = (fx * qx + fy * qy + fz * qz) * f; if (t > 1e-5 && t < H.t) { H.t = t; H.i = i; if (any) return true; } } }
      else { let a = L[id], b = a + 1, ta = box(a, ox, oy, oz, ix, iy, iz, H.t), tb = box(b, ox, oy, oz, ix, iy, iz, H.t); if (tb < ta) { let t = a; a = b; b = t; t = ta; ta = tb; tb = t; } if (ta < 1e29) { if (tb < 1e29) { stack[sp] = b; sd[sp++] = tb; } id = a; continue; } }
      do { if (!sp) return H.i >= 0; id = stack[--sp]; } while (sd[sp] >= H.t);
    }
  }
  return { trace, H, N, A, F, n, nodes: nn };
}
