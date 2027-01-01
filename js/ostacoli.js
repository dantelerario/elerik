// REGOLE. Ostacoli e pavimenti: solo numeri, niente grafica. Gira identico nel browser e nel server.
// Ogni ostacolo ha t: 0 scatola girata (hx, hz, a), 1 cilindro (r), 2 rampa (da y0 a y1 lungo +z).
// tronco: non ci si sale; vetro: ferma chi cammina ma non la telecamera.
import { clamp } from './util.js';

const CASELLA = 8, chiave = (i, j) => i * 4096 + j;
export class Ostacoli {
  // quota(x, z): altezza del terreno; lim: raggio oltre il quale non si va
  // cielo(x, z): altezza del soffitto, se c'è
  constructor(quota, lim = 1e9, cielo = null) { this.cielo = cielo; this.quota = quota; this.lim = lim; this.L = []; this.G = new Map(); }

  metti(lista) {
    for (const o of lista) {
      if (o.t !== 1) { o.c = Math.cos(o.a); o.s = Math.sin(o.a); }
      const R = (o.t === 1 ? o.r : Math.hypot(o.hx, o.hz)) + 1, k = v => Math.floor(v / CASELLA);
      this.L.push(o);
      for (let i = k(o.x - R); i <= k(o.x + R); i++) for (let j = k(o.z - R); j <= k(o.z + R); j++) {
        const q = chiave(i, j); (this.G.get(q) || this.G.set(q, []).get(q)).push(o);
      }
    }
    return this;
  }
  vicini(x, z) { return this.G.get(chiave(Math.floor(x / CASELLA), Math.floor(z / CASELLA))) || []; }

  // il pavimento sotto i piedi di chi sta all'altezza y; un gradino fino a 75 cm si sale camminando
  suolo(x, z, y = 1e9) {
    let h = this.quota(x, z);
    for (const o of this.vicini(x, z)) {
      if (o.t === 1) { if (!o.tronco && o.y1 <= y + .55 && o.y1 > h && (x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r) h = o.y1; continue; }
      const dx = x - o.x, dz = z - o.z, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
      if (Math.abs(lx) > o.hx || Math.abs(lz) > o.hz) continue;
      const t = o.t === 2 ? o.y0 + (o.y1 - o.y0) * clamp((lz + o.hz) / (2 * o.hz)) : o.y1;
      if (t <= y + .75 && t > h) h = t;
    }
    return h;
  }

  // spinge p fuori da ciò che tocca. r: raggio del corpo; y: quota dei piedi; H: altezza
  spingi(p, r, y, H = 1.8) {
    for (let giro = 0; giro < 2; giro++) for (const o of this.vicini(p.x, p.z)) {
      if (o.t === 2 || y + H < o.y0 || y + .6 > o.y1) continue;
      const dx = p.x - o.x, dz = p.z - o.z;
      if (o.t === 1) { const d = Math.hypot(dx, dz), m = o.r + r; if (d < m && d > 1e-4) { p.x = o.x + dx / d * m; p.z = o.z + dz / d * m; } continue; }
      const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c, qx = clamp(lx, -o.hx, o.hx), qz = clamp(lz, -o.hz, o.hz), ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
      if (d > r) continue;
      let nx = lx, nz = lz;
      if (d > 1e-4) { nx = qx + ex / d * r; nz = qz + ez / d * r; }
      else if (o.hx - Math.abs(lx) < o.hz - Math.abs(lz)) nx = Math.sign(lx || 1) * (o.hx + r); else nz = Math.sign(lz || 1) * (o.hz + r);
      p.x = o.x + nx * o.c + nz * o.s; p.z = o.z - nx * o.s + nz * o.c;
    }
    const d = Math.hypot(p.x, p.z); if (d > this.lim) { p.x *= this.lim / d; p.z *= this.lim / d; }
    return p;
  }

  // questo punto è dentro qualcosa di solido? (proiettili)
  pieno(x, y, z, m = 0) { for (const o of this.vicini(x, z)) { if (o.t === 2 || o.vetro || y < o.y0 - m || y > o.y1 + m) continue; const dx = x - o.x, dz = z - o.z; if (o.t === 1 ? Math.hypot(dx, dz) < o.r + m : Math.abs(dx * o.c - dz * o.s) < o.hx + m && Math.abs(dx * o.s + dz * o.c) < o.hz + m) return true; } return y < this.quota(x, z) - .1; }
  togli(o) { this.L = this.L.filter(q => q !== o); for (const [k, L] of this.G) if (L.includes(o)) this.G.set(k, L.filter(q => q !== o)); return this; }

  // quanta strada fa un raggio (origine, direzione unitaria) prima di toccare qualcosa. ampio: margine attorno al raggio
  raggio(ox, oy, oz, dx, dy, dz, max, ampio = 0) {
    let D = max; const visti = new Set(), n = Math.ceil(max / 3);
    for (let i = 0; i <= n; i++) for (const o of this.vicini(ox + dx * max * i / n, oz + dz * max * i / n)) {
      if (visti.has(o)) continue; visti.add(o); if (o.vetro) continue;
      // una rampa è piena sotto il suo piano: si cammina lungo il raggio a piccoli passi
      if (o.t === 2) { for (let t = .3; t < D; t += .3) { const px = ox + dx * t - o.x, pz = oz + dz * t - o.z, lx = px * o.c - pz * o.s, lz = px * o.s + pz * o.c; if (Math.abs(lx) < o.hx + ampio && Math.abs(lz) < o.hz + ampio && oy + dy * t < o.y0 + (o.y1 - o.y0) * clamp((lz + o.hz) / (2 * o.hz)) + ampio && oy + dy * t > Math.min(o.y0, o.y1) - 1.2) { D = Math.max(0, t - .3); break; } } continue; }
      let a = 0, b = D; const taglia = (p, v, h0, h1) => { if (Math.abs(v) < 1e-7) { if (p < h0 || p > h1) b = -1; return; } const t0 = (h0 - p) / v, t1 = (h1 - p) / v; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)); };
      taglia(oy, dy, o.y0 - ampio, o.y1 + ampio); if (a > b) continue; const px = ox - o.x, pz = oz - o.z;
      if (o.t === 1) {
        const r = o.r + ampio, A = dx * dx + dz * dz, B = px * dx + pz * dz, C = px * px + pz * pz - r * r; if (A < 1e-9) { if (C > 0) continue; }
        else { const q = B * B - A * C; if (q < 0) continue; const s = Math.sqrt(q); a = Math.max(a, (-B - s) / A); b = Math.min(b, (-B + s) / A); }
      } else { taglia(px * o.c - pz * o.s, dx * o.c - dz * o.s, -o.hx - ampio, o.hx + ampio); taglia(px * o.s + pz * o.c, dx * o.s + dz * o.c, -o.hz - ampio, o.hz + ampio); }
      if (a <= b && a < D) D = a;
    }
    for (let i = 1, m = Math.ceil(D / .4); i <= m; i++) { const t = D * i / m; const y = oy + dy * t; if (this.quota(ox + dx * t, oz + dz * t) > y - ampio || this.cielo && this.cielo(ox + dx * t, oz + dz * t) < y + ampio) return D * (i - 1) / m; }
    return D;
  }
}
