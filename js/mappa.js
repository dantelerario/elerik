// La mappa del livello: si disegna ciò che si è visto, più le porte ancora da aprire. Il guardiano compare quando si è trovata la sua sala. Piccola nell'angolo, grande a richiesta.
import { T, N, LATO } from './livello.js';
const S = 6, OSSO = '#ddd8c8', FONDO = '#5d5a50', PASSO = '#48463f', BORDO = '#a09c90', ZOLFO = '#c4cc58', BRACE = '#ff6a40';
export class Mappa {
  constructor(cv) { this.cv = cv; this.x = cv.getContext('2d'); this.grande = false; }
  // visto: ciò che era già stato esplorato, se si riprende una discesa
  entra(L, visto = []) { this.L = L; if (!L) return; this.v = new Set(visto); const c = this.base = document.createElement('canvas'); c.width = c.height = N * S; this.b = c.getContext('2d'); for (const k of this.v) this.segna(k); this.t = 0; this.porte = []; this.conta(); }
  // una stanza si disegna per caselle, così si vede la sua forma; i palchi sono più chiari, le fosse più scure, le scale rigate
  segna(k) {
    const L = this.L, b = this.b; if (k >= 1000) { const q = k - 1000; b.fillStyle = PASSO; b.fillRect((q % N) * S, ((q / N) | 0) * S, S, S); return; }
    const R = L.stanze[k]; if (R.k === 'rotonda') { b.fillStyle = FONDO; b.beginPath(); b.arc((R.i + R.w / 2) * S, (R.j + R.d / 2) * S, R.w / 2 * S, 0, 7); b.fill(); b.strokeStyle = BORDO; b.lineWidth = 1; b.stroke(); return; }
    const mia = (i, j) => L.C.get(L.q(i, j))?.R === R; for (let j = R.j; j < R.j + R.d; j++) for (let i = R.i; i < R.i + R.w; i++) { const c = L.C.get(L.q(i, j)); if (c?.R !== R) continue; const y = (c.y0 + c.y1) / 2 - R.y; b.fillStyle = R.k === 'rifugio' ? '#8a6a3c' : R.k === 'trono' ? (y > .1 ? '#7f4836' : '#6d3a2c') : R.segreta ? '#6a5578' : y > .1 ? '#726e61' : y < -.1 ? '#45433c' : FONDO; b.fillRect(i * S, j * S, S, S); if (c.y0 !== c.y1) { b.fillStyle = '#8a8676'; for (let q = 0; q < S; q += 2) if (c.dx) b.fillRect(i * S + q, j * S, 1, S); else b.fillRect(i * S, j * S + q, S, 1); } }
    b.fillStyle = BORDO; for (let j = R.j; j < R.j + R.d; j++) for (let i = R.i; i < R.i + R.w; i++) { if (!mia(i, j)) continue; if (!mia(i, j - 1)) b.fillRect(i * S, j * S, S, 1); if (!mia(i, j + 1)) b.fillRect(i * S, j * S + S - 1, S, 1); if (!mia(i - 1, j)) b.fillRect(i * S, j * S, 1, S); if (!mia(i + 1, j)) b.fillRect(i * S + S - 1, j * S, 1, S); }
  }
  scopri(k) { if (this.v.has(k)) return; this.v.add(k); this.segna(k); this.nuovo = 1; }
  vedi(x, z) {
    const L = this.L, i = L.i(x), j = L.i(z); for (let b = -3; b < 4; b++) for (let a = -3; a < 4; a++) { const u = i + a, v = j + b; if (u < 1 || v < 1 || u >= N - 1 || v >= N - 1) continue; const c = L.casella(u, v); if (!c) continue; if (c.R) { if (Math.abs(a) > 1 || Math.abs(b) > 1 || c.R.segreta && !c.R.vic[0].p.aperto) continue; this.scopri(c.R.n); } else if (!c.p.segreto || c.p.aperto) this.scopri(1000 + L.q(u, v)); }
    if (this.nuovo) this.conta();
  }
  // entrando in una stanza se ne vedono tutte le porte; quelle da cui non si è ancora passati restano segnate
  conta() {
    this.nuovo = 0; const L = this.L, P = this.porte = []; for (const R of L.stanze) { if (!this.v.has(R.n)) continue; for (const { R: Q, p } of R.vic) { if (p.segreto && !p.aperto) continue; const c = L.daQui(p, R); for (const [i, j] of c.slice(0, 2)) { const k = 1000 + L.q(i, j); if (!this.v.has(k)) { this.v.add(k); this.segna(k); } } if (this.v.has(Q.n)) continue; let n = 0; while (n < c.length - 1 && this.v.has(1000 + L.q(...c[n + 1]))) n++; P.push([L.x(c[n][0]), L.x(c[n][1])]); } } this.nuovo = 0;
  }
  // yaw: dove guarda; M: la mischia, per segnare chi è sveglio vicino; aiuto: la freccia verso il guardiano anche se non lo si è ancora trovato (solo per chi sviluppa)
  update(dt, x, z, yaw, M, aiuto) {
    if (!this.L || (this.t -= dt) > 0) return; this.t = this.grande ? .05 : .04; this.vedi(x, z); const g = this.x, W = this.cv.width, H = this.cv.height, dpr = W / (parseFloat(this.cv.style.width) || W), k = this.grande ? Math.min(W, H) / (N * S) : 1.45 * dpr, p = v => (v + LATO / 2) / T * S, cx = this.grande ? N * S / 2 : p(x), cz = this.grande ? N * S / 2 : p(z), ora = performance.now() / 1000;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.translate(W / 2, H / 2); g.scale(k, k); g.translate(-cx, -cz); g.imageSmoothingEnabled = false; g.globalAlpha = .9; g.drawImage(this.base, 0, 0); g.globalAlpha = 1; const L = this.L, u1 = dpr / k, punto = (a, b, c, r) => { g.fillStyle = c; g.beginPath(); g.arc(p(a), p(b), r * u1, 0, 7); g.fill(); };
    { const [i, j] = L.salita.c[2]; if (this.v.has(0)) punto(L.x(i), L.x(j), '#8fb0e0', 4.5); }
    for (const [a, b] of this.porte) { g.globalAlpha = .55 + .45 * Math.sin(ora * 3.2); punto(a, b, ZOLFO, this.grande ? 5 : 3.6); } g.globalAlpha = 1;
    for (const u of M?.vivi || []) if (!u.morto && u.stato === 'caccia') punto(u.x, u.z, u.D.capo ? BRACE : '#d8553c', u.D.capo ? 5 : 2.6);
    for (const q of this.segnati || []) punto(q.x, q.z, q.c, q.r || 3);
    // il portale aperto; poi il guardiano e, caduto lui, la scala. Se è fuori dal riquadro si vede una freccia sul bordo
    if (aiuto || this.v.has(1)) { const caduto = !M || M.cadutoCapo, [i, j] = L.discesa.c[2], R = L.stanze[1], mx = caduto ? L.x(i) : R.x, mz = caduto ? L.x(j) : R.z, c = caduto ? ZOLFO : BRACE; let sx = (p(mx) - cx) * k, sy = (p(mz) - cz) * k; const lim = Math.min(W, H) / 2 - 13 * dpr, fuori = Math.max(Math.abs(sx), Math.abs(sy)) > lim, a = Math.atan2(sy, sx); if (fuori) { const q = lim / Math.max(Math.abs(sx), Math.abs(sy)); sx *= q; sy *= q; } g.save(); g.setTransform(dpr, 0, 0, dpr, W / 2 + sx, H / 2 + sy); g.fillStyle = c; g.strokeStyle = '#14160e'; g.lineWidth = 1.5;
      if (fuori) { g.rotate(a); g.beginPath(); g.moveTo(10, 0); g.lineTo(-6, 8); g.lineTo(-2, 0); g.lineTo(-6, -8); g.closePath(); g.stroke(); g.fill(); } else if (caduto) { g.beginPath(); for (const [q, w] of [[-8, -7], [8, -7], [0, 8]]) g.lineTo(q, w); g.closePath(); g.stroke(); g.fill(); } else { g.beginPath(); g.moveTo(-9, -8); g.lineTo(-4, -4); g.lineTo(4, -4); g.lineTo(9, -8); g.lineTo(7, 3); g.lineTo(0, 9); g.lineTo(-7, 3); g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#14160e'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 3, 0, 1.6, 0, 7); g.fill(); } } g.restore(); this.dist = Math.hypot(mx - x, mz - z); }
    g.save(); g.translate(p(x), p(z)); g.scale(u1, u1); g.rotate(Math.PI - yaw); g.fillStyle = OSSO; g.strokeStyle = '#14160e'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(0, 3.5); g.lineTo(-6, 7); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
}
