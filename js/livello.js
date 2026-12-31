// REGOLE. Un livello del dungeon come pianta: stanze, passaggi, dislivelli, ostacoli, gruppi di nemici. Solo numeri: lo stesso seme dà lo stesso livello, nel browser e nel server.
// La pianta è una griglia di caselle da 4 metri. Le stanze non si toccano mai; i passaggi sono larghi una casella e non si incrociano.
import { rng, hashStr, clamp, hyp } from './util.js';

export const T = 4, N = 100, LATO = N * T; // 400 metri per lato
export const VOLTA = 4.7; // altezza dei passaggi
const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0]; // lati: 0 verso -z, 1 verso +x, 2 verso +z, 3 verso -x
// tipi di stanza. m: misure in caselle [larghezza, lunghezza] minime e massime; h: altezza; div: campate in metri lungo i due assi
const STANZE = {
  arrivo: { m: [5, 5, 5, 5], h: 7 }, trono: { m: [12, 12, 14, 14], h: 14 }, rifugio: { m: [3, 3, 4, 4], h: 4.6 },
  navata: { m: [6, 6, 10, 13], h: 11.5, p: 3 }, sala: { m: [6, 8, 6, 8], h: 8.2, p: 5 }, ossario: { m: [4, 6, 5, 7], h: 5.6, p: 4 }, cisterna: { m: [7, 9, 7, 9], h: 8.6, p: 2 },
  cappella: { m: [4, 4, 5, 6], h: 7.4, p: 4 }, rotonda: { m: [9, 9, 9, 9], h: 13, p: 1.6 }, galleria: { m: [3, 3, 9, 14], h: 6.6, p: 4 },
};
// ostacoli degli arredi, nel loro sistema: [tipo, x, z, mezza x o raggio, mezza z, da, a, altro]
export const INGOMBRI = {
  colonna: s => [[1, 0, 0, .78 * s, 0, -1, 30, { tronco: 1 }]], pilone: s => [[0, 0, 0, 1.05 * s, 1.05 * s, -1, 30]], sarcofago: () => [[0, 0, 0, .75, 1.35, 0, 1.12]], braciere: () => [[1, 0, 0, .5, 0, 0, 1.2, { tronco: 1 }]], altare: () => [[0, 0, 0, 1.5, .7, 0, 1.2], [0, 0, 0, 2.6, 1.9, -.4, .3]],
  statua: () => [[1, 0, 0, .85, 0, 0, 4, { tronco: 1 }]], ossa: () => [], crollo: s => [[1, 0, 0, 1.5 * s, 0, -1, 2.2 * s, { tronco: 1, vetro: 1 }]], urne: () => [[1, 0, 0, .55, 0, 0, .8, { vetro: 1, tronco: 1 }]], panca: () => [[0, 0, 0, 1.25, .28, 0, .9, { vetro: 1 }]], libreria: () => [[0, 0, 0, 1.3, .35, 0, 3]],
  gabbia: () => [], candele: () => [[1, 0, 0, .4, 0, 0, 1.6, { vetro: 1, tronco: 1 }]], fuoco: () => [[1, 0, 0, .7, 0, 0, .5, { vetro: 1, tronco: 1 }]], giaciglio: () => [[0, 0, 0, .5, 1, 0, .3]], forziere: () => [[0, 0, 0, .72, .46, 0, 1, { vetro: 1 }]], trono: () => [[0, 0, 0, 1.6, 1.3, 0, 5], [0, 0, .8, 4.4, 3.2, -.5, .36], [0, 0, .2, 3.4, 2.4, -.5, .72]], pozzo: () => [[1, 0, 0, 1.7, 0, -1, 1.1, { tronco: 1, vetro: 1 }]], tomba: () => [[0, 0, 0, .6, 1.1, 0, .5]],
};

export class Livello {
  constructor(seme, piano) {
    this.seme = seme >>> 0; this.piano = piano; this.n = N; this.t = T;
    for (let k = 0; ; k++) { if (k > 40) throw new Error('livello impossibile: ' + seme); this.r = rng(hashStr(`${seme}/${piano}/${k}`)); if (this.pianta()) { this.tentativi = k + 1; break; } }
    this.arreda(); this.ostacoli = this.muri(); this.popola(); this.via = this.strada();
  }
  // stanze e passaggi da attraversare per arrivare al guardiano: [stanza, passaggio, stanza, ...]. In quei punti il pavimento è crepato e la luce sale
  strada() { const S = this.stanze, da = new Map([[0, null]]), costo = new Map([[0, 0]]), coda = [0]; while (coda.length) { coda.sort((a, b) => costo.get(a) - costo.get(b)); const n = coda.shift(); for (const { R, p } of S[n].vic) { const c = costo.get(n) + p.c.length + 6; if (c < (costo.get(R.n) ?? 1e9)) { costo.set(R.n, c); da.set(R.n, { n, p }); coda.push(R.n); } } } const o = [S[1]]; for (let q = da.get(1); q; q = da.get(q.n)) o.unshift(S[q.n], q.p); return o; }
  // casella del passaggio p che tocca la stanza R, e le altre in ordine allontanandosi
  daQui(p, R) { return p.a === R.n ? p.c : [...p.c].reverse(); }
  x(i) { return (i + .5) * T - LATO / 2; } i(x) { return Math.floor((x + LATO / 2) / T); }
  q(i, j) { return j * N + i; }
  dentro(i, j) { return i > 1 && j > 1 && i < N - 2 && j < N - 2; }

  // ---------- pianta ----------
  pianta() {
    const r = this.r; this.S = new Int16Array(N * N).fill(-1); this.P = new Int16Array(N * N).fill(-1); this.stanze = []; this.passi = [];
    const L = this.verso = r.i(0, 3); // il lato da cui si arriva; si scende dal lato opposto
    const posa = (k, w, d, i, j, o = {}) => { const g = o.gioco ?? 3; if (i < 5 || j < 5 || i + w > N - 5 || j + d > N - 5) return null; for (let b = j - g; b < j + d + g; b++) for (let a = i - g; a < i + w + g; a++) if (this.S[this.q(a, b)] >= 0) return null; const R = { n: this.stanze.length, k, i, j, w, d, h: STANZE[k].h, y: 0, vic: [], ...o }; R.x = (i + w / 2) * T - LATO / 2; R.z = (j + d / 2) * T - LATO / 2; R.hx = w * T / 2; R.hz = d * T / 2; for (let b = j; b < j + d; b++) for (let a = i; a < i + w; a++) this.S[this.q(a, b)] = R.n; this.stanze.push(R); return R; };
    const lungo = L % 2 === 0; // l'asse principale va lungo z
    { const [w, , d] = STANZE.arrivo.m, c = r.i(18, N - 18 - w), v = L === 0 || L === 3 ? 10 : N - 10 - d; if (!posa('arrivo', w, d, lungo ? c : v, lungo ? v : c, { uscita: L })) return false; }
    { const m = STANZE.trono.m, w = lungo ? m[0] : m[2], d = lungo ? m[2] : m[0], c = r.i(14, N - 14 - 12), v = L === 0 || L === 3 ? N - 11 - 14 : 11; if (!posa('trono', w, d, lungo ? c : v, lungo ? v : c, { uscita: (L + 2) % 4 })) return false; }
    // le due scale stanno dietro le loro stanze: si riservano subito le caselle
    for (const R of this.stanze) { const l = R.uscita, m = l % 2 ? R.d >> 1 : R.w >> 1, a = l === 1 ? R.i + R.w : l === 3 ? R.i - 1 : R.i + m, b = l === 2 ? R.j + R.d : l === 0 ? R.j - 1 : R.j + m; R.scala = []; for (let k = 0; k < 4; k++) R.scala.push([a + DX[l] * k, b + DZ[l] * k]); if (R.scala.some(([p, q]) => !this.dentro(p, q))) return false; R.scala.forEach(([p, q]) => this.P[this.q(p, q)] = 900 + R.n); }
    const tipi = Object.entries(STANZE).filter(([, s]) => s.p), tot = tipi.reduce((a, [, s]) => a + s.p, 0), scegli = () => { let v = r() * tot; for (const [k, s] of tipi) if ((v -= s.p) <= 0) return k; return 'sala'; };
    let rot = 0; for (let k = 0; k < 900 && this.stanze.length < 40; k++) { let t = this.stanze.length < 4 ? 'rifugio' : scegli(); if (t === 'rotonda' && rot > 1) continue; const m = STANZE[t].m; let w = r.i(m[0], m[1]), d = r.i(m[2], m[3]); if (t === 'sala' || t === 'navata' || t === 'cisterna') { w += w % 2 && t !== 'cisterna' ? 1 : 0; } const asse = t === 'rotonda' || t === 'rifugio' ? 0 : r.i(0, 1); if (asse) [w, d] = [d, w]; const i = r.i(5, N - 6 - w), j = r.i(5, N - 6 - d); if (t === 'rifugio' && this.stanze.some(q => q.k === 'rifugio' && hyp(q.i, q.j, i, j) < 34 || q.k === 'trono' && hyp(q.i + 6, q.j + 6, i, j) < 16)) continue; if (posa(t, w, d, i, j, { asse, gioco: this.stanze.length < 24 ? 4 : 3 }) && t === 'rotonda') rot++; }
    if (this.stanze.length < 28) return false;
    // collegamenti: prima l'albero che unisce tutto, poi qualche giro in più
    const E = []; const S = this.stanze, dist = (a, b) => Math.max(0, Math.max(a.i, b.i) - Math.min(a.i + a.w, b.i + b.w)) + Math.max(0, Math.max(a.j, b.j) - Math.min(a.j + a.d, b.j + b.d)); for (let a = 0; a < S.length; a++) for (let b = a + 1; b < S.length; b++) E.push([dist(S[a], S[b]) + r() * 3, a, b]); E.sort((a, b) => a[0] - b[0]);
    const U = S.map((_, i) => i), radice = i => U[i] === i ? i : U[i] = radice(U[i]); let uniti = 1; const usati = new Set();
    for (const [, a, b] of E) { if (uniti === S.length) break; if (radice(a) === radice(b)) continue; if (a < 2 && b < 2) continue; const p = this.scava(S[a], S[b]); if (!p) continue; U[radice(a)] = radice(b); uniti++; usati.add(a * 1000 + b); this.apri(S[a], S[b], p); } if (uniti < S.length) return false;
    // quote: dall'arrivo si scende, a scalini, stanza dopo stanza
    { const visti = new Set([0]), coda = [S[0]]; S[0].y = 0; while (coda.length) { const R = coda.shift(); for (const { R: Q, p } of R.vic) { if (visti.has(Q.n)) continue; visti.add(Q.n); const k = this.rampe(p.c).length, max = Math.min(4.8, k * 1.2); let dy = [-3.6, -2.4, -2.4, -1.2, -1.2, 0, 0, 1.2, 2.4][r.i(0, 8)]; dy = clamp(dy, -max, max); if (Q.k === 'trono') dy = -Math.min(max, 3.6); Q.y = R.y + dy; this.alza(p, R, Q); coda.push(Q); } } }
    // giri: collegano stanze vicine se il dislivello lo permette
    let giri = 0; for (const [d, a, b] of E) { if (giri >= 11 || d > 16) break; if (usati.has(a * 1000 + b) || a < 2 || r() < .35 || S[a].k === 'rifugio' || S[b].k === 'rifugio') continue; const p = this.scava(S[a], S[b]); if (!p || p.length > 26 || this.rampe(p).length * 1.2 < Math.abs(S[a].y - S[b].y) - .01) continue; const o = this.apri(S[a], S[b], p); this.alza(o, S[a], S[b]); giri++; }
    // le scale fra i livelli: tre caselle di gradini e un fondo
    for (const R of S.slice(0, 2)) { const su = R.k === 'arrivo' ? 1 : -1, y = R.scala.map((_, k) => R.y + su * [0, 1.6, 3.2, 4.8][k]), p = { n: 900 + R.n, c: R.scala, q: R.scala.map((_, k) => [k ? y[k - 1] : R.y, k ? y[k] : R.y]), a: R.n, b: -1 }; this.passi.push(p); this[su > 0 ? 'salita' : 'discesa'] = p; }
    this.F = new Map(); for (const p of this.passi) p.c.forEach(([i, j], k) => { const u = p.c[Math.min(p.c.length - 1, k + 1)], v = p.c[Math.max(0, k - 1)], dx = Math.sign(u[0] - v[0]), dz = Math.sign(u[1] - v[1]); this.F.set(this.q(i, j), { p, k, y0: p.q[k][0], y1: p.q[k][1], dx, dz, cima: Math.max(...p.q[k]) + VOLTA }); });
    return true;
  }
  // porte possibili di una stanza: casella fuori dal muro, mai negli angoli; nelle rotonde solo a metà lato
  porte(R) { const o = [], ok = (i, j, l) => { if (!this.dentro(i, j) || this.P[this.q(i, j)] >= 0) return; o.push([i, j, l]); }, m = R.k === 'rotonda'; for (let a = 1; a < R.w - 1; a++) if (!m || a === R.w >> 1) { ok(R.i + a, R.j - 1, 0); ok(R.i + a, R.j + R.d, 2); } for (let b = 1; b < R.d - 1; b++) if (!m || b === R.d >> 1) { ok(R.i - 1, R.j + b, 3); ok(R.i + R.w, R.j + b, 1); } return o.filter(([, , l]) => R.uscita == null || l !== R.uscita); }
  // cerca un passaggio fra due stanze lontano da tutto il resto; le curve costano, così i corridoi restano dritti
  scava(A, B) {
    const pA = this.porte(A), pB = this.porte(B); if (!pA.length || !pB.length) return null; const fine = new Map(pB.map(([i, j, l]) => [this.q(i, j), l]));
    const libera = (i, j) => { if (!this.dentro(i, j) || this.S[this.q(i, j)] >= 0 || this.P[this.q(i, j)] >= 0) return false; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (this.P[this.q(i + a, j + b)] >= 0) return false; const s = this.S[this.q(i + a, j + b)]; if (s >= 0 && s !== A.n && s !== B.n) return false; } return true; };
    const G = new Map(), D = new Map(), H = [], push = (f, s) => { H.push([f, s]); let i = H.length - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break;[H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break;[H[c], H[i]] = [H[i], H[c]]; i = c; } } return t[1]; };
    const h = (i, j) => Math.max(0, B.i - i, i - B.i - B.w) + Math.max(0, B.j - j, j - B.j - B.d);
    for (const [i, j, l] of pA) if (libera(i, j)) { const s = this.q(i, j) * 4 + l, c = this.r() * 1.5; G.set(s, c); push(c + h(i, j), s); }
    let giro = 0; while (H.length && giro++ < 9000) { const s = pop(), l = s & 3, q = s >> 2, i = q % N, j = (q / N) | 0, g = G.get(s); if (D.get(s) === 'x') continue;
      if (fine.has(q) && fine.get(q) === (l + 2) % 4) { const o = []; let k = s; while (k !== undefined) { const v = k >> 2; o.push([v % N, (v / N) | 0]); k = D.get(k); } return o.reverse().filter((c, n, a) => !n || c[0] !== a[n - 1][0] || c[1] !== a[n - 1][1]); }
      const vicinoB = this.tocca(i, j, B), vicinoA = this.tocca(i, j, A) && G.get(s) > 2;
      for (let m = 0; m < 4; m++) { if (m === (l + 2) % 4) continue; const a = i + DX[m], b = j + DZ[m]; if (m === l) { if (!libera(a, b)) continue; const t = this.q(a, b) * 4 + m, e = g + 1 + (vicinoA ? 3 : 0) + (vicinoB ? 1 : 0); if (e < (G.get(t) ?? 1e9)) { G.set(t, e); D.set(t, s); push(e + h(a, b), t); } } else { const t = q * 4 + m, e = g + 2.6; if (e < (G.get(t) ?? 1e9)) { G.set(t, e); D.set(t, s); push(e + h(i, j), t); } } } }
    return null;
  }
  tocca(i, j, R) { return i >= R.i - 1 && i <= R.i + R.w && j >= R.j - 1 && j <= R.j + R.d; }
  apri(A, B, c) { const p = { n: this.passi.length, c, q: null, a: A.n, b: B.n }; for (const [i, j] of c) this.P[this.q(i, j)] = p.n; this.passi.push(p); A.vic.push({ R: B, p }); B.vic.push({ R: A, p }); return p; }
  // caselle dove si possono mettere gradini: dritte, né prima né ultima
  rampe(c) { const o = []; for (let k = 1; k < c.length - 1; k++) if (c[k + 1][0] - c[k][0] === c[k][0] - c[k - 1][0] && c[k + 1][1] - c[k][1] === c[k][1] - c[k - 1][1]) o.push(k); return o; }
  alza(p, A, B) { const da = p.a === A.n, y0 = da ? A.y : B.y, y1 = da ? B.y : A.y, L = this.rampe(p.c), k = Math.ceil(Math.abs(y1 - y0) / 1.2 - 1e-6), s = Math.max(0, (L.length - k) >> 1), U = new Set(L.slice(s, s + k)); let y = y0; p.q = p.c.map((_, i) => { const a = y; if (U.has(i)) y += (y1 - y0) / k; return [a, y]; }); }

  // ---------- quote ----------
  casella(i, j) { const q = this.q(i, j), s = this.S[q]; if (s >= 0) { const R = this.stanze[s]; return { R, y0: R.y, y1: R.y, dx: 0, dz: 0, cima: R.y + R.h }; } return this.F.get(q) || null; }
  // altezza del pavimento; nella roccia vale quella della casella aperta più vicina
  quota = (x, z) => {
    const i = this.i(x), j = this.i(z); let c = i > 0 && j > 0 && i < N - 1 && j < N - 1 ? this.casella(i, j) : null;
    if (!c) { let bd = 1e9; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const e = i + a > 0 && j + b > 0 && i + a < N && j + b < N && this.casella(i + a, j + b); if (!e) continue; const d = Math.max(0, Math.abs(x - this.x(i + a)) - T / 2) + Math.max(0, Math.abs(z - this.x(j + b)) - T / 2); if (d < bd) { bd = d; c = e; } } return c ? (c.y0 + c.y1) / 2 : 0; }
    let y = c.y0; if (c.y0 !== c.y1) y += (c.y1 - c.y0) * clamp(((x - this.x(i)) * c.dx + (z - this.x(j)) * c.dz) / T + .5); if (c.R?.vasca && this.inVasca(c.R, x, z)) y -= .62; return y;
  };
  inVasca(R, x, z) { const v = R.vasca; return Math.abs(x - R.x) < v.hx && Math.abs(z - R.z) < v.hz && !(Math.abs(x - R.x) < v.ponte || Math.abs(z - R.z) < v.ponte); }
  muro(x, z) { const i = this.i(x), j = this.i(z); if (i < 0 || j < 0 || i >= N || j >= N) return true; const c = this.casella(i, j); if (!c) return true; return c.R?.k === 'rotonda' && hyp(x, z, c.R.x, c.R.z) > c.R.hx + .05 && !this.porta(c.R, x, z); }
  porta(R, x, z) { return (Math.abs(x - R.x) < T / 2 || Math.abs(z - R.z) < T / 2); }
  cielo = (x, z) => { const c = this.casella(clamp(this.i(x), 0, N - 1), clamp(this.i(z), 0, N - 1)); return c ? c.cima - (c.R ? c.R.k === 'rotonda' ? c.R.h * .45 : .4 : .9) : 1e9; };

  // ---------- arredi ----------
  // campate di una stanza: metri lungo la larghezza (x) e la lunghezza (z)
  campate(R) {
    const giu = (n, p) => { const m = n * T, k = Math.max(1, Math.round(m / p)); return Array(k).fill(m / k); }, A = R.asse, la = A ? R.d : R.w, lu = A ? R.w : R.d; let a, b;
    if (R.k === 'trono') { const V = [8, 32, 8], L = giu(14, 8); return R.uscita % 2 ? [L, V] : [V, L]; }
    if (R.k === 'navata') { a = [6, la * T - 12, 6]; b = giu(lu, 8); } else if (R.k === 'galleria') { a = [la * T]; b = giu(lu, 6); } else if (R.k === 'cisterna') { a = giu(la, 9.4); b = giu(lu, 9.4); } else if (R.k === 'ossario') { a = giu(la, 8); b = giu(lu, 8); } else if (R.k === 'cappella') { a = [la * T]; b = giu(lu, 7); } else if (R.k === 'rifugio' || R.k === 'arrivo') { a = giu(la, 20); b = giu(lu, 20); } else { a = giu(la, 8); b = giu(lu, 8); }
    return A ? [b, a] : [a, b];
  }
  arreda() {
    const r = this.r; this.cose = []; const metti = (R, k, x, z, a = 0, s = 1, o = {}) => { const c = { k, x, z, y: this.quota(x, z), a, s, st: R.n, v: r.i(0, 99), ...o }; this.cose.push(c); (R.cose ||= []).push(c); return c; };
    for (const R of this.stanze) {
      R.cose = []; const [ax, az] = R.camp = this.campate(R), X = [-R.hx], Z = [-R.hz]; for (const v of ax) X.push(X[X.length - 1] + v); for (const v of az) Z.push(Z[Z.length - 1] + v);
      // vicino alle porte non si mette niente
      const via = R.vic.map(({ p }) => { const c = p.a === R.n && this.tocca(...p.c[0], R) ? p.c[0] : p.c[p.c.length - 1]; return [this.x(c[0]), this.x(c[1])]; }); if (R.scala) via.push([this.x(R.scala[0][0]), this.x(R.scala[0][1])]); R.porte = via;
      const libero = (x, z, m = 4.2) => via.every(([a, b]) => hyp(a, b, x, z) > m) && R.cose.every(c => hyp(c.x, c.z, x, z) > (c.k === 'colonna' || c.k === 'pilone' ? 2 : 2.6)), P = (u, v) => R.asse ? [R.x + v, R.z + u] : [R.x + u, R.z + v], [HU, HV] = R.asse ? [R.hz, R.hx] : [R.hx, R.hz], gira = R.asse ? Math.PI / 2 : 0;
      const colonne = (k, s) => { for (let i = 1; i < X.length - 1; i++) for (let j = 1; j < Z.length - 1; j++) metti(R, k, R.x + X[i], R.z + Z[j], 0, s); }, lungo = (n, k, m, s = 1) => { for (let t = 0, c = 0; t < 60 && c < n; t++) { const l = r.i(0, 3), u = l % 2 ? (l === 1 ? 1 : -1) * (HU - m) : r.r(-HU + 2, HU - 2), v = l % 2 ? r.r(-HV + 2, HV - 2) : (l === 0 ? -1 : 1) * (HV - m), [x, z] = P(u, v); if (!libero(x, z, 5)) continue; metti(R, k, x, z, Math.atan2(R.asse ? -(l % 2 ? 0 : v) : -(l % 2 ? u : 0), R.asse ? -(l % 2 ? u : 0) : -(l % 2 ? 0 : v)), s * r.r(.85, 1.15)); c++; } };
      if (R.k === 'navata') { colonne('pilone', .9); for (let v = -HV + 9; v < HV - 11; v += 3.2) for (const s of [-1, 1]) if (r() < .72) { const [x, z] = P(s * r.r(3.1, 3.5), v); if (libero(x, z, 3.5)) metti(R, 'panca', x, z, gira + r.r(-.12, .12) + (r() < .12 ? .8 : 0)); } { const f = r() < .5 ? 1 : -1, [x, z] = P(0, f * (HV - 5.5)); if (libero(x, z, 6)) metti(R, 'altare', x, z, gira + (f > 0 ? Math.PI : 0)); for (const s of [-1, 1]) { const [a, b] = P(s * 4.6, f * (HV - 5)); if (libero(a, b, 4)) metti(R, 'braciere', a, b); } } lungo(3, 'statua', 1.5); lungo(3, 'candele', 1.2); }
      else if (R.k === 'sala') { colonne('colonna', 1); for (let k = 0; k < 7; k++) { const [x, z] = P(r.r(-HU + 3, HU - 3), r.r(-HV + 3, HV - 3)); if (libero(x, z, 5)) metti(R, 'sarcofago', x, z, r.i(0, 3) * Math.PI / 2 + r.r(-.08, .08)); } lungo(2, 'braciere', 1.6); lungo(3, 'urne', 1); lungo(2, 'crollo', .8, .8); }
      else if (R.k === 'ossario') { colonne('pilone', .75); lungo(5, 'ossa', 1.6, 1.2); lungo(2, 'candele', 1.2); lungo(3, 'urne', .9); lungo(1, 'crollo', .8); }
      else if (R.k === 'cisterna') { R.vasca = { hx: R.hx - 4.4, hz: R.hz - 4.4, ponte: 2.1 }; for (let i = 1; i < X.length - 1; i++) for (let j = 1; j < Z.length - 1; j++) metti(R, 'colonna', R.x + X[i], R.z + Z[j], 0, 1); lungo(2, 'braciere', 1.6); lungo(2, 'urne', 1); }
      else if (R.k === 'cappella') { const f = r() < .5 ? 1 : -1, [x, z] = P(0, f * (HV - 3.4)); if (libero(x, z, 5)) metti(R, 'altare', x, z, gira + (f > 0 ? Math.PI : 0)); for (let v = -HV + 5; v < HV - 6; v += 2.6) for (const s of [-1, 1]) { const [a, b] = P(s * 3, f * v); if (libero(a, b, 4)) metti(R, 'panca', a, b, gira + r.r(-.1, .1)); } lungo(3, 'candele', 1.1); lungo(1, 'statua', 1.4); }
      else if (R.k === 'rotonda') { metti(R, r() < .5 ? 'pozzo' : 'statua', R.x, R.z, r() * 6.28, R.k === 'rotonda' ? 1.5 : 1); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.2832; metti(R, 'colonna', R.x + Math.sin(a) * (R.hx - 5.2), R.z + Math.cos(a) * (R.hx - 5.2), 0, 1.15); } for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * 6.2832; metti(R, 'braciere', R.x + Math.sin(a) * 5.4, R.z + Math.cos(a) * 5.4); } for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * 6.2832 + .22; metti(R, 'sarcofago', R.x + Math.sin(a) * (R.hx - 2.6), R.z + Math.cos(a) * (R.hx - 2.6), a); } }
      else if (R.k === 'galleria') { lungo(Math.round(HV / 5), 'tomba', 1.5); lungo(2, 'urne', .9); lungo(2, 'ossa', 1.3); lungo(1, 'candele', 1); }
      else if (R.k === 'rifugio') { metti(R, 'fuoco', R.x, R.z); for (const s of [-1, 1]) metti(R, 'giaciglio', R.x + s * 2.9, R.z + 1.4 * s, s * .4); this.rifugi = [...this.rifugi || [], R]; }
      else if (R.k === 'arrivo') { for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) metti(R, 'braciere', R.x + a * (R.hx - 2), R.z + b * (R.hz - 2)); lungo(2, 'urne', 1); lungo(1, 'candele', 1.2); }
      else if (R.k === 'trono') { colonne('pilone', 1.35); const l = R.uscita, dx = DX[l], dz = DZ[l], prof = (l % 2 ? R.hx : R.hz); for (const s of [-1, 1]) { for (const f of [-.62, 0, .55]) metti(R, 'braciere', R.x + dx * prof * f + (l % 2 ? 0 : s * 11), R.z + dz * prof * f + (l % 2 ? s * 11 : 0), 0, 1.5); metti(R, 'statua', R.x + dx * (prof - 3) + (l % 2 ? 0 : s * 5.4), R.z + dz * (prof - 3) + (l % 2 ? s * 5.4 : 0), Math.atan2(-dx, -dz), 1.5); } lungo(6, 'ossa', 2.4, 1.6); }
    }
    // forzieri: contro un muro, lontani dalle porte. Nelle stanze senza altra uscita stanno i più ricchi
    this.forzieri = []; { const S = this.stanze.filter(R => !['arrivo', 'trono', 'rifugio', 'rotonda'].includes(R.k)).map(R => [R.vic.length === 1 ? r() * .4 : r() + .25, R]).sort((a, b) => a[0] - b[0]).slice(0, r.i(9, 12)); for (const [, R] of S) for (let t = 0; t < 14; t++) { const l = r.i(0, 3), lx = l % 2, x = R.x + (lx ? DX[l] * (R.hx - .75) : r.r(-R.hx + 2.4, R.hx - 2.4)), z = R.z + (lx ? r.r(-R.hz + 2.4, R.hz - 2.4) : DZ[l] * (R.hz - .75)); if (R.porte.some(([a, b]) => hyp(a, b, x, z) < 4.6) || R.cose.some(c => hyp(c.x, c.z, x, z) < 2.3)) continue; const f = { x, z, y: R.y, a: Math.atan2(-DX[l], -DZ[l]), st: R.n, ricco: R.vic.length === 1 ? 1 : 0 }; this.forzieri.push(f); break; } }
    { const A = this.stanze[0], l = A.uscita, dx = -DX[l], dz = -DZ[l]; this.nascita = { x: this.x(A.scala[0][0]) + dx * 5, z: this.x(A.scala[0][1]) + dz * 5, yaw: Math.atan2(dx, dz) }; }
  }
  // ---------- ostacoli ----------
  muri() {
    const o = [], sp = .6, aperta = (i, j) => this.S[this.q(i, j)] >= 0 || this.F.has(this.q(i, j)), tonda = (i, j) => { const s = this.S[this.q(i, j)]; return s >= 0 && this.stanze[s].k === 'rotonda'; };
    for (const oriz of [1, 0]) for (const v of [1, -1]) for (let a = 1; a < N - 1; a++) { let s = -1; for (let b = 0; b <= N; b++) { const ok = b < N && (oriz ? aperta(b, a) && !aperta(b, a + v) && !tonda(b, a) : aperta(a, b) && !aperta(a + v, b) && !tonda(a, b)); if (s >= 0 && (!ok || b - s >= 9)) { const c = ((s + b) / 2) * T - LATO / 2, l = (b - s) * T / 2, e = this.x(a) + v * (T / 2 + sp); o.push(oriz ? { t: 0, x: c, z: e, hx: l, hz: sp, a: 0, y0: -99, y1: 99, muro: 1 } : { t: 0, x: e, z: c, hx: sp, hz: l, a: 0, y0: -99, y1: 99, muro: 1 }); s = -1; } if (ok && s < 0) s = b; } }
    for (const R of this.stanze) if (R.k === 'rotonda') { const n = 36, rr = R.hx + sp; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = R.x + Math.sin(a) * rr, z = R.z + Math.cos(a) * rr; if (R.porte.some(([p, q]) => Math.abs(p - R.x) < 1 ? Math.abs(x - R.x) < T / 2 + 1.2 && (z - R.z) * (q - R.z) > 0 : Math.abs(z - R.z) < T / 2 + 1.2 && (x - R.x) * (p - R.x) > 0)) continue; o.push({ t: 0, x, z, hx: Math.PI * rr / n + .1, hz: sp, a, y0: -99, y1: 99, muro: 1 }); } for (const [p, q] of R.porte) { const lx = Math.abs(p - R.x) < 1; for (const s of [-1, 1]) o.push(lx ? { t: 0, x: R.x + s * (T / 2 + 1), z: q + Math.sign(R.z - q) * 2.2, hx: 1, hz: .6, a: 0, y0: -99, y1: 99, muro: 1 } : { t: 0, x: p + Math.sign(R.x - p) * 2.2, z: R.z + s * (T / 2 + 1), hx: .6, hz: 1, a: 0, y0: -99, y1: 99, muro: 1 }); } }
    for (const c of [...this.cose, ...this.forzieri.map(f => ({ ...f, k: 'forziere', s: 1 }))]) for (const [t, x, z, a, b, y0, y1, p] of INGOMBRI[c.k]?.(c.s) || []) { const C = Math.cos(c.a), S = Math.sin(c.a), px = c.x + x * C + z * S, pz = c.z - x * S + z * C; o.push(t ? { t: 1, x: px, z: pz, r: a, y0: c.y + y0, y1: c.y + y1, ...p } : { t: 0, x: px, z: pz, hx: a, hz: b, a: c.a, y0: c.y + y0, y1: c.y + y1, ...p }); }
    // la grata della discesa: si toglie quando il guardiano cade
    { const p = this.discesa, [i, j] = p.c[1], l = this.stanze[1].uscita; this.grata = { t: 0, x: this.x(i) - DX[l] * 1.6, z: this.x(j) - DZ[l] * 1.6, hx: l % 2 ? .25 : T / 2, hz: l % 2 ? T / 2 : .25, a: 0, y0: -99, y1: 99, grata: 1 }; }
    // i fondi delle due scale
    for (const p of [this.salita, this.discesa]) { const [i, j] = p.c[3], [a, b] = p.c[2]; o.push({ t: 0, x: this.x(i) + (i - a) * 1.4, z: this.x(j) + (j - b) * 1.4, hx: i - a ? .6 : T / 2, hz: i - a ? T / 2 : .6, a: 0, y0: -99, y1: 99, muro: 1 }); }
    return o;
  }

  // ---------- chi ci abita ----------
  // gruppi: { tipo, x, z, n, st }. Il numero cresce poco con la profondità: crescono i tipi e la forza
  popola() {
    const r = this.r, p = this.piano, G = this.gruppi = [], tipi = [['scheletro', 6, 1], ['ratto', 4, 1], ['ghoul', 3, 1], ['arciere', 3, 1], ['ragno', 2, 2], ['adepto', 2, 2], ['segugio', 2.5, 3], ['corazzato', 2, 3]].filter(t => p >= t[2]), tot = tipi.reduce((a, t) => a + t[1], 0), uno = () => { let v = r() * tot; for (const t of tipi) if ((v -= t[1]) <= 0) return t[0]; return 'scheletro'; };
    const occupa = (x, z) => this.cose.some(c => hyp(c.x, c.z, x, z) < 1.7);
    for (const R of this.stanze) {
      if (R.k === 'arrivo' || R.k === 'rifugio' || R.k === 'trono') continue; const area = R.w * R.d, n = Math.max(1, Math.round(area / 22 * r.r(.7, 1.2) * (.6 + .045 * p))), scorta = hyp(R.x, R.z, this.nascita.x, this.nascita.z) < 40;
      const centri = []; for (let g = 0; g < n; g++) { let cx, cz; for (let v = 0; v < 9; v++) { cx = R.x + r.r(-.72, .72) * R.hx; cz = R.z + r.r(-.72, .72) * R.hz; if (centri.every(c => hyp(c[0], c[1], cx, cz) > 9.5)) break; } centri.push([cx, cz]); const t = uno(), q = t === 'ratto' ? r.i(4, 7) : t === 'corazzato' || t === 'adepto' ? 1 : t === 'segugio' || t === 'ragno' ? r.i(1, 3) : r.i(2, scorta ? 3 : 4), L = [[t, q]]; if (t === 'corazzato') L.push(['scheletro', r.i(1, 3)]); if (t === 'adepto') L.push([r() < .5 ? 'ghoul' : 'scheletro', r.i(1, 3)]); if (t === 'scheletro' && r() < .4) L.push(['arciere', 1]);
        for (const [k, m] of L) for (let i = 0; i < m; i++) for (let v = 0; v < 12; v++) { const x = cx + r.r(-3.4, 3.4), z = cz + r.r(-3.4, 3.4); if (Math.abs(x - R.x) > R.hx - 1.2 || Math.abs(z - R.z) > R.hz - 1.2 || R.k === 'rotonda' && hyp(x, z, R.x, R.z) > R.hx - 1.5 || occupa(x, z)) continue; G.push({ tipo: k, x, z, yaw: r() * 6.28, st: R.n }); break; } }
    }
    // campioni: a guardia dei forzieri più ricchi, e qualcuno in giro
    { const V = ['rapido', 'gelido', 'ardente', 'vorace', 'corazza'], K = tipi.map(t => t[0]).filter(t => t !== 'ratto'), S = this.forzieri.filter(f => f.ricco).map(f => [f.x + Math.sin(f.a) * 3, f.z + Math.cos(f.a) * 3, f.st]), altre = this.stanze.filter(R => ['navata', 'sala', 'cisterna', 'rotonda'].includes(R.k)); for (let i = S.length; i < 5 && altre.length; i++) { const R = altre.splice(r.i(0, altre.length - 1), 1)[0]; S.push([R.x + r.r(-.4, .4) * R.hx, R.z + r.r(-.4, .4) * R.hz, R.n]); } for (const [x, z, st] of S.slice(0, 7)) for (let v = 0; v < 12; v++) { const a = x + r.r(-1, 1) * v * .4, b = z + r.r(-1, 1) * v * .4; if (occupa(a, b) || this.muro(a, b)) continue; G.push({ tipo: r.pick(K), vizio: r.pick(V), x: a, z: b, yaw: r() * 6.28, st }); break; } }
    for (const c of this.passi) if (c.b >= 0 && c.c.length > 7 && r() < .3) { const [i, j] = c.c[c.c.length >> 1]; for (let k = 0; k < 2; k++) G.push({ tipo: r() < .5 ? 'ratto' : 'scheletro', x: this.x(i) + r.r(-1, 1), z: this.x(j) + r.r(-1, 1), yaw: r() * 6.28, st: -1 }); }
    { const R = this.stanze[1], l = R.uscita; this.guardiano = { x: R.x + DX[l] * R.hx * .3, z: R.z + DZ[l] * R.hz * .3, yaw: Math.atan2(-DX[l], -DZ[l]), st: 1, seme: this.r.i(0, 1e9) }; }
  }
}
