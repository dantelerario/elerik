// REGOLE. Che cosa succede quando una mossa di chi gioca arriva: colpi, proiettili, aree, lampi, scudi, stati. Sono metodi della mischia (nemici.js): solo numeri ed eventi.
import { clamp, angDiff, hyp } from './util.js';
import { colpiti, scossa } from './mosse.js';
import { RISERVE } from './doti.js';

const NIENTE = [], ALTO = 1.32, CUORE = .56; // da dove partono i tiri; a che punto del corpo si mira
export const elemento = (s, m) => m.el || s.el || 'fis';
const cuore = u => u.y + Math.min(1.25, u.h * CUORE);

export const POTERI = {
  bersagli() { return this.tregua ? [] : this.vivi.filter(u => !u.morto && u.vita > 0); },
  // chi sta più vicino alla linea di mira, entro l metri e a radianti
  mirato(s, l = 30, a = .3) {
    if (s.preso && !s.preso.morto && s.preso.vita > 0 && hyp(s.preso.x, s.preso.z, s.x, s.z) < l + 1) return s.preso; const p = s.punto, y = p ? Math.atan2(p.x - s.x, p.z - s.z) : s.yaw; let b = null, bv = 1e9;
    for (const u of this.bersagli()) { const d = hyp(u.x, u.z, s.x, s.z); if (d > l) continue; const q = Math.abs(angDiff(y, Math.atan2(u.x - s.x, u.z - s.z))); if (q > a + u.r / Math.max(1, d)) continue; const v = q * 14 + d * .12; if (v < bv && this.vedeDa(s, u)) { b = u; bv = v; } } return b;
  },
  vedeDa(s, u) { const ox = s.x, oy = s.y + ALTO, oz = s.z, dx = u.x - ox, dy = cuore(u) - oy, dz = u.z - oz, l = Math.hypot(dx, dy, dz) || 1; return this.O.raggio(ox, oy, oz, dx / l, dy / l, dz / l, l) > l - .4 - u.r; },
  // il punto guardato, entro la portata, posato sul pavimento
  posto(s, lungo) { const p = s.punto || { x: s.x + Math.sin(s.yaw) * 8, y: s.y, z: s.z + Math.cos(s.yaw) * 8 }, dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, lungo / d), x = s.x + dx * k, z = s.z + dz * k; return { x, y: this.O.suolo(x, z, (k < 1 ? s.y : p.y) + .8), z }; },

  // ---------- la mossa parte, la mossa arriva ----------
  // chi colpisce da vicino accorcia da solo l'ultimo mezzo metro verso chi ha davanti
  accosta(s, m) { let b = null; for (const u of this.vivi) { if (u.morto) continue; const d = Math.hypot(u.x - s.x, u.z - s.z), a = Math.abs(angDiff(s.yaw, Math.atan2(u.x - s.x, u.z - s.z))); if (a < .6 && d < (m.r || 2) + 2.2 && Math.abs(u.y - s.y) < 1.6 && (!b || d + a < b.q)) b = { u, d, q: d + a }; } if (!b) return; const manca = b.d - b.u.r - Math.max(.9, (m.r || 2) * .62); if (manca > .1) { const v = Math.min(16, manca * 13), a = Math.atan2(b.u.x - s.x, b.u.z - s.z); s.vx += Math.sin(a) * v; s.vz += Math.cos(a) * v; } },
  inizia(s, m) { if (m.arco && !m.tiro && !m.vola && !m.dash && m.arco < 6 && !m.vampa) this.accosta(s, m); if (m.dietro) { const u = this.mirato(s, m.salto, .5); if (u) this.balza(s, m, u); } this.scartano(s, m); this.ev.push({ k: 'parte', s, m }); },
  esegui(s, m, i = 1) {
    const V = this.bersagli();
    if (m.cura) { const v = this.cura(s, s.vitaMax * m.cura); this.ev.push({ k: 'curato', s, v }); }
    if (m.scudo) { s.scudo = { v: s.vitaMax * m.scudo[0], t: m.scudo[1], T: m.scudo[1], m: m.rompe ? m : null }; this.ev.push({ k: 'scudo', s, m }); }
    if (m.furia) { s.furie = (s.furie || []).filter(f => f.id !== m.id); s.furie.push({ id: m.id, ...m.furia, T: m.furia.t }); this.ev.push({ k: 'furia', s, m }); }
    if (m.velo) { s.velo = m.velo; s.agguato = 1; for (const u of this.vivi) if (u.chi === s && !u.D.capo) { u.stato = 'torna'; u.chi = null; u.m = null; } this.ev.push({ k: 'velo', s, m }); }
    if (m.para) { if (s.parati > 0) { this.onda(s, m, 5, s.el || 'fis'); for (const u of V) if (hyp(u.x, u.z, s.x, s.z) < 5 + u.r) this.colpisce(s, { ...m, forte: 1, spinge: 4 }, u); } return; }
    if (m.zona) this.zona(s, m);
    if (m.salto && !m.dietro) this.balza(s, m);
    if (m.torretta) { const p = { x: s.x + Math.sin(s.yaw) * 1.1, y: s.y, z: s.z + Math.cos(s.yaw) * 1.1 }; this.torrette.push({ id: this.id++, ...p, s, m, t: m.torretta.t, a: .3 }); this.ev.push({ k: 'torretta', p, s, m }); }
    if (m.tiro) this.tira(s, m);
    if (m.raggio) this.raggio(s, m);
    if (m.lampo) this.lampo(s, m);
    if (m.arco) { const L = colpiti(s, m, V).filter(u => m.r < 4 || hyp(u.x, u.z, s.x, s.z) < 3 || this.vedeDa(s, u)); if (m.onda) this.onda(s, m, m.r, m.onda === '*' ? elemento(s, m) : m.onda); else this.ev.push({ k: 'fendente', s, m, n: L.length, i }); for (const u of L) this.colpisce(s, m, u); return L.length; }
    return 0;
  },
  onda(s, m, r, el) { this.ev.push({ k: 'onda', s, m, x: s.x, y: s.y, z: s.z, r, el }); },
  // ripete una mossa senza chi la fa: serve agli incanti che raddoppiano
  eco(s, m, molt = .6) { this.poi(.32, () => { if (!s.morto) this.esegui(s, { ...m, danno: m.danno * molt, salto: 0, scudo: null, cura: 0, velo: 0, furia: null, para: 0, torretta: null, colpi: null, eco: 1 }); }); },
  poi(t, f) { this.dopo.push({ t, f }); },

  // ---------- spostamenti in un istante ----------
  balza(s, m, u) {
    const da = { x: s.x, y: s.y, z: s.z }; let yaw = s.yaw;
    if (u) { const a = Math.atan2(u.x - s.x, u.z - s.z); for (const [q, g] of [[a, 1], [a + 1.2, 1], [a - 1.2, 1], [a + Math.PI, 1]]) { const x = u.x + Math.sin(q) * (u.r + 1.05), z = u.z + Math.cos(q) * (u.r + 1.05); if (g && this.campo && !this.campo.libero(x, z)) continue; s.x = x; s.z = z; s.y = this.O.suolo(x, z, u.y + .6); this.O.spingi(s, .34, s.y, 1.8); break; } yaw = Math.atan2(u.x - s.x, u.z - s.z); }
    else { const a = s.punto ? Math.atan2(s.punto.x - s.x, s.punto.z - s.z) : s.yaw, n = Math.ceil(m.salto / .22), v = m.salto / n; for (let i = 0; i < n; i++) { const x = s.x, z = s.z; s.x += Math.sin(a) * v; s.z += Math.cos(a) * v; this.O.spingi(s, .34, s.y, 1.8); if (hyp(s.x, s.z, x, z) < v * .3) break; s.y = this.O.suolo(s.x, s.z, s.y + .3); } }
    s.yaw = yaw; s.vx = s.vz = 0; s.evita = Math.max(s.evita || 0, .3); this.ev.push({ k: 'balzo', s, m, da, yaw, u });
  },

  // ---------- tiri ----------
  tira(s, m, da = null, chi = null) {
    const q = m.tiro, n = q.n || 1, el = elemento(s, m), ox = da ? da.x : s.x + Math.sin(s.yaw) * .55 - Math.cos(s.yaw) * .18, oz = da ? da.z : s.z + Math.cos(s.yaw) * .55 + Math.sin(s.yaw) * .18, oy = da ? da.y : s.y + (q.terra ? .1 : ALTO), u = chi || (q.segue ? this.mirato(s, q.portata, .22) : s.preso);
    let p = s.punto || { x: s.x + Math.sin(s.yaw) * 20, y: s.y + 1.1, z: s.z + Math.cos(s.yaw) * 20 }; if (u && !q.g) p = { x: u.x + u.vx * .5 * hyp(u.x, u.z, s.x, s.z) / q.v, y: cuore(u), z: u.z + u.vz * .5 * hyp(u.x, u.z, s.x, s.z) / q.v };
    let dx = p.x - ox, dy = q.terra ? 0 : p.y - oy, dz = p.z - oz, l = Math.hypot(dx, dy, dz) || 1; if (q.g) { const T = Math.hypot(dx, dz) / q.v; dy += q.g * T * T / 2; l = Math.hypot(dx, dy, dz) || 1; } dx /= l; dy /= l; dz /= l;
    if (hyp(p.x, p.z, ox, oz) < .5) { dx = Math.sin(s.yaw); dz = Math.cos(s.yaw); dy = 0; }
    for (let i = 0; i < n; i++) { const a = (n > 1 ? (i / (n - 1) - .5) * q.apre : 0) + (q.sparsi ? (this.r() - .5) * 2 * q.sparsi : 0), c = Math.cos(a), z = Math.sin(a), vx = dx * c + dz * z, vz = dz * c - dx * z, vy = dy + (q.sparsi ? (this.r() - .5) * q.sparsi : 0); this.tiri.push({ id: this.id++, k: q.k === '*' ? el === 'fis' ? 'luc' : el : q.k, el, s, m, x: ox, y: oy, z: oz, vx: vx * q.v, vy: vy * q.v, vz: vz * q.v, v: q.v, r: q.r, g: q.g || 0, fora: q.fora || 0, segue: q.segue || 0, u: q.segue ? u : null, via: 0, gia: new Set(), strada: 0, t: 0 }); }
    this.ev.push({ k: 'scocca', s, m, x: ox, y: oy, z: oz, el, kt: q.k });
  },
  volanoTiri(dt) {
    const V = this.bersagli();
    for (const p of this.tiri) {
      const q = p.m.tiro; p.t += dt; if (p.segue && p.t > .06) { if (!p.u || p.u.morto) { let b = null, bd = 11; for (const u of V) { const d = hyp(u.x, u.z, p.x, p.z); if (d < bd && !p.gia.has(u)) { b = u; bd = d; } } p.u = b; } if (p.u) { const l = Math.hypot(p.vx, p.vy, p.vz) || 1, tx = p.u.x - p.x, ty = cuore(p.u) - p.y, tz = p.u.z - p.z, tl = Math.hypot(tx, ty, tz) || 1, k = clamp(p.segue * dt * 1.6), x = p.vx / l * (1 - k) + tx / tl * k, y = p.vy / l * (1 - k) + ty / tl * k, z = p.vz / l * (1 - k) + tz / tl * k, n = Math.hypot(x, y, z) || 1; p.vx = x / n * p.v; p.vy = y / n * p.v; p.vz = z / n * p.v; } }
      if (p.ritorno) { const s = p.s, tx = s.x - p.x, ty = s.y + 1.1 - p.y, tz = s.z - p.z, l = Math.hypot(tx, ty, tz) || 1; if (l < 1.1) { p.via = 3; this.ev.push({ k: 'ripreso', p }); continue; } p.vx = tx / l * p.v * 1.15; p.vy = ty / l * p.v * 1.15; p.vz = tz / l * p.v * 1.15; }
      p.vy -= p.g * dt; const L = Math.hypot(p.vx, p.vy, p.vz) * dt, n = Math.max(1, Math.ceil(L / .4)); if (q.ogni) { p.acc = (p.acc || 0) - dt; if (p.acc <= 0) { p.acc = q.ogni; p.gia.clear(); } }
      for (let i = 0; i < n && !p.via; i++) {
        p.x += p.vx * dt / n; p.y += p.vy * dt / n; p.z += p.vz * dt / n; p.strada += L / n; if (q.terra) p.y = this.O.suolo(p.x, p.z, p.y + .6) + .1;
        for (const u of V) { if (p.gia.has(u) || u.morto) continue; if (hyp(p.x, p.z, u.x, u.z) > p.r + u.r || p.y < u.y - .3 - p.r || p.y > u.y + u.h + p.r * .6) continue; p.gia.add(u); if (q.raggio) { p.via = 1; break; } this.colpisce(p.s, p.m, u, 1, p); if (q.ogni) continue; if (--p.fora < 0) { p.via = 1; break; } }
        if (!p.via && !p.ritorno && (this.O.pieno(p.x, p.y, p.z, .04) || this.O.cielo && this.O.cielo(p.x, p.z) < p.y)) { if (q.torna) p.ritorno = 1; else p.via = 2; if (q.torna) p.gia.clear(); break; }
      }
      if (!p.via && p.strada > q.portata) { if (q.torna && !p.ritorno) { p.ritorno = 1; p.gia.clear(); } else if (!q.torna) p.via = 2; } if (p.ritorno && p.t > 6) p.via = 3;
      if (p.via && p.via < 3) { if (q.raggio) this.scoppio(p.s, p.m, p.x, p.y, p.z, q.raggio, p.el, p.k); this.ev.push({ k: 'tiroFine', p }); if (p.m.scia) this.ardi(p.s, p.m, p); }
    }
    this.tiri = this.tiri.filter(p => !p.via);
  },
  scoppio(s, m, x, y, z, r, el, k) { this.ev.push({ k: 'deflagra', s, m, x, y, z, r, el, q: k }); for (const u of this.bersagli()) if (hyp(u.x, u.z, x, z) < r + u.r * .7 && Math.abs(u.y - y) < 3) this.colpisce(s, m, u, 1, { x, z }); },

  // ---------- aree ----------
  zona(s, m) { const q = m.zona, p = q.qui ? { x: s.x, y: s.y, z: s.z } : this.posto(s, q.lungo), z = { id: this.id++, ...p, s, m, k: q.k, el: elemento(s, m), r: q.r, attesa: q.t || 0, T: q.t || 0, dura: q.dura || 0, D: q.dura || 0, a: 0, segue: q.segue }; this.zone.push(z); this.ev.push({ k: 'zona', z }); },
  // un poco di terreno che brucia, gela o avvelena: lo lasciano gli incanti
  ardi(s, m, p) { this.zona({ ...s, x: p.x, y: this.O.suolo(p.x, p.z, p.y + .5), z: p.z, el: s.el }, { danno: .22, el: elemento(s, m), chi: s, zona: { k: elemento(s, m) === 'fis' ? 'fuo' : elemento(s, m), r: 2.6, qui: 1, t: 0, dura: 4, ogni: .5 } }); this.zone[this.zone.length - 1].s = s; },
  accese(dt) {
    for (const z of this.zone) { const q = z.m.zona; if (z.segue) { z.x = z.s.x; z.y = z.s.y; z.z = z.s.z; } if (z.attesa > 0) { if ((z.attesa -= dt) > 0) continue; this.ev.push({ k: 'zonaApre', z }); }
      if (!q.dura) { this.toccaZona(z, z.x, z.z, z.r); z.via = 1; continue; } z.dura -= dt; if ((z.a -= dt) <= 0) { z.a = q.ogni; if (q.sparsi) { const V = this.bersagli().filter(u => hyp(u.x, u.z, z.x, z.z) < z.r + u.r), b = V.length && this.r() < .6 ? this.r.pick(V) : null, a = this.r() * 6.28, d = z.r * Math.sqrt(this.r()), x = b ? b.x : z.x + Math.sin(a) * d, y = b ? b.z : z.z + Math.cos(a) * d; this.ev.push({ k: 'zonaBatte', z, x, y: this.O.suolo(x, y, z.y + .6), z2: y, r: q.sparsi }); this.toccaZona(z, x, y, q.sparsi); } else { this.ev.push({ k: 'zonaBatte', z, x: z.x, y: z.y, z2: z.z, r: z.r }); this.toccaZona(z, z.x, z.z, z.r); } }
      if (z.dura <= 0 || z.s.morto) z.via = 1; }
    this.zone = this.zone.filter(z => !z.via);
  },
  toccaZona(z, x, y, r) { const q = z.m.zona; if (q.cura) for (const s of this.gio) if (!s.morto && s === z.s && hyp(s.x, s.z, x, y) < r) this.cura(s, s.vitaMax * q.cura); if (!z.m.danno) return; for (const u of this.bersagli()) { if (hyp(u.x, u.z, x, y) > r + u.r * .6 || Math.abs(u.y - z.y) > 3) continue; if (q.attira && !u.D.capo && !u.D.fantoccio) { const dx = x - u.x, dz = y - u.z, l = Math.hypot(dx, dz) || 1, v = Math.min(l, q.attira); u.spinta = { x: dx / l * v * 2.6, z: dz / l * v * 2.6, t: .22 }; } this.colpisce(z.s, z.m, u, 1, { x, z: y, zona: 1 }); } },

  // ---------- lampi, fili, lumi ----------
  raggio(s, m) {
    const q = m.raggio, el = elemento(s, m), ox = s.x + Math.sin(s.yaw) * .4, oy = s.y + ALTO, oz = s.z + Math.cos(s.yaw) * .4, u0 = this.mirato(s, q.l, .16), p = u0 ? { x: u0.x, y: cuore(u0), z: u0.z } : s.punto || { x: ox + Math.sin(s.yaw) * 9, y: oy, z: oz + Math.cos(s.yaw) * 9 }; let dx = p.x - ox, dy = p.y - oy, dz = p.z - oz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; let L = this.O.raggio(ox, oy, oz, dx, dy, dz, q.l); const P = [];
    for (const u of this.bersagli()) { const t = (u.x - ox) * dx + (cuore(u) - oy) * dy + (u.z - oz) * dz; if (t < 0 || t > L + u.r) continue; const x = ox + dx * t - u.x, y = oy + dy * t - cuore(u), z = oz + dz * t - u.z; if (Math.hypot(x, z) < q.w + u.r && Math.abs(y) < u.h * .7 + q.w) P.push([t, u]); } P.sort((a, b) => a[0] - b[0]); if (q.uno) { P.length = Math.min(1, P.length); if (P[0]) L = P[0][0]; }
    this.ev.push({ k: 'raggio', s, m, el, a: [ox, oy, oz], b: [ox + dx * L, oy + dy * L, oz + dz * L], uno: q.uno }); for (const [, u] of P) this.colpisce(s, m, u);
  },
  lampo(s, m, u0 = null, da = null) {
    const q = m.lampo, u = u0 || this.mirato(s, q.l, .3), P = [da || [s.x + Math.sin(s.yaw) * .6, s.y + ALTO, s.z + Math.cos(s.yaw) * .6]]; if (!u) { const p = this.posto(s, q.l); P.push([p.x, p.y + .8, p.z]); this.ev.push({ k: 'lampo', s, m, el: elemento(s, m), P }); return; }
    const gia = new Set(); let c = u, d = 1; for (let i = 0; i <= q.salti && c; i++) { gia.add(c); P.push([c.x, cuore(c), c.z]); this.colpisce(s, m, c, d); d *= q.cala; let b = null, bd = 8.5; for (const v of this.bersagli()) { const e = hyp(v.x, v.z, c.x, c.z); if (!gia.has(v) && e < bd) { b = v; bd = e; } } c = b; } this.ev.push({ k: 'lampo', s, m, el: elemento(s, m), P });
  },
  vegliano(dt) { for (const t of this.torrette) { t.t -= dt; if ((t.a -= dt) <= 0) { t.a = t.m.torretta.ogni; let b = null, bd = t.m.torretta.lungo; for (const u of this.bersagli()) { const d = hyp(u.x, u.z, t.x, t.z); if (d < bd && (u.stato === 'caccia' || u.D.fantoccio || d < 9) && this.vedeDa(t, u)) { b = u; bd = d; } } if (b) this.tira(t.s, { ...t.m, torretta: null, tiro: { k: '*', v: t.m.torretta.v, r: .22, segue: 3, portata: 24 } }, { x: t.x, y: t.y + 1.75, z: t.z }, b); } } this.torrette = this.torrette.filter(t => t.t > 0); },

  // ---------- ferire un nemico ----------
  // molt: moltiplica il danno; da: da dove arriva il colpo, se non da chi gioca
  colpisce(s, m, u, molt = 1, da = null) {
    if (u.morto || u.vita <= 0) return; const el = elemento(s, m), D = u.D, sotto = u.vita / u.max, a = Math.atan2(u.x - (da?.x ?? s.x), u.z - (da?.z ?? s.z)), zona = da?.zona, A = s.arti || NIENTE;
    // chi porta uno scudo ferma ciò che arriva da davanti: lo si aggira, lo si spezza, o si aspetta che colpisca
    if (D.scudo && !zona && !u.m && !(u.stordito > 0) && Math.abs(angDiff(u.yaw, a + Math.PI)) < 1.15) { this.desta(u, s, 0); if (!u.chi) u.chi = s; this.ev.push({ k: 'scudato', u, s, a, m, el }); this.incrina(s, m, u, a, 1.5); if (!(u.rotto > 0)) return; }
    let q = m.danno * molt * (s.fz || 1) * (1 + (s.di?.[el] || 0)); const K = m.el || zona ? [el] : [el, s.urto], peso = K.some(k => D.deb?.includes(k)) ? 1.3 : K.some(k => D.res?.includes(k)) ? .72 : 1, dietro = !zona && !da?.arte && Math.abs(angDiff(u.yaw, a)) < 1.2; q *= peso;
    if (m.finisce && sotto < .34) q *= m.finisce; if (s.agguato) { q *= 2; s.agguato = 0; if (s.velo > 0) { s.velo = 0; this.ev.push({ k: 'svelato', s }); } } if (dietro) q *= (s.schiena > 1 && !da ? s.schiena : 1.15) * (A.includes('lupo') ? 1.35 : 1); const L = u.stati; if (L.marchio) q *= 1 + L.marchio.q; if (s.sfida && D.capo) q *= 1 + s.sfida;
    if (u.rotto > 0) q *= 1.35; if (u.cantato > 0) q *= .7; if (A.length) { if (A.includes('orlo') && s.vita < s.vitaMax / 3) q *= 1.45; if (A.includes('vetro')) q *= 1.3; if (A.includes('patto') && m.costo) q *= 1.25; }
    let crit = this.r() < (s.critico ?? .1); if (s.sicuro > 0 && !zona) { crit = true; s.sicuro = 0; } const d = Math.max(1, Math.round(s.forza * q * this.r.r(.93, 1.07) * (crit ? s.ferocia ?? 1.6 : 1))); u.vita -= d; if (!D.fantoccio) { this.desta(u, s, 0); if (!u.chi) u.chi = s; } s.guardia = Math.max(s.guardia, 4);
    if (s.magico && m.gesto && !m.id && !(s.resoT > this.t)) { s.resoT = this.t + .15; s.mana = Math.min(s.manaMax, s.mana + RISERVE.mano); } // un colpo di base con un'arma magica rende un poco di mana
    this.ev.push({ k: 'colpito', u, d, crit, s, a, m, el, zona, peso, dietro }); { const v = (m.vampiro || 0) + (s.vampiro || 0) + (el === 'omb' ? .03 : 0); if (v > 0) this.cura(s, Math.min(d, u.max * .5) * v, 1); }
    if (u.D.fantoccio) { u.vita = u.max; this.segna(s, m, u, d, el); return; }
    if (s.arti?.length) this.arte(s, m, u, d, crit, el, da); if (u.vita <= 0) return this.muore(u, a, m, s); this.segna(s, m, u, d, el); if (u.sal != null) this.incrina(s, m, u, a, zona ? .35 : 1); this.scuote(s, m, u, a, da);
  },
  // saldezza: chi è grosso non si stordisce, non si congela e non scappa finché non la si spezza. La consumano i colpi pesanti e tutto ciò che fermerebbe un altro
  incrina(s, m, u, a = 0, k = 1) {
    if (u.sal == null || u.rotto > 0 || u.vita <= 0) return; const v = scossa(m) * k * (s.spezza || 1) * (s.urto === 'botta' && !m.el ? 1.25 : 1); u.salT = 4; if ((u.sal -= v) <= 0) this.spezza(u, s, a);
  },
  spezza(u, s, a = 0) { u.sal = 0; u.rotto = u.stordito = u.D.capo ? 4.2 : 3; u.m = null; this.ev.push({ k: 'spezzato', u, s }); if (s.arti?.includes('breccia')) this.poi(.05, () => this.scoppio(s, { danno: 1.6, el: 'fis', forte: 1, stordisce: 1 }, u.x - Math.sin(a) * .01, u.y, u.z - Math.cos(a) * .01, 4.4, 'fis', 'fis')); },
  // un guardiano cambia passo due volte: sotto i tre quinti e sotto i tre decimi della vita
  muta(u) { const k = u.vita / u.max, f = k < .3 ? 2 : k < .6 ? 1 : 0; if (!(f > (u.fase || 0))) return; u.fase = f; if (!(u.rotto > 0)) { u.m = null; u.sal = u.salMax; } u.att = 1.3; this.ev.push({ k: 'rabbia', u }); },
  // gli stati che restano addosso
  segna(s, m, u, d, el) {
    const L = u.stati, forte = m.zona ? .5 : 1, dot = (k, tot, t, somma) => { const v = tot / t, o = L[k]; L[k] = { t, v: o ? somma ? Math.min(o.v + v, s.forza * 1.2) : Math.max(o.v, v) : v, s }; };
    if (el === 'fuo' || m.brucia) dot('brucia', d * ((el === 'fuo' ? .28 : 0) + (m.brucia || 0)) * forte, 3); if (el === 'nat' || m.veleno) dot('veleno', d * ((el === 'nat' ? .36 : 0) + (m.veleno || 0)) * forte, m.veleno ? 8 : 6, 1); if (m.sanguina) dot('sangue', d * m.sanguina, 5, 1);
    if (el === 'omb') L.debole = { t: 4 }; if (el === 'luc' || m.marchia) L.marchio = { t: m.marchia || 4, q: Math.max(m.marchia ? .25 : .12, L.marchio?.q || 0) };
    if (m.rallenta || el === 'gel') { L.gelo = { t: Math.max(L.gelo?.t || 0, m.rallenta || 2.2) }; if (el === 'gel' && !m.gela && !m.zona && !u.D.capo && !u.D.fantoccio) { u.freddo = (u.freddo || 0) + 1; if (u.freddo > 3) { u.freddo = 0; this.blocca(u, 1.4, 'gelato'); } } }
    if (el === 'spi' && !m.lampo && !m.scossa && this.r() < .25 * forte) { let b = null, bd = 7; for (const v of this.bersagli()) { const e = hyp(v.x, v.z, u.x, u.z); if (v !== u && e < bd) { b = v; bd = e; } } if (b) { this.ev.push({ k: 'lampo', s, m, el, P: [[u.x, cuore(u), u.z], [b.x, cuore(b), b.z]], piccolo: 1 }); this.colpisce(s, { danno: m.danno * .4, el, scossa: 1 }, b, 1, u); } }
  },
  blocca(u, t, k) { if (u.sal != null || u.D.fantoccio) return; u.stordito = Math.max(u.stordito, t); u.m = null; if (k) u.gelato = t; this.ev.push({ k: k || 'stordito', u, t }); },
  scuote(s, m, u, a, da) {
    if (u.D.capo) return this.muta(u);
    const peso = u.D.sodo ? .35 : 1, z = da?.zona; if (m.attira && !m.zona) { const dx = s.x - u.x, dz = s.z - u.z, l = Math.hypot(dx, dz) || 1, v = Math.max(0, Math.min(l - 1.4, m.attira)); u.spinta = { x: dx / l * v * 5 * peso, z: dz / l * v * 5 * peso, t: .28 }; } else if (!z || m.spinge) { const v = m.spinge ? m.spinge * 2.1 : m.forte ? 6 : m.tiro || m.raggio || m.lampo ? 1.6 : 2.6; if (!u.spinta || m.spinge) u.spinta = { x: Math.sin(a) * v * peso, z: Math.cos(a) * v * peso, t: m.spinge ? .3 : .2 }; }
    if (m.gela) this.blocca(u, m.gela, 'gelato'); else if (m.stordisce) this.blocca(u, m.stordisce); if (m.paura && u.sal == null) { u.paura = m.paura; u.m = null; this.ev.push({ k: 'pauroso', u }); }
    else if (!z && (m.forte || this.r() < (m.tiro ? .16 : .32)) && u.sal == null && !(u.m && u.t / u.m.t > .4) && !(u.saldo > 0)) { u.m = null; u.att = Math.max(u.att, .45); u.saldo = 1.1; this.ev.push({ k: 'scosso', u }); }
  },
  // stati che consumano: ogni mezzo secondo
  stati(u, dt) {
    const L = u.stati; for (const k in L) if ((L[k].t -= dt) <= 0) delete L[k]; if (u.gelato > 0) u.gelato -= dt; if (u.saldo > 0) u.saldo -= dt; if (u.cantato > 0) u.cantato -= dt;
    if (u.sal != null) { if (u.rotto > 0) { if ((u.rotto -= dt) <= 0) { if (u.D.capo) u.salMax *= 1.15; u.sal = u.salMax; this.ev.push({ k: 'saldo', u }); } } else if (u.salT > 0) u.salT -= dt; else if (u.sal < u.salMax) u.sal = Math.min(u.salMax, u.sal + u.salMax * .1 * dt); } if ((u.tk = (u.tk || 0) - dt) > 0) return; u.tk = .5;
    for (const k of ['brucia', 'veleno', 'sangue']) { const o = L[k]; if (!o || u.morto) continue; const d = Math.max(1, Math.round(o.v * .5)); if (!u.D.fantoccio) u.vita -= d; this.ev.push({ k: 'consuma', u, d, q: k, s: o.s }); if (u.vita <= 0) { if (k === 'brucia' && o.s.arti?.includes('brace')) this.scoppio(o.s, { danno: 1.2, el: 'fuo', forte: 1 }, u.x, u.y, u.z, 3.4, 'fuo', 'fuo'); return this.muore(u, 0, {}, o.s); } }
    if (u.D.capo && u.stato === 'caccia') this.muta(u);
  },

  // ---------- opere uniche: ciò che sanno fare solo gli oggetti leggendari ----------
  arte(s, m, u, d, crit, el, da) {
    const A = s.arti, h = k => A.includes(k); if (da?.arte) return;
    if (crit && h('tuono') && !((s.tuonoT || 0) > this.t)) { s.tuonoT = this.t + .5; this.ev.push({ k: 'zonaBatte', z: { k: 'spi', el: 'spi', y: u.y }, x: u.x, y: u.y, z2: u.z, r: 2.4 }); for (const v of this.bersagli()) if (hyp(v.x, v.z, u.x, u.z) < 2.4 + v.r) this.colpisce(s, { danno: .7, el: 'spi', scossa: 1 }, v, 1, { x: u.x, z: u.z - .01, arte: 1 }); }
    if (h('corvo') && !m.corvo && (s.conta = (s.conta || 0) + 1) % 5 === 0) this.tira(s, { danno: .8, el: 'omb', corvo: 1, tiro: { k: 'omb', v: 16, r: .3, segue: 5, portata: 26 } }, { x: s.x, y: s.y + 2.1, z: s.z }, u);
    if (u.vita <= 0) { if (h('sete')) this.cura(s, s.vitaMax * .05); if (h('furiosa')) { const f = (s.furie ||= []).find(q => q.id === 'furiosa'); if (f) { f.n = Math.min(5, f.n + 1); f.forza = 1 + .06 * f.n; f.t = f.T = 10; } else s.furie.push({ id: 'furiosa', n: 1, t: 10, T: 10, forza: 1.06 }); } if (h('azzera') && m.id && m.rec) this.ev.push({ k: 'azzera', s, m }); }
  },

  // ---------- chi gioca, passo per passo ----------
  corpi(dt) {
    for (const f of this.dopo) f.t -= dt; { const F = this.dopo.filter(f => f.t <= 0); this.dopo = this.dopo.filter(f => f.t > 0); for (const f of F) f.f(); }
    for (const s of this.gio) {
      if (s.morto) continue; if (s.scudo && (s.scudo.t -= dt) <= 0) { const m = s.scudo.m; s.scudo = null; if (m) this.rompe(s, m); } if (s.velo > 0 && (s.velo -= dt) <= 0) { s.agguato = 0; this.ev.push({ k: 'svelato', s }); }
      s.fz = 1; s.svelto = 1; if (s.furie?.length) { s.furie = s.furie.filter(f => (f.t -= dt) > 0); for (const f of s.furie) { s.fz *= f.forza || 1; s.svelto *= f.passo || 1; } }
      if (s.sorsoM) { const q = Math.min(dt, s.sorsoM.t); s.mana = Math.min(s.manaMax, s.mana + s.sorsoM.v * q); if ((s.sorsoM.t -= dt) <= 0) s.sorsoM = null; } if (s.sicuro > 0) s.sicuro -= dt; if (s.para > 0) s.paraT = (s.paraT || 0) + dt; else s.paraT = s.preciso = 0;
      if (s.sorso) { const q = Math.min(dt, s.sorso.t); this.cura(s, s.sorso.v * q, 1); if ((s.sorso.t -= dt) <= 0) s.sorso = null; }
      s.pace = s.guardia > 0 ? 0 : (s.pace || 0) + dt; if (s.pace > 5) this.cura(s, s.vitaMax * .012 * dt, 1);
    }
  },
  rompe(s, m) { this.onda(s, m, 5, elemento(s, m)); for (const u of this.bersagli()) if (hyp(u.x, u.z, s.x, s.z) < 5 + u.r) this.colpisce(s, { ...m, scudo: null, danno: m.rompe }, u, 1, { x: s.x, z: s.z }); },
  // niente: cura senza mostrare il numero
  cura(s, q, zitto) { q *= s.guarigione || 1; if (zitto) { s.goccia = (s.goccia || 0) + q; q = Math.floor(s.goccia); s.goccia -= q; if (!q) return 0; } const v = Math.max(0, Math.min(s.vitaMax - s.vita, Math.round(q))); s.vita += v; return v; },
};
