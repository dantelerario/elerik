// Il tempo: ore, luce e meteo del paese. Sottoterra è spento (Z.dng).
import { Tx } from './lingua.js';
import { THREE } from './gfx.js';
import { clamp, lerp, sstep } from './util.js';

// Ore intere del ciclo: un giorno dura 48 minuti veri
export const RATE = 24 / (48 * 60);
// ritocchi al cielo di base di ogni mappa (che è sempre la sua sera). s: ora di inizio della fase piena, e: fine
const NIGHT = { top: 0x0c1018, mid: 0x262b36, cl: 0x666a76, cd: 0x15171d, sc: 0xb8c0d0, si: 2.1, fa: 0x2a2e36, fb: 0x4c505a, hs: 0x6c7484, hg: 0x383530, hi: 1.85, rim: 0x8c96aa, moon: 0xe8e8e4, disc: .034, stars: 1.1, lift: [.008, .01, .015], gain: [.99, 1, 1.02], exp: 2.3 };
const PH = {
  paese: { alba: { top: 0x343a52, mid: 0x7c6a74, cl: 0xd8a890, cd: 0x4c404c, si: 3, fogk: 1.7 }, giorno: { top: 0x3e5a86, mid: 0x93a6ba, cl: 0xe4dccc, cd: 0x80808a, sc: 0xffe8c8, si: 5.4, fa: 0x8094a8, fb: 0xd0c4ac, hs: 0xa4b8d4, hg: 0x6a5e48, hi: 1.75, rim: 0xa8a49c, moon: 0xffeacc, exp: 1.6 }, notte: NIGHT },
};
// il meteo: [tipo, peso]
const WX = { paese: [['sereno', 4], ['velato', 4], ['nebbia', 3], ['pioggia', 1.5]] };
export const WXN = { sereno: Tx('cielo sereno'), velato: Tx('cielo coperto'), pioggia: Tx('pioggia'), temporale: Tx('temporale'), nebbia: Tx('nebbia'), neve: Tx('neve'), bufera: Tx('bufera') };
// cov: nuvole in più, sun: luce diretta, fog: nebbia, wet: bagnato, rain/snow: fiocchi e gocce, wind: vento, dk: cielo scuro
const WP = { sereno: { cov: -.08, sun: 1.08, fog: .62, sh: .5 }, velato: { cov: .2, sun: .62, fog: 1.15, dk: .12, sh: .25 }, pioggia: { cov: .34, sun: .3, fog: 1.7, wet: 1, rain: .62, wind: .4, dk: .3, sh: .1 }, temporale: { cov: .42, sun: .16, fog: 1.9, wet: 1, rain: 1, wind: 1, dk: .46, storm: 1, sh: 0 }, nebbia: { cov: .14, sun: .5, fog: 2.1, wet: .35, dk: .06, sh: .1 }, neve: { cov: .22, sun: .6, fog: 1.7, snow: .55, wind: .2, dk: .08, sh: .15 }, bufera: { cov: .4, sun: .3, fog: 3.4, snow: 1, wind: 1.3, dk: .2, sh: 0 } };
const W0 = { cov: 0, sun: 1, fog: 1, wet: 0, rain: 0, snow: 0, wind: 0, dk: 0, storm: 0, sh: .4 };
const COLS = ['top', 'mid', 'cl', 'cd', 'sc', 'fa', 'fb', 'hs', 'hg', 'rim', 'moon'], NUM = ['si', 'hi', 'disc', 'stars', 'exp', 'fogk', 'aurk'], VEC = ['lift', 'gain'];

// colori del cielo più vivi, a parità di luce
const vivo = (c, s) => { const l = c.r * .3 + c.g * .59 + c.b * .11; return c.setRGB(Math.max(0, l + (c.r - l) * s), Math.max(0, l + (c.g - l) * s), Math.max(0, l + (c.b - l) * s)); };

export class Day {
  constructor() { this.t = 17; this.wx = 'sereno'; this.w = { ...W0 }; this.left = 200; this.fix = null; this.tmp = new THREE.Color(); this.out = { col: Object.fromEntries(COLS.map(k => [k, new THREE.Color()])), lift: [0, 0, 0], gain: [1, 1, 1], sun: new THREE.Vector3() }; }
  zone(Z, id) { id = Z.like || id; this.id = id; this.S = Z.sky; this.on = !Z.dng && !!PH[id]; const P = PH[id] || {}, base = { fogk: 1, aurk: 1, stars: 0, ...Z.sky }; const mk = o => { const r = {}; const s = { ...base, ...o }; for (const k of COLS) r[k] = vivo(new THREE.Color(s[k]), !this.on || k === 'moon' || k === 'sc' ? 1 : 1.2); for (const k of NUM) r[k] = s[k] ?? 1; if (this.on) { r.exp *= 1.1; r.hi *= 1.12; } for (const k of VEC) r[k] = s[k]; return r; }; this.k = { sera: mk({ disc: base.disc }), alba: mk(P.alba || {}), giorno: mk(P.giorno || {}), notte: mk(P.notte || {}) }; if (this.on && !WX[id].some(q => q[0] === this.wx)) this.wx = 'sereno'; Object.assign(this.w, W0, WP[this.wx] || {}); if (!this.on) Object.assign(this.w, W0, { cov: 0, sh: 0 }); }
  hour() { return this.fix ?? this.t; }
  night() { const h = this.hour(); return clamp(1 - sstep(5, 6.6, h) + sstep(18.9, 20.6, h)); }
  // pesi delle quattro luci
  mix() { const h = this.hour(), n = clamp(1 - sstep(4.6, 6, h) + sstep(19.2, 20.6, h)), g = sstep(7, 9.4, h) * (1 - sstep(14.5, 17.4, h)), al = sstep(4.6, 6, h) * (1 - sstep(7, 9.4, h)); return { notte: n, giorno: g * (1 - n), alba: al * (1 - n), sera: Math.max(0, 1 - n - g - al) }; }
  wxn() { return WXN[this.wx]; }
  name() { const h = this.hour(); return h < 4.8 || h >= 21 ? Tx('Notte') : h < 7 ? Tx('Alba') : h < 11.5 ? Tx('Mattina') : h < 13.5 ? Tx('Mezzogiorno') : h < 17 ? Tx('Pomeriggio') : h < 19.6 ? Tx('Sera') : Tx('Crepuscolo'); }
  // direzione della luce e quanto è alta sull'orizzonte
  body(o) { const B = this.S.sun, el0 = B[1] / Math.hypot(...B), az0 = Math.atan2(B[0], B[2]), h = this.hour(); if (!this.on) { o.set(...B).normalize(); return 1; } let el, az, k; if (h > 5.2 && h < 20) { const p = (h - 5.2) / 14.8; el = Math.max(.02, Math.sin(p * Math.PI) * .86); const p1 = (17.6 - 5.2) / 14.8, e1 = Math.sin(p1 * Math.PI) * .86; el = lerp(el, el * el0 / e1, sstep(.62, .84, p)); az = az0 + (p1 - p) * 2.5; k = sstep(5.3, 6.4, h) * (1 - sstep(18.9, 19.9, h)); } else { const p = ((h - 20 + 24) % 24) / 9.2; el = .3 + .34 * Math.sin(p * Math.PI); az = az0 + 1.2 - p * 1.9; k = sstep(0, .09, p) * (1 - sstep(.91, 1, p)); } const c = Math.sqrt(1 - el * el); o.set(Math.sin(az) * c, el, Math.cos(az) * c); return k; }
  pick(r = Math.random()) { const L = WX[this.id], s = L.reduce((a, q) => a + q[1], 0); r *= s; for (const q of L) if ((r -= q[1]) <= 0) return q[0]; return 'sereno'; }
  force(k) { if (WP[k]) { this.wx = k; this.left = 420; this.quick = 1; } }
  step(dt) { if (!this.on) return; this.t = (this.t + dt * RATE) % 24; this.left -= dt; if (this.left <= 0 && !this.calm) { const p = this.wx; this.wx = this.pick(); if (this.wx === p) this.wx = this.pick(); this.left = 200 + Math.random() * 280; } const T = { ...W0, ...WP[this.wx] }, k = 1 - Math.exp(-dt / (this.quick ? .6 : 13)); for (const q in T) this.w[q] += (T[q] - this.w[q]) * (q === 'wet' && T[q] < this.w[q] ? k * .35 : k); if (this.quick && (this.quick -= dt * .3) <= 0) this.quick = 0; }
  // miscela finale
  now() { const m = this.on ? this.mix() : { sera: 1, alba: 0, giorno: 0, notte: 0 }, o = this.out, w = this.w; for (const k of COLS) { const c = o.col[k].setRGB(0, 0, 0); for (const p in m) if (m[p] > 0) { const q = this.k[p][k]; c.r += q.r * m[p]; c.g += q.g * m[p]; c.b += q.b * m[p]; } } for (const k of NUM) { o[k] = 0; for (const p in m) o[k] += this.k[p][k] * m[p]; } for (const k of VEC) for (let i = 0; i < 3; i++) { o[k][i] = 0; for (const p in m) o[k][i] += this.k[p][k][i] * m[p]; } o.lit = this.body(o.sun); o.m = m;
    if (w.dk > .001) { const g = this.tmp, D = (c, a) => { const l = c.r * .3 + c.g * .5 + c.b * .2; g.setRGB(l * .82, l * .9, l); c.lerp(g, a); }; for (const k of ['top', 'mid', 'cl', 'cd', 'fa', 'fb', 'hs', 'sc']) D(o.col[k], Math.min(1, w.dk * 1.7)); for (const k of ['top', 'mid', 'cl', 'cd']) o.col[k].multiplyScalar(1 - w.dk * .55); o.col.fa.multiplyScalar(1 - w.dk * .22); o.col.fb.lerp(o.col.fa, Math.min(1, w.dk * 1.6)); }
    o.si *= o.lit * w.sun; o.hi *= 1 + (1 - w.sun) * .12; o.cov = clamp(this.S.cov + w.cov, 0, .98); o.aurk *= 1 - clamp(w.cov * 2.4); o.stars *= 1 - clamp(w.cov * 2); return o; }
}
