// REGOLE. Chi abita il dungeon: come vede, si muove, colpisce e muore. Solo numeri ed eventi: chi disegna legge M.ev, chi gioca in rete li riceverà dal server.
import { rng, clamp, damp, angDiff, hyp } from './util.js';
import { salvo } from './moto.js';
import { Tx } from './lingua.js';
import { POTERI } from './poteri.js';
import { lascito, forziere, esperienza, ferma } from './oggetti.js';

// v: passo; r: raggio; vista: metri; pausa: fra un attacco e l'altro. Le mosse: g gesto, t durata, colpo quando arriva, r portata, d danno, da/a distanza a cui si usa, p quanto è frequente
export const TIPI = {
  scheletro: { n: Tx('Scheletro'), vita: 290, v: 3.7, r: .36, vista: 15, pausa: [.5, 1.4], voce: 'ossa', mosse: [{ g: 'slash', t: 1.15, colpo: .52, arco: 1.9, r: 2.5, d: 72, p: 3 }, { g: 'chop', t: 1.5, colpo: .56, arco: 1.1, r: 2.7, d: 120, p: 1, forte: 1 }] },
  arciere: { n: Tx('Arciere d’ossa'), vita: 210, v: 3.4, r: .36, vista: 22, pausa: [.9, 1.8], lontano: 11, voce: 'ossa', mosse: [{ g: 'shoot', t: 1.55, colpo: .58, d: 78, da: 0, a: 20, p: 1, dardo: { v: 21, r: .22, k: 'freccia' } }] },
  corazzato: { n: Tx('Guardia della cripta'), vita: 775, v: 2.7, r: .5, vista: 16, pausa: [.6, 1.3], voce: 'ossa', sodo: 1, mosse: [{ g: 'sweep', t: 1.5, colpo: .55, arco: 2.6, r: 3, d: 130, p: 2, forte: 1 }, { g: 'chop', t: 1.9, colpo: .6, arco: 1.1, r: 3.1, d: 210, p: 1, forte: 2, spinta: 5 }] },
  ghoul: { n: Tx('Senza pace'), vita: 475, v: 3, r: .4, vista: 13, pausa: [.4, 1.1], voce: 'morto', mosse: [{ g: 'offhand', t: 1, colpo: .5, arco: 1.8, r: 2.2, d: 80, p: 3 }, { g: 'leap', t: 1.3, colpo: .62, arco: 1.6, r: 2.4, d: 125, da: 3.4, a: 7, p: 4, balzo: 7.5, forte: 1 }] },
  ratto: { n: Tx('Ratto di fossa'), vita: 95, v: 5.2, r: .24, vista: 14, pausa: [.5, 1.5], voce: 'bestia', mosse: [{ g: 'morso', t: .75, colpo: .5, arco: 1.6, r: 1.7, d: 34, p: 1 }] },
  segugio: { n: Tx('Segugio cieco'), vita: 325, v: 6.4, r: .42, vista: 20, pausa: [.7, 1.6], voce: 'bestia', mosse: [{ g: 'morso', t: .85, colpo: .5, arco: 1.6, r: 2, d: 82, p: 2 }, { g: 'carica', t: 1.15, colpo: .66, arco: 1.6, r: 2.2, d: 120, da: 4, a: 9, p: 4, balzo: 10, forte: 1 }] },
  ragno: { n: Tx('Tessitrice'), vita: 375, v: 4.2, r: .6, vista: 15, pausa: [.6, 1.4], voce: 'ragno', mosse: [{ g: 'slash', t: 1, colpo: .5, arco: 1.8, r: 2.4, d: 88, p: 2 }, { g: 'cast', t: 1.3, colpo: .55, d: 70, da: 4, a: 13, p: 1, dardo: { v: 14, r: .35, k: 'veleno' } }] },
  adepto: { n: Tx('Adepto di sotto'), vita: 325, v: 3.2, r: .36, vista: 21, pausa: [.9, 1.7], lontano: 10, voce: 'voce', mosse: [{ g: 'fuoco', t: 1.4, colpo: .6, d: 95, da: 0, a: 19, p: 3, dardo: { v: 11, r: .4, k: 'ombra', segue: 1.1 } }, { g: 'evoca', t: 1.7, colpo: .55, d: 150, da: 0, a: 17, p: 2, area: { r: 2.9, t: 1.25, su: 1 } }] },
};
// ---------- guardiani: un corpo, un nome, quattro mosse pescate da un mazzo ----------
const FORME = [
  { k: 'ossa', n: Tx('il Ricomposto|la Conta delle Ossa|il Priore Spolpato'), r: .85, h: 3.2, v: 3.4, voce: 'ossa', g: ['sweep', 'chop'] }, { k: 'remorto', n: Tx('il Mai Sepolto|il Re Senza Nome|l’Ultimo Alfiere'), r: .8, h: 3, v: 3.5, voce: 'morto', g: ['slash2', 'chop'] },
  { k: 'golem', n: Tx('la Pietra Tombale|il Muro che Cammina|il Coperchio'), r: 1.1, h: 3.6, v: 2.7, voce: 'pietra', g: ['sweep', 'slam'] }, { k: 'troll', n: Tx('lo Scavatore|il Mangiaterra|il Becchino Grande'), r: 1.05, h: 3.6, v: 3.3, voce: 'bestia', g: ['sweep', 'slam'] },
  { k: 'ragno', n: Tx('la Madre dei Fili|Otto Dita|la Paziente'), r: 1.5, h: 2.6, v: 4, voce: 'ragno', g: ['slash', 'slash'] }, { k: 'segugio', n: Tx('la Fame|il Guinzaglio Rotto|il Naso Nero'), r: 1.05, h: 2.6, v: 5, voce: 'bestia', g: ['morso', 'zampata'] },
  { k: 'sacerdote', n: Tx('la Voce Bassa|il Confessore|Cera Nera'), r: .7, h: 2.9, v: 3, voce: 'voce', g: ['fuoco', 'scoppio'] },
];
const MAZZO = {
  schianto: { g: 'slam', t: 1.7, colpo: .62, d: 200, da: 0, a: 6, p: 2, area: { r: 6.2, qui: 1 }, forte: 2, spinta: 7 }, carica: { g: 'carica', t: 1.9, colpo: .5, d: 170, da: 6, a: 22, p: 4, linea: { l: 17, w: 1.7, v: 21 }, forte: 2, spinta: 8 },
  pioggia: { g: 'evoca', t: 1.7, colpo: .4, d: 135, da: 0, a: 30, p: 2, area: { r: 2.7, t: 1.35, su: 1, n: 5 } }, anello: { g: 'grido', t: 1.6, colpo: .55, d: 125, da: 0, a: 16, p: 2, anello: { v: 9, R: 17, w: 1.3 }, forte: 1 },
  raffica: { g: 'fuoco', t: 1.5, colpo: .5, d: 85, da: 4, a: 28, p: 2, dardo: { v: 13, r: .42, k: 'ombra', n: 7, apre: 1.3 } }, richiamo: { g: 'cheer', t: 1.8, colpo: .5, d: 0, da: 0, a: 30, p: 1.4, evoca: 3, max: 6 }, giro: { g: 'whirl', t: 1.6, colpi: [.45, .72], arco: 7, r: 4.4, d: 110, da: 0, a: 5, p: 2, forte: 1, spinta: 4 },
};
const SIL = [['Vor', 'Mal', 'Ghe', 'Ur', 'Saz', 'Dro', 'Oth', 'Bar', 'Ish', 'Tem', 'Gol', 'Ere', 'Cad', 'Mor'], ['gath', 'dun', 'rok', 'mas', 'vek', 'thar', 'zon', 'lith', 'bur', 'gon', 'nis', 'ker', 'vash', 'drel']];
export function guardiano(seme, piano) {
  const r = rng(seme), F = r.pick(FORME), nomi = F.n.split('|'), carte = Object.keys(MAZZO).filter(k => !(F.k === 'sacerdote' && (k === 'giro' || k === 'carica')) && !((F.k === 'ragno' || F.k === 'segugio') && k === 'giro')), mie = []; if (F.k === 'segugio') mie.push('carica'); if (F.k === 'sacerdote') mie.push('raffica', 'pioggia'); while (mie.length < 3) { const c = r.pick(carte); if (!mie.includes(c)) mie.push(c); } let rabbia = r.pick(carte.filter(c => !mie.includes(c)));
  const base = F.k === 'sacerdote' ? [{ g: 'fuoco', t: 1.3, colpo: .55, d: 95, da: 0, a: 26, p: 3, dardo: { v: 14, r: .45, k: 'ombra', segue: 1.2 } }] : [{ g: F.g[0], t: 1.35, colpo: .54, arco: 2.6, r: F.r + 3.1, d: 115, p: 4, forte: 1, spinta: 3 }, { g: F.g[1], t: 1.75, colpo: .58, arco: 1.2, r: F.r + 3.6, d: 180, p: 2, forte: 2, spinta: 6 }];
  return { n: r.pick(SIL[0]) + r.pick(SIL[1]) + ' ' + r.pick(nomi), capo: 1, forma: F.k, tinta: r(), foggia: r.i(0, 3), vita: 7600, v: F.v, r: F.r, h: F.h, vista: 24, pausa: [.9, 1.9], voce: F.voce, sodo: 2, lontano: F.k === 'sacerdote' ? 12 : 0, mosse: [...base, ...mie.map(k => ({ k, ...MAZZO[k] }))], rabbia: { k: rabbia, ...MAZZO[rabbia] } };
}
// ---------- campioni: uno di loro, più grosso e con un vizio ----------
export const VIZI = { rapido: { n: Tx('lo Svelto|la Furia'), v: 1.35 }, gelido: { n: Tx('il Gelido|la Gelida') }, ardente: { n: Tx('l’Ardente|l’Ardente') }, vorace: { n: Tx('il Vorace|la Vorace') }, corazza: { n: Tx('il Duro|la Dura') } };
const FEMMINE = { ragno: 1, corazzato: 1 };
export const campione = (k, vizio) => { const D = TIPI[k], z = VIZI[vizio]; return { ...D, n: `${D.n}, ${z.n.split('|')[FEMMINE[k] || 0]}`, campione: vizio, vita: D.vita * (vizio === 'corazza' ? 5 : 3.6), v: D.v * (z.v || 1), r: D.r * 1.2, h: 2.2, sodo: 1, mosse: D.mosse.map(m => ({ ...m, d: m.d * 1.35, r: m.r && m.r + .35 })) }; };
export const vigoria = p => 1 + .15 * (p - 1), furia = p => 1 + .1 * (p - 1);

// ---------- campo: da ogni punto vicino a chi gioca, da che parte si arriva a lui ----------
const RC = 44, LC = RC * 2 + 1;
export class Campo {
  constructor(L, O) { const n = this.n = L.n * L.t, B = this.B = new Uint8Array(n * n), h = this.h = n / 2; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) B[j * n + i] = L.muro(i + .5 - h, j + .5 - h) ? 0 : 1; for (const o of O.L) { if (o.muro || o.grata || o.y1 - L.quota(o.x, o.z) < .55) continue; const R = (o.t === 1 ? o.r : Math.hypot(o.hx, o.hz)) + 1; for (let j = Math.floor(o.z - R + h); j <= o.z + R + h; j++) for (let i = Math.floor(o.x - R + h); i <= o.x + R + h; i++) { const x = i + .5 - h - o.x, z = j + .5 - h - o.z; if (o.t === 1 ? Math.hypot(x, z) < o.r + .42 : Math.abs(x * o.c - z * o.s) < o.hx + .42 && Math.abs(x * o.s + z * o.c) < o.hz + .42) B[j * n + i] = 0; } } }
  libero(x, z) { const i = Math.floor(x + this.h), j = Math.floor(z + this.h); return i >= 0 && j >= 0 && i < this.n && j < this.n && this.B[j * this.n + i] === 1; }
  // allaga dal bersaglio: distanza in passi per ogni casella entro 44 metri
  allaga(x, z) { const { n, B, h } = this, D = this.D ||= new Uint16Array(LC * LC), Q = this.Q ||= new Int32Array(LC * LC); D.fill(65535); const ci = this.ci = Math.floor(x + h), cj = this.cj = Math.floor(z + h); let a = 0, b = 0; D[RC * LC + RC] = 0; Q[b++] = RC * LC + RC; while (a < b) { const q = Q[a++], u = q % LC, v = (q / LC) | 0, d = D[q] + 1; for (const [p, s] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const U = u + p, V = v + s; if (U < 0 || V < 0 || U >= LC || V >= LC) continue; const k = V * LC + U; if (D[k] !== 65535) continue; const i = ci + U - RC, j = cj + V - RC; if (i < 0 || j < 0 || i >= n || j >= n || !B[j * n + i]) continue; D[k] = d; Q[b++] = k; } } this.pronto = true; }
  passi(x, z) { const u = Math.floor(x + this.h) - this.ci + RC, v = Math.floor(z + this.h) - this.cj + RC; return u < 0 || v < 0 || u >= LC || v >= LC ? 65535 : this.D[v * LC + u]; }
  dir(x, z, out) { let bi = -1, b = 65535, u = Math.floor(x + this.h) - this.ci + RC, v = Math.floor(z + this.h) - this.cj + RC; if (u < 1 || v < 1 || u >= LC - 1 || v >= LC - 1) return false; let U = u, V = v; for (let s = 0; s < 3; s++) { b = this.D[V * LC + U]; bi = -1; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { if (!p && !q) continue; const k = (V + q) * LC + U + p; if (V + q < 0 || V + q >= LC || U + p < 0 || U + p >= LC) continue; if (p && q && (this.D[V * LC + U + p] === 65535 || this.D[(V + q) * LC + U] === 65535)) continue; if (this.D[k] < b) { b = this.D[k]; bi = k; } } if (bi < 0) break; U = bi % LC; V = (bi / LC) | 0; } if (U === u && V === v) return false; const dx = U + this.ci - RC + .5 - this.h - x, dz = V + this.cj - RC + .5 - this.h - z, l = Math.hypot(dx, dz) || 1; out.x = dx / l; out.z = dz / l; return true; }
}

// ---------- la mischia: tutto ciò che si muove in un livello ----------
export class Mischia {
  constructor(L, O, piano, o = {}) {
    this.L = L; this.O = O; this.piano = piano; this.r = rng((L.seme ^ 0x5bd1e995) >>> 0); this.campo = L.stanze ? new Campo(L, O) : null; this.gio = []; this.nem = []; this.dardi = []; this.aree = []; this.anelli = []; this.globi = []; this.tiri = []; this.zone = []; this.torrette = []; this.dopo = []; this.bottino = []; this.vivi = []; this.ev = []; this.t = 0; this.id = 1; const morti = new Set(o.morti || []);
    if (!this.campo) return; // in paese ci sono solo i fantocci
    L.gruppi.forEach((g, i) => { const u = this.nuovo(g.tipo, g.vizio ? campione(g.tipo, g.vizio) : TIPI[g.tipo], g.x, g.z, g.yaw, g.st, 'g' + i); if (morti.has(u.nome)) this.nem.pop(); }); this.forzieri = (L.forzieri || []).map((f, i) => ({ ...f, i, aperto: morti.has('f' + i) }));
    const B = L.guardiano, d = guardiano(B.seme, piano); this.capo = morti.has('capo') ? null : this.nuovo('capo', d, B.x, B.z, B.yaw, 1, 'capo'); this.cadutoCapo = !this.capo;
  }
  nuovo(tipo, d, x, z, yaw, st, nome) { const f = vigoria(this.piano) * (d.capo ? 1 + .03 * (this.piano - 1) : 1), v = Math.round(d.vita * f * (d.capo ? 1 : this.r.r(.9, 1.1))), u = { id: this.id++, nome, tipo, D: d, x, z, y: this.L.quota(x, z), vx: 0, vz: 0, yaw, r: d.r, h: d.h || 1.8, vita: v, max: v, stato: 'fermo', casa: [x, z], st, m: null, t: 0, fatti: 0, att: this.r.r(.2, 1.2), stordito: 0, chi: null, stati: {}, occhi: this.r(), lato: this.r() < .5 ? -1 : 1, morto: 0 }; this.nem.push(u); return u; }
  entra(s) { s.vitaMax ??= 1000; s.vita ??= s.vitaMax; s.forza ??= 100; this.gio.push(s); return s; }

  passo(dt) {
    this.t += dt; const P = this.gio.filter(s => !s.morto); if (this.campo && (this.tc = (this.tc || 0) - dt) <= 0 && P[0]) { this.tc = .3; this.campo.allaga(P[0].x, P[0].z); } this.corpi(dt);
    this.vivi = this.nem.filter(u => !u.morto && P.some(s => Math.abs(s.x - u.x) < 56 && Math.abs(s.z - u.z) < 56)); for (const u of this.vivi) { this.stati(u, dt); if (!u.morto && !u.D.fantoccio) this.pensa(u, P, dt); } for (const u of this.nem) if (u.morto) u.morto += dt; for (const b of this.bottino) b.t += dt;
    this.nem = this.nem.filter(u => u.morto < 14); this.volano(P, dt); this.cadono(P, dt); this.raccolti(P, dt); this.volanoTiri(dt); this.accese(dt); this.vegliano(dt);
  }
  // ---------- un abitante ----------
  vede(u, s) { return this.O.raggio(u.x, u.y + 1.2, u.z, ...((d, l) => [d[0] / l, d[1] / l, d[2] / l, l])([s.x - u.x, s.y - u.y, s.z - u.z], Math.hypot(s.x - u.x, s.y - u.y, s.z - u.z) || 1)) > hyp(u.x, u.z, s.x, s.z) - .3; }
  desta(u, s, voce = 1) { if (u.stato !== 'fermo' && u.stato !== 'torna') return; u.stato = 'caccia'; u.chi = s; u.perso = 0; u.att = Math.max(u.att, .3 + this.r() * .5); if (voce) this.ev.push({ k: 'desto', u }); for (const v of this.vivi) if (v !== u && v.stato === 'fermo' && !v.D.capo && !u.D.capo && hyp(v.x, v.z, u.x, u.z) < 7) { v.stato = 'caccia'; v.chi = s; v.perso = 0; v.att = this.r.r(.3, 1.4); } }
  pensa(u, P, dt) {
    const D = u.D; let vx = 0, vz = 0, verso = null; u.att -= dt; u.occhi -= dt; if (u.stordito > 0) { u.stordito -= dt; u.m = null; return this.muovi(u, 0, 0, null, dt); }
    if (u.paura > 0 && u.chi) { u.paura -= dt; const a = Math.atan2(u.x - u.chi.x, u.z - u.chi.z) + Math.sin(this.t * 3 + u.id) * .5; return this.muovi(u, Math.sin(a) * D.v * 1.1, Math.cos(a) * D.v * 1.1, a, dt); }
    P = P.filter(p => !(p.velo > 0));
    let s = u.chi && !u.chi.morto && !(u.chi.velo > 0) ? u.chi : null, d = s ? hyp(u.x, u.z, s.x, s.z) : 1e9;
    if (u.occhi <= 0) { u.occhi = .25 + this.r() * .15; for (const p of P) { const e = hyp(u.x, u.z, p.x, p.z); if (e < d - 2 && e < (u.stato === 'fermo' ? D.vista * (Math.abs(angDiff(u.yaw, Math.atan2(p.x - u.x, p.z - u.z))) < 1.5 ? 1 : .55) * (p.piano ? .6 : 1) : D.vista) && this.vede(u, p)) { s = p; d = e; if (u.stato === 'fermo' || u.stato === 'torna') this.desta(u, p); u.chi = p; } } u.vista = s ? d < 26 && this.vede(u, s) : false; }
    if (u.stato === 'fermo') { if (!D.capo && u.att < 0) { u.att = 2 + this.r() * 7; u.gira = u.yaw + this.r.r(-1.2, 1.2); if (this.r() < .4) { const a = this.r() * 6.28, q = 1 + this.r() * 3; u.meta = [u.casa[0] + Math.sin(a) * q, u.casa[1] + Math.cos(a) * q]; } } if (u.meta) { const a = u.meta[0] - u.x, b = u.meta[1] - u.z, l = Math.hypot(a, b); if (l < .3 || u.att < .4) u.meta = null; else { vx = a / l * 1.1; vz = b / l * 1.1; verso = Math.atan2(a, b); } } else if (u.gira != null) verso = u.gira; return this.muovi(u, vx, vz, verso, dt); }
    if (u.stato === 'torna' || !s) { const a = u.casa[0] - u.x, b = u.casa[1] - u.z, l = Math.hypot(a, b); if (!s && u.stato !== 'torna') { u.stato = 'torna'; u.m = null; } if (l < 1.2) { u.stato = 'fermo'; u.vita = Math.max(u.vita, u.max * (D.capo ? 1 : .6)); u.fase = 0; } else { vx = a / l * D.v * .8; vz = b / l * D.v * .8; verso = Math.atan2(a, b); } return this.muovi(u, vx, vz, verso, dt); }
    if (u.m) return this.colpo(u, s, d, P, dt);
    // caccia
    u.perso = u.vista ? 0 : (u.perso || 0) + dt; if (u.perso > 9 || hyp(u.x, u.z, ...u.casa) > (D.capo ? 40 : 60)) { u.stato = 'torna'; u.chi = null; return; }
    const m = u.att <= 0 && u.vista ? this.sceglie(u, d, s) : null; if (m) { u.m = m; u.t = 0; u.fatti = 0; u.mira = Math.atan2(s.x - u.x, s.z - u.z); this.ev.push({ k: 'mossa', u, m }); if (m.linea) this.aree.push(u.seg = { forma: 'linea', x: u.x, y: u.y, z: u.z, a: u.mira, l: m.linea.l, w: m.linea.w, t: m.t * m.colpo, T: m.t * m.colpo, d: 0, da: u, muta: 1 }); if (m.area?.qui) this.aree.push(u.seg = { forma: 'cerchio', x: u.x, y: u.y, z: u.z, r: m.area.r, t: m.t * m.colpo, T: m.t * m.colpo, d: 0, da: u, muta: 1 }); return this.muovi(u, 0, 0, u.mira, dt); }
    const tiro = D.lontano || 0, vicino = tiro || (D.mosse[0].r || 2) + s_r - .7, ang = Math.atan2(s.x - u.x, s.z - u.z); let v = D.v * (u.fase ? 1.2 : 1) * (u.stati.gelo ? D.capo ? .8 : .55 : 1);
    if (d > vicino || !u.vista) { const o = _d; if (u.vista && d < 12 || !this.campo.dir(u.x, u.z, o)) { o.x = Math.sin(ang); o.z = Math.cos(ang); } vx = o.x * v; vz = o.z * v; verso = u.vista && d < 6 ? ang : Math.atan2(vx, vz); }
    else { verso = ang; if (tiro && d < tiro * .55) { vx = -Math.sin(ang) * v * .7; vz = -Math.cos(ang) * v * .7; } else if (!D.capo || u.att > .3) { const q = tiro ? .45 : .3; vx = Math.cos(ang) * u.lato * v * q; vz = -Math.sin(ang) * u.lato * v * q; if (this.r() < dt * .3) u.lato *= -1; } }
    this.muovi(u, vx, vz, verso, dt);
  }
  sceglie(u, d, s) { const D = u.D; if (!D.capo) { let n = 0; for (const v of this.vivi) if (v !== u && v.m && v.chi === s) n++; if (n >= 4) { u.att = .2; return null; } } let L = D.mosse; if (u.fase) L = [...L, D.rabbia]; let tot = 0; const ok = L.filter(m => { const a = m.a ?? m.r + s_r - .15, da = m.da ?? 0; if (d < da || d > a) return false; if (m.evoca && this.nem.filter(v => v.servo && !v.morto).length >= m.max) return false; if (D.capo && m.k && m.k === u.ultima) return false; tot += m.p; return true; }); if (!ok.length) return null; let v = this.r() * tot; for (const m of ok) if ((v -= m.p) <= 0) { u.ultima = m.k; return m; } return ok[0]; }
  colpo(u, s, d, P, dt) {
    const m = u.m, L = m.colpi || [m.colpo], ritmo = (u.fase ? 1.18 : 1) * (u.stati.gelo ? .8 : 1), F = furia(this.piano) * (u.D.capo ? 1 + .02 * (this.piano - 1) : 1) * (u.stati.debole ? .82 : 1); u.t += dt * ritmo; const k = u.t / m.t; let vx = 0, vz = 0;
    if (k < L[0] * .72 && !m.linea) u.mira = u.mira + clamp(angDiff(u.mira, Math.atan2(s.x - u.x, s.z - u.z)), -3.2 * dt, 3.2 * dt);
    if (m.balzo && k > L[0] - .26 && k < L[0]) { const v = Math.min(m.balzo, Math.max(0, d - 1.2) * 6); vx = Math.sin(u.mira) * v; vz = Math.cos(u.mira) * v; }
    if (m.linea && k > L[0] && k < .95) { const v = m.linea.v; vx = Math.sin(u.mira) * v; vz = Math.cos(u.mira) * v; u.presi ||= new Set(); for (const p of P) if (!u.presi.has(p) && hyp(u.x, u.z, p.x, p.z) < u.r + m.linea.w * .5 + s_r) { u.presi.add(p); this.ferito(p, m.d * F, u, m); } }
    if (u.fatti < L.length && k >= L[u.fatti]) {
      u.fatti++; this.ev.push({ k: 'impatto', u, m }); const D = m.d * F * this.r.r(.92, 1.08);
      if (m.dardo) { const q = m.dardo, n = q.n || 1, ox = u.x + Math.sin(u.mira) * (u.r + .5), oz = u.z + Math.cos(u.mira) * (u.r + .5), oy = u.y + Math.min(1.45, u.h * .7), dy = (s.y + 1.05 - oy) / Math.max(2, d) * q.v; for (let i = 0; i < n; i++) { const a = u.mira + (n > 1 ? (i / (n - 1) - .5) * q.apre : this.r.r(-.03, .03)); this.dardi.push({ x: ox, y: oy, z: oz, vx: Math.sin(a) * q.v, vy: dy, vz: Math.cos(a) * q.v, r: q.r, k: q.k, d: D, da: u, chi: s, segue: q.segue || 0, t: 3.2, id: this.id++ }); this.ev.push({ k: 'dardo', p: this.dardi[this.dardi.length - 1], u }); } }
      else if (m.evoca) { for (let i = 0; i < m.evoca; i++) { const a = this.r() * 6.28, q = u.r + 2.5 + this.r() * 2.5, x = u.x + Math.sin(a) * q, z = u.z + Math.cos(a) * q; if (!this.campo.libero(x, z)) continue; const v = this.nuovo(this.r() < .7 ? 'scheletro' : 'ratto', null || TIPI[this.r() < .75 ? 'scheletro' : 'arciere'], x, z, u.mira, u.st, 'servo'); v.tipo = Object.keys(TIPI).find(k => TIPI[k] === v.D); v.servo = 1; v.vita = v.max = Math.round(v.max * .6); v.stato = 'caccia'; v.chi = s; v.att = 1.6; v.nasce = 1; this.ev.push({ k: 'evoca', u: v }); } }
      else if (m.anello) this.anelli.push({ x: u.x, y: u.y, z: u.z, r: u.r, ...m.anello, d: D, da: u, presi: new Set(), m });
      else if (m.area) { const q = m.area; if (q.qui) this.scoppia({ forma: 'cerchio', x: u.x, y: u.y, z: u.z, r: q.r, d: D, da: u, m }, P); else for (let i = 0; i < (q.n || 1); i++) for (const p of q.n ? P.filter(p => hyp(p.x, p.z, u.x, u.z) < 34) : [s]) { const a = this.r() * 6.28, e = i ? 2 + this.r() * 5.5 : 0, x = p.x + p.vx * .25 + Math.sin(a) * e, z = p.z + p.vz * .25 + Math.cos(a) * e; this.aree.push({ forma: 'cerchio', x, y: this.O.suolo(x, z, p.y + .6), z, r: q.r, t: q.t + i * .14, T: q.t + i * .14, d: D, da: u, m }); } }
      else if (!m.linea) for (const p of P) { const a = Math.atan2(p.x - u.x, p.z - u.z), e = hyp(p.x, p.z, u.x, u.z) - s_r; if (Math.abs(p.y - u.y) < 2.2 && (e < u.r + .25 || e < m.r) && (m.arco > 6.2 || Math.abs(angDiff(u.mira, a)) < m.arco / 2)) this.ferito(p, D, u, m); }
    }
    this.muovi(u, vx, vz, u.mira, dt, vx || vz ? 1 : 0); if (k >= 1) { u.m = null; u.presi = null; const [a, b] = u.D.pausa; u.att = this.r.r(a, b) * (u.fase ? .6 : 1); }
  }
  muovi(u, vx, vz, verso, dt, secco = 0) {
    // si tengono a distanza fra loro
    for (const v of this.vivi) { if (v === u) continue; const dx = u.x - v.x, dz = u.z - v.z, m = u.r + v.r + .25, d2 = dx * dx + dz * dz; if (d2 < m * m && d2 > 1e-6) { const d = Math.sqrt(d2), k = (m - d) / m * 4.5 * (v.r / (u.r + v.r)) * 2; vx += dx / d * k; vz += dz / d * k; } }
    if (u.spinta) { vx = u.spinta.x * u.spinta.t * 5; vz = u.spinta.z * u.spinta.t * 5; secco = 1; if ((u.spinta.t -= dt) <= 0) u.spinta = null; }
    u.vx = secco ? vx : damp(u.vx, vx, 9, dt); u.vz = secco ? vz : damp(u.vz, vz, 9, dt); const n = Math.max(1, Math.ceil(Math.hypot(u.vx, u.vz) * dt / .3)); for (let i = 0; i < n; i++) { u.x += u.vx * dt / n; u.z += u.vz * dt / n; this.O.spingi(u, Math.min(u.r, 1.2), u.y, u.h); }
    if (verso != null) u.yaw += clamp(angDiff(u.yaw, verso), -7 * dt, 7 * dt); u.y = damp(u.y, this.O.suolo(u.x, u.z, u.y + .3), 16, dt);
  }
  // ---------- ciò che vola, ciò che cade ----------
  volano(P, dt) {
    for (const p of this.dardi) { p.t -= dt; if (p.segue && !p.chi.morto && !salvo(p.chi)) { const v = Math.hypot(p.vx, p.vz), a = Math.atan2(p.vx, p.vz), b = a + clamp(angDiff(a, Math.atan2(p.chi.x - p.x, p.chi.z - p.z)), -p.segue * dt, p.segue * dt); p.vx = Math.sin(b) * v; p.vz = Math.cos(b) * v; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      for (const s of P) if (!p.via && hyp(p.x, p.z, s.x, s.z) < p.r + s_r && p.y > s.y - .1 && p.y < s.y + 1.95) { if (salvo(s)) { if (p.sch !== s) { p.sch = s; this.ev.push({ k: 'schivato', s }); } continue; } this.ferito(s, p.d, p.da, { dardo: 1, k: p.k }); p.via = 1; }
      if (!p.via && (p.t <= 0 || this.O.pieno(p.x, p.y, p.z, .05))) p.via = 2; if (p.via) this.ev.push({ k: 'dardoFine', p }); }
    this.dardi = this.dardi.filter(p => !p.via);
  }
  cadono(P, dt) {
    for (const a of this.aree) { a.t -= dt; if (!a.nota) { a.nota = 1; this.ev.push({ k: 'area', a }); } if (a.muta && (a.da.morto || a.da.stordito > 0 || !a.da.m)) { a.t = -1; a.persa = 1; } if (a.t <= 0 && !a.muta) this.scoppia(a, P); } this.aree = this.aree.filter(a => a.t > 0);
    for (const a of this.anelli) { if (!a.nota) { a.nota = 1; this.ev.push({ k: 'anello', a }); } a.r += a.v * dt; for (const s of P) { const d = hyp(s.x, s.z, a.x, a.z); if (!a.presi.has(s) && Math.abs(d - a.r) < a.w / 2 + .2) { a.presi.add(s); if (s.terra || s.y < a.y + .35) this.ferito(s, a.d, a.da, a.m); else this.ev.push({ k: 'schivato', s }); } } } this.anelli = this.anelli.filter(a => a.r < a.R);
  }
  scoppia(a, P) { this.ev.push({ k: 'scoppio', a }); for (const s of P) if (hyp(s.x, s.z, a.x, a.z) < a.r + s_r * .5 && Math.abs(s.y - a.y) < 2.6) this.ferito(s, a.d, a.da, a.m || {}); }
  raccolti(P, dt) { for (const g of this.globi) { g.t -= dt; for (const s of P) if (!g.via && hyp(g.x, g.z, s.x, s.z) < 1.5 && Math.abs(g.y - s.y) < 2 && s.vita < s.vitaMax) { g.via = 1; this.cura(s, s.vitaMax * g.q); this.ev.push({ k: 'globo', g, s }); } } this.globi = this.globi.filter(g => !g.via && g.t > 0); }

  // ---------- bottino ----------
  // ciò che cade si sparge attorno: { id, x, y, z, og, oro }
  posa(u, { oro, L }) { const n = L.length + (oro ? 1 : 0); let i = 0; const g = o => { const a = this.r() * 6.28 + i / n * 6.28, d = n > 1 ? .7 + (i % 3) * .45 : .3; let x = u.x + Math.sin(a) * d, z = u.z + Math.cos(a) * d; if (this.campo && !this.campo.libero(x, z)) { x = u.x; z = u.z; } i++; const b = { id: this.id++, x, y: this.O.suolo(x, z, u.y + .8), z, da: [u.x, u.y + 1, u.z], t: 0, ...o }; this.bottino.push(b); this.ev.push({ k: 'cade', b }); }; if (oro) g({ oro }); for (const og of L) g({ og }); }
  // chi: riceve ciò che è a terra entro r metri. prende(b) dice se c'era posto
  raccoglie(s, r, prende, solo) { const B = this.bottino.filter(b => b.t > .35 && (!solo || solo(b)) && hyp(b.x, b.z, s.x, s.z) < r && Math.abs(b.y - s.y) < 2.4); for (const b of B) if (prende(b)) { b.via = 1; this.ev.push({ k: 'preso', b, s }); } this.bottino = this.bottino.filter(b => !b.via); return B.length; }
  apreForziere(f, s) { if (f.aperto) return; f.aperto = 1; this.ev.push({ k: 'forziere', f, s }); this.posa({ x: f.x + Math.sin(f.a) * 1.1, y: f.y, z: f.z + Math.cos(f.a) * 1.1 }, forziere(this.r, this.piano, s.fortuna, f.ricco)); }

  // ---------- ferite ----------
  ferito(s, d, da, m = {}) {
    if (s.morto) return; if (salvo(s)) { this.ev.push({ k: 'schivato', s }); return; } if (s.para > 0) { s.parati = (s.parati || 0) + 1; this.ev.push({ k: 'parato', s, da }); return; }
    const A = s.arti || [], z = da?.D?.campione; if (z === 'ardente' || z === 'gelido') { if (z === 'gelido') { s.furie = (s.furie || []).filter(f => f.id !== 'gelo'); s.furie.push({ id: 'gelo', t: 2.2, T: 2.2, passo: .62, male: 1 }); } else d *= 1.2; } if (z === 'vorace' && da.vita > 0) da.vita = Math.min(da.max, da.vita + da.max * .05);
    d = Math.max(1, Math.round(d * (1 - ferma(s.difesa || 0, this.piano)))); if (da && !m.dardo && A.includes('spine') && !da.morto) { da.vita -= Math.round(d * .5); this.ev.push({ k: 'consuma', u: da, d: Math.round(d * .5), q: 'spine', s }); if (da.vita <= 0) this.muore(da, 0, {}, s); }
    if (s.scudo) { const q = Math.min(d, s.scudo.v); s.scudo.v -= q; d -= q; if (s.scudo.v <= 0) { const k = s.scudo.m; s.scudo = null; this.ev.push({ k: 'scudoRotto', s }); if (k) this.rompe(s, k); } if (d <= 0) { this.ev.push({ k: 'assorbito', s, da }); s.guardia = Math.max(s.guardia, 3); return; } }
    if (d >= s.vita && A.includes('seconda') && !(s.secondaT > this.t)) { s.secondaT = this.t + 120; d = 0; s.vita = Math.round(s.vitaMax / 3); s.evita = 1.2; this.ev.push({ k: 'seconda', s }); } s.vita = Math.max(0, s.vita - d); s.guardia = Math.max(s.guardia, 3); const a = da ? Math.atan2(s.x - da.x, s.z - da.z) : 0; if (m.spinta && !s.cap) s.spinta = { x: Math.sin(a) * m.spinta * .55, z: Math.cos(a) * m.spinta * .55, t: .32 };
    this.ev.push({ k: 'ferito', s, d, da, m, a }); if (s.vita <= 0) { s.morto = 1; s.uccisore = da?.D?.n || ''; this.ev.push({ k: 'caduto', s, da }); }
  }
  muore(u, a = 0, m = {}, s = null) { if (u.morto) return; u.vita = 0; u.morto = .001; u.m = null; u.stati = {}; this.ev.push({ k: 'morto', u, a, m, s });
    if (s ||= this.gio[0]) { this.ev.push({ k: 'esperienza', s, v: esperienza(u, this.piano) }); const b = lascito(this.r, u, this.piano, s.fortuna); this.posa(u, b); }
    if (u.servo ? this.r() < .1 : u.D.capo || this.r() < .2) for (let i = 0; i < (u.D.capo ? 4 : 1); i++) this.globi.push({ x: u.x + (u.D.capo ? Math.sin(i * 1.57) * 2 : 0), y: u.y, z: u.z + (u.D.capo ? Math.cos(i * 1.57) * 2 : 0), t: 40, q: u.D.capo ? .25 : .14, id: this.id++ }); if (u.D.capo) { this.cadutoCapo = true; this.ev.push({ k: 'capoCaduto', u }); for (const v of this.nem) if (v.servo && !v.morto) this.muore(v, 0); } }
}
const _d = { x: 0, z: 0 }, s_r = .34;
Object.assign(Mischia.prototype, POTERI);
