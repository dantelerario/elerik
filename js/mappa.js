// La mappa del livello: si disegna solo ciò che si è visto. Piccola nell'angolo, grande a richiesta.
import { T, N, LATO } from './livello.js';
const S = 6, OSSO = '#ddd8c8', FONDO = '#5d5a50', PASSO = '#48463f';
export class Mappa {
  constructor(cv) { this.cv = cv; this.x = cv.getContext('2d'); this.grande = false; }
  // visto: ciò che era già stato esplorato, se si riprende una discesa
  entra(L, visto = []) { this.L = L; if (!L) return; this.v = new Set(visto); const c = this.base = document.createElement('canvas'); c.width = c.height = N * S; this.b = c.getContext('2d'); for (const k of this.v) this.segna(k); this.t = 0; }
  segna(k) { const L = this.L, b = this.b; if (k < 1000) { const R = L.stanze[k]; b.fillStyle = R.k === 'rifugio' ? '#8a6a3c' : R.k === 'trono' ? '#6d3a2c' : FONDO; if (R.k === 'rotonda') { b.beginPath(); b.arc((R.i + R.w / 2) * S, (R.j + R.d / 2) * S, R.w / 2 * S, 0, 7); b.fill(); } else b.fillRect(R.i * S, R.j * S, R.w * S, R.d * S); b.strokeStyle = '#a09c90'; b.lineWidth = 1; if (R.k !== 'rotonda') b.strokeRect(R.i * S + .5, R.j * S + .5, R.w * S - 1, R.d * S - 1); } else { const q = k - 1000; b.fillStyle = PASSO; b.fillRect((q % N) * S, ((q / N) | 0) * S, S, S); } }
  vedi(x, z) { const L = this.L, i = L.i(x), j = L.i(z); for (let b = -3; b < 4; b++) for (let a = -3; a < 4; a++) { const u = i + a, v = j + b; if (u < 1 || v < 1 || u >= N - 1 || v >= N - 1) continue; const c = L.casella(u, v); if (!c) continue; let k; if (c.R) { if (Math.abs(a) > 1 || Math.abs(b) > 1) continue; k = c.R.n; } else k = 1000 + L.q(u, v); if (!this.v.has(k)) { this.v.add(k); this.segna(k); } } }
  // chi: { x, z }, yaw: dove guarda; M: la mischia, per segnare chi è sveglio vicino
  update(dt, x, z, yaw, M) {
    if (!this.L || (this.t -= dt) > 0) return; this.t = this.grande ? .05 : .08; this.vedi(x, z); const g = this.x, W = this.cv.width, H = this.cv.height, k = this.grande ? Math.min(W, H) / (N * S) * 1.0 : 1.55, p = v => (v + LATO / 2) / T * S, cx = this.grande ? N * S / 2 : p(x), cz = this.grande ? N * S / 2 : p(z);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.translate(W / 2, H / 2); g.scale(k, k); g.translate(-cx, -cz); g.imageSmoothingEnabled = false; g.globalAlpha = .9; g.drawImage(this.base, 0, 0); g.globalAlpha = 1; const L = this.L, punto = (a, b, c, r) => { g.fillStyle = c; g.beginPath(); g.arc(p(a), p(b), r / k, 0, 7); g.fill(); };
    if (this.v.has(0)) { const [i, j] = L.salita.c[2]; punto(L.x(i), L.x(j), '#8fb0e0', 4.5); } if (this.v.has(1)) { const [i, j] = L.discesa.c[2]; punto(L.x(i), L.x(j), '#c4cc58', 5); }
    for (const u of M?.vivi || []) if (!u.morto && u.stato === 'caccia') punto(u.x, u.z, u.D.capo ? '#ff6a40' : '#d8553c', u.D.capo ? 5 : 2.6);
    g.save(); g.translate(p(x), p(z)); g.scale(1 / k, 1 / k); g.rotate(Math.PI - yaw); g.fillStyle = OSSO; g.strokeStyle = '#14160e'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(0, 3.5); g.lineTo(-6, 7); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
}
