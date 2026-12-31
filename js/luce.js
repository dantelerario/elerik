// Mappa di luce vista dall'alto: ogni fuoco, lampada o finestra lascia la sua macchia su pavimenti e muri, senza attraversarli.
// Vale per i sotterranei e, più leggera, per il paese. Nel canale alfa c'è la quota del pavimento, perché la luce segua i dislivelli.
import { THREE, U } from './gfx.js';
const BIANCO = new THREE.Color(1, .82, .62); let tex = null, blank = null;
// W.pianta: { muro(x, z) → vero se la luce non passa, quota(x, z) → altezza del pavimento }; W.lmI: forza
export function lightMap(W) {
  const P = W.pianta;
  if (!P) { U.uLMp.value.set(0, 0, 0, 0); blank ||= (() => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; })(); U.uLM.value = blank; return; }
  const S = W.Z.size, N = Math.min(1024, Math.max(256, Math.round(S / .42 / 4) * 4)), F = new Float32Array(N * N * 3), k = N / S, c = new THREE.Color(), M = new Uint8Array(N * N), Y = new Float32Array(N * N); let y0 = 1e9, y1 = -1e9;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) / k - S / 2, z = (j + .5) / k - S / 2, q = j * N + i, y = P.quota(x, z); M[q] = P.muro(x, z) ? 1 : 0; Y[q] = y; if (!M[q]) { if (y < y0) y0 = y; if (y > y1) y1 = y; } } y0 -= .5; const dy = Math.max(1, y1 + .5 - y0);
  const at = (x, z) => { const i = Math.floor((x + S / 2) * k), j = Math.floor((z + S / 2) * k); return i >= 0 && j >= 0 && i < N && j < N && !M[j * N + i]; };
  for (const l of W.lights) {
    const [lx, ly, lz] = l.p, R = l.r * (W.lmR || 1.9) + 1, i0 = Math.max(0, Math.floor((lx - R + S / 2) * k)), i1 = Math.min(N - 1, Math.ceil((lx + R + S / 2) * k)), j0 = Math.max(0, Math.floor((lz - R + S / 2) * k)), j1 = Math.min(N - 1, Math.ceil((lz + R + S / 2) * k)); c.set(l.c); if (W.lmB) c.lerp(BIANCO, W.lmB);
    let ox = lx, oz = lz; if (!at(ox, oz)) for (let a = 0; a < 16; a++) { const d = a < 8 ? .8 : 1.6, x = lx + Math.sin(a * .785) * d, z = lz + Math.cos(a * .785) * d; if (at(x, z)) { ox = x; oz = z; break; } } // torce a filo del muro
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = j * N + i; if (M[q]) continue; const x = (i + .5) / k - S / 2, z = (j + .5) / k - S / 2, dx = x - lx, dz = z - lz, dv = Math.max(0, Math.abs(ly - Y[q] - 2) - 2), d2 = dx * dx + dz * dz + dv * dv * 3; if (d2 >= R * R) continue;
      let v = 1 - d2 / (R * R); v = v * v / (1 + d2 * .07) * l.i; if (v < .004) continue;
      const n = Math.ceil(Math.hypot(x - ox, z - oz) / .8); let o = 1; for (let s = 1; s < n; s++) if (!at(ox + (x - ox) * s / n, oz + (z - oz) * s / n)) { o = 0; break; } if (!o) continue;
      F[q * 3] += c.r * v; F[q * 3 + 1] += c.g * v; F[q * 3 + 2] += c.b * v;
    }
  }
  // la luce entra un poco nei muri, così le facce che guardano la stanza la ricevono; poi si sfuma
  for (let g = 0; g < 3; g++) { const A = F.slice(), m = M.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i; if (!m[q]) continue; let n = 0, r = 0, v = 0, b = 0, h = 0; for (const o of [1, -1, N, -N]) if (!m[q + o]) { n++; r += A[(q + o) * 3]; v += A[(q + o) * 3 + 1]; b += A[(q + o) * 3 + 2]; h += Y[q + o]; } if (n) { F[q * 3] = r / n * .9; F[q * 3 + 1] = v / n * .9; F[q * 3 + 2] = b / n * .9; Y[q] = h / n; M[q] = 0; } } }
  const D = new Uint8Array(N * N * 4), L = N * 3;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * N + i; for (let e = 0; e < 3; e++) { const a = q * 3 + e; let v = F[a]; if (i && j && i < N - 1 && j < N - 1) v = (F[a] * 4 + (F[a - 3] + F[a + 3] + F[a - L] + F[a + L]) * 2 + F[a - L - 3] + F[a - L + 3] + F[a + L - 3] + F[a + L + 3]) / 16; D[q * 4 + e] = Math.min(255, Math.sqrt(v / 4) * 255); } D[q * 4 + 3] = Math.max(0, Math.min(255, (Y[q] - y0) / dy * 255)); }
  tex?.dispose(); tex = new THREE.DataTexture(D, N, N); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; U.uLM.value = tex; W.lmI ??= 4; U.uLMp.value.set(1 / S, 1.4 / S, W.lmI, 0); U.uLMh.value.set(y0, dy);
}
