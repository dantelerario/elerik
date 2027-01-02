// Trame compresse per la scheda grafica, fatte al momento del caricamento: BC3 per colore e altezza, BC5 per i due assi del rilievo, BC5 a metà lato per ruvidità e ombra.
// Un punto occupa un byte per foglio invece di quattro, e la scheda lo legge così com'è. Gira in lavoratori a parte; non conosce il resto del gioco.

// dimezza un'immagine a quattro canali
const meta = (s, l) => { const h = l >> 1, d = new Uint8Array(h * h * 4), r = l * 4; for (let y = 0, o = 0; y < h; y++) for (let x = 0, a = y * 2 * r; x < h; x++, a += 8) for (let c = 0; c < 4; c++, o++) d[o] = (s[a + c] + s[a + 4 + c] + s[a + r + c] + s[a + r + 4 + c] + 2) >> 2; return d; };
const B = new Uint8Array(64); // il blocco in lavorazione: sedici punti
const prendi = (s, l, bx, by) => { for (let y = 0, o = 0; y < 4; y++) { const r = Math.min(by + y, l - 1) * l; for (let x = 0; x < 4; x++, o += 4) { const a = (r + Math.min(bx + x, l - 1)) * 4; B[o] = s[a]; B[o + 1] = s[a + 1]; B[o + 2] = s[a + 2]; B[o + 3] = s[a + 3]; } } };

// un canale: due estremi e sei valori in mezzo, tre bit per punto
function canale(c, d, o) {
  let lo = 255, hi = 0; for (let i = c; i < 64; i += 4) { const v = B[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
  d[o] = hi; d[o + 1] = lo; if (hi === lo) { d.fill(0, o + 2, o + 8); return; }
  const k = 7 / (hi - lo); let a = 0, b = 0; for (let i = 0; i < 16; i++) { const t = ((hi - B[i * 4 + c]) * k + .5) | 0, q = t === 0 ? 0 : t === 7 ? 1 : t + 1; if (i < 8) a |= q << i * 3; else b |= q << (i - 8) * 3; }
  d[o + 2] = a; d[o + 3] = a >> 8; d[o + 4] = a >> 16; d[o + 5] = b; d[o + 6] = b >> 8; d[o + 7] = b >> 16;
}
// tre canali: due colori a sedici bit sull'asse lungo cui il blocco varia di più, poi una correzione ai minimi quadrati
const a16 = (r, g, b) => (Math.max(0, Math.min(31, Math.round(r * 31 / 255))) << 11) | (Math.max(0, Math.min(63, Math.round(g * 63 / 255))) << 5) | Math.max(0, Math.min(31, Math.round(b * 31 / 255)));
const W3 = [1, 0, 2 / 3, 1 / 3], Q = new Uint8Array(16);
function indici(c0, c1) { // indice migliore di ogni punto, per proiezione
  const r0 = (c0 >> 11) * 255 / 31, g0 = (c0 >> 5 & 63) * 255 / 63, b0 = (c0 & 31) * 255 / 31, r1 = (c1 >> 11) * 255 / 31, g1 = (c1 >> 5 & 63) * 255 / 63, b1 = (c1 & 31) * 255 / 31, x = r0 - r1, y = g0 - g1, z = b0 - b1, n = 3 / (x * x + y * y + z * z || 1);
  for (let i = 0, a = 0; i < 16; i++, a += 4) { const t = ((B[a] - r1) * x + (B[a + 1] - g1) * y + (B[a + 2] - b1) * z) * n; Q[i] = t < .5 ? 1 : t < 1.5 ? 3 : t < 2.5 ? 2 : 0; }
}
function colore(d, o) {
  let r = 0, g = 0, b = 0; for (let i = 0; i < 64; i += 4) { r += B[i]; g += B[i + 1]; b += B[i + 2]; } r /= 16; g /= 16; b /= 16;
  let rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0; for (let i = 0; i < 64; i += 4) { const x = B[i] - r, y = B[i + 1] - g, z = B[i + 2] - b; rr += x * x; rg += x * y; rb += x * z; gg += y * y; gb += y * z; bb += z * z; }
  let x = 1, y = 1, z = 1; for (let k = 0; k < 4; k++) { const u = rr * x + rg * y + rb * z, v = rg * x + gg * y + gb * z, w = rb * x + gb * y + bb * z, m = Math.max(Math.abs(u), Math.abs(v), Math.abs(w)); if (m < 1e-6) break; x = u / m; y = v / m; z = w / m; }
  const n = x * x + y * y + z * z; let lo = 1e9, hi = -1e9; for (let i = 0; i < 64; i += 4) { const t = ((B[i] - r) * x + (B[i + 1] - g) * y + (B[i + 2] - b) * z) / n; if (t < lo) lo = t; if (t > hi) hi = t; }
  let c0 = a16(r + x * hi, g + y * hi, b + z * hi), c1 = a16(r + x * lo, g + y * lo, b + z * lo);
  if (c0 !== c1) { indici(c0, c1); let aa = 0, ab = 0, bB = 0, p0 = 0, p1 = 0, p2 = 0, q0 = 0, q1 = 0, q2 = 0; for (let i = 0, a = 0; i < 16; i++, a += 4) { const u = W3[Q[i]], v = 1 - u; aa += u * u; ab += u * v; bB += v * v; p0 += u * B[a]; p1 += u * B[a + 1]; p2 += u * B[a + 2]; q0 += v * B[a]; q1 += v * B[a + 1]; q2 += v * B[a + 2]; }
    const D = aa * bB - ab * ab; if (D > 1e-4) { c0 = a16((p0 * bB - q0 * ab) / D, (p1 * bB - q1 * ab) / D, (p2 * bB - q2 * ab) / D); c1 = a16((q0 * aa - p0 * ab) / D, (q1 * aa - p1 * ab) / D, (q2 * aa - p2 * ab) / D); } }
  if (c0 < c1) { const t = c0; c0 = c1; c1 = t; } d[o] = c0; d[o + 1] = c0 >> 8; d[o + 2] = c1; d[o + 3] = c1 >> 8; if (c0 === c1) { d.fill(0, o + 4, o + 8); return; }
  indici(c0, c1); for (let i = 0; i < 4; i++) d[o + 4 + i] = Q[i * 4] | Q[i * 4 + 1] << 2 | Q[i * 4 + 2] << 4 | Q[i * 4 + 3] << 6;
}
// tutta la scala di un'immagine, dal lato pieno a un punto solo. due: BC5 dei primi due canali scelti; altrimenti BC3
function scala(s, l, due) { const m = []; for (;; l >>= 1) { const n = Math.max(1, l >> 2), d = new Uint8Array(n * n * 16); for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o += 16) { prendi(s, l, x * 4, y * 4); if (due) { canale(due[0], d, o); canale(due[1], d, o + 8); } else { canale(3, d, o); colore(d, o + 8); } } m.push(d); if (l === 1) return m; s = meta(s, l); } }
// c: colore e altezza; r: rilievo (x, y), ruvidità, ombra
export const comprimi = (c, r, l) => [scala(c, l), scala(r, l, [0, 1]), scala(meta(r, l), l >> 1, [2, 3])];
if (globalThis.name === 'comprime' && typeof document === 'undefined') onmessage = e => { const { i, c, r, l } = e.data, f = comprimi(c, r, l); postMessage({ i, f }, f.flat().map(a => a.buffer)); };
