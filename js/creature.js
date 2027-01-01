// Chi abita il dungeon, come si vede e si sente. Le regole stanno in nemici.js: qui ogni evento diventa un gesto, un suono, una scheggia.
import { Actor, preload } from './models.js';
import { hitAt, CLIPS } from './rig.js';
import { rng, hyp, lerp, angDiff, clamp } from './util.js';
const p = (L, i) => L[i % L.length];
// aspetto di un abitante: pochi modelli diversi per tipo, così si scolpiscono una volta sola
export function aspetto(u) {
  if (u.D.campione) { const b = aspetto({ id: u.id, tipo: u.tipo, D: {} }); return { ...b, sc: (b.sc || 1) * 1.24 }; }
  const v = u.id % 3, D = u.D; if (!D.capo) switch (u.tipo) {
    case 'scheletro': return { race: 'umano', corpo: 'ossa', wp: p(['spada.0', 'ascia.0', 'mazza.0'], v), tint: p([0x3a2e2a, 0x2c3430, 0x44342a], v), ...(v === 1 ? { arm: 1 } : 0) };
    case 'arciere': return { race: 'umano', corpo: 'ossa', wp: 'arcol.0', st: 'bow', tint: 0x2e3228, col: 0xa89c7c };
    case 'corazzato': return { race: 'umano', corpo: 'ossa', arm: 2, wp: 'spadone.1', st: 'two', sc: 1.24, tint: 0x3a2028, lun: 1 };
    case 'ghoul': return { race: 'umano', sex: v % 2, cls: 'morto', wp: ',', seed: 3 + v, hel: 'none', sc: 1.02 };
    case 'ratto': return { quad: 'rat', sc: .66 }; case 'segugio': return { quad: 'hound', col: 0x2c2624, col2: 0x5a4a40, eye: 0xd8e060, sc: 1.08 };
    case 'ragno': return { spider: true, col: 0x26221f, col2: 0x5a3a2a, sc: 1.25 };
    case 'adepto': return { race: 'umano', cls: 'adepto', wp: 'verga.0.teschio', seed: 2 + v % 2, sex: 0 };
  }
  const r = rng(Math.floor(D.tinta * 1e6)), c = L => L[r.i(0, L.length - 1)], f = D.foggia, occhi = c([0xff5030, 0xd8e060, 0x70e0ff, 0xff9a30]);
  switch (D.forma) {
    case 'ossa': return { race: 'umano', corpo: 'ossa', arm: 2, lun: 1, wp: c(['bipenne.2', 'spadone.2', 'alabarda.2', 'maglio.1']), st: 'two', sc: 1.72, tint: c([0x5a1c20, 0x20303c, 0x3c3418]), col: c([0xb8ac8c, 0x8a8474, 0x6e6a60]), foggia: f, elmo: 1, corona: 1 };
    case 'remorto': return { race: 'robusto', cls: 'remorto', wp: c(['spadone.2', 'falce.2', 'bipenne.1']), st: 'two', sc: 1.6, seed: f + 1 };
    case 'golem': return { race: 'umano', corpo: 'golem', sc: 1.85, col: c([0x6a665e, 0x54585e, 0x5e5044]), eye: occhi, musco: r() < .5 ? 1 : 0, st: 'free' };
    case 'troll': return { race: 'troll', cls: 'capot', wp: c(['mazza.2', 'maglio.1', 'bipenne.1']), st: 'two', sc: 1.2, seed: 2 + f };
    case 'ragno': return { spider: true, sc: 2.6, col: c([0x201c22, 0x3a2620, 0x2a3026]), col2: c([0x7a2a20, 0x8a7a30, 0x4a3a6a]) };
    case 'segugio': return { quad: 'hound', sc: 2.05, col: c([0x1a1614, 0x3a2a24, 0x2a2e36]), col2: 0x6a5a4c, eye: occhi };
    default: return { race: 'snello', cls: 'adepto', wp: 'bordone.2', st: 'staff', sc: 1.5, seed: 4 + f, pal: [c([0x2a1c30, 0x1c2a2c, 0x30201a]), c([0x7a2a30, 0x8a8438, 0x4a5a8a]), 0x2a2024, 0x8a7a50, 0xa88a4a, occhi] };
  }
}
const chiave = d => JSON.stringify(d), OSSA = 0xb8ac8c;
export class Creature {
  constructor(G) { this.G = G; this.A = new Map(); }
  async prepara(M, avanza) { const V = new Map(); for (const u of M.nem) { const d = aspetto(u); V.set(chiave(d), d); } for (const t of ['scheletro', 'arciere', 'ratto']) for (let i = 0; i < 3; i++) { const d = aspetto({ id: i, tipo: t, D: {} }); V.set(chiave(d), d); } await preload([...V.values()], avanza); }
  svuota() { for (const [, a] of this.A) a.dispose(); this.A.clear(); }
  attore(u) { let a = this.A.get(u.id); if (!a) { const d = aspetto(u); a = new Actor(d, { seed: u.id % 17 + .3 }); a.rig.ruolo?.(u.tipo === 'adepto' ? 'caster' : 'melee'); a.u = u; this.G.scena.add(a.g); this.A.set(u.id, a); u.px = u.x; u.pz = u.z; u.py = u.y; u.pyaw = u.yaw; if (u.nasce) a.nasce = 1; if (u.D.campione) a.oste(u.D.campione); } return a; }
  // k: frazione fra due passi delle regole
  update(M, k, dt0, cam) {
    const G = this.G, f = G.io.pos; for (const u of M.nem) { let dt = dt0; if (u.D.fantoccio) continue; const d = hyp(u.x, u.z, f.x, f.z); if (d > 58) { const a = this.A.get(u.id); if (a) { a.dispose(); this.A.delete(u.id); } continue; }
      const a = this.attore(u), r = a.rig, x = lerp(u.px ?? u.x, u.x, k), z = lerp(u.pz ?? u.z, u.z, k), y = lerp(u.py ?? u.y, u.y, k), yaw = (u.pyaw ?? u.yaw) + angDiff(u.pyaw ?? u.yaw, u.yaw) * k; let giu = u.morto > 8 ? (u.morto - 8) * .35 : 0; if (a.nasce > 0) { giu = a.nasce * 1.7; a.nasce = Math.max(0, a.nasce - dt * 1.1); if (dt > 0 && Math.random() < .5) G.fx.p(x + (Math.random() - .5), y + .1, z + (Math.random() - .5), 0, .9, 0, 0x4a4036, .5, .6, 1); }
      if (a.gelo > 0 && (a.gelo -= dt) <= 0) a.oste(u.D.campione || ''); if (u.gelato > 0 && !u.morto) dt = 0;
      a.g.position.set(x, y - giu, z); a.g.rotation.y = yaw; r.war = !u.morto && u.stato === 'caccia' ? 1 : 0; const c = Math.cos(yaw), n = Math.sin(yaw), vx = u.morto || u.m ? 0 : u.vx, vz = u.morto || u.m ? 0 : u.vz; const cd = hyp(x, z, cam.x, cam.z); a.update(dt, vx * c - vz * n, vx * n + vz * c, cd / Math.max(1, a.sc * .8), true, 0);
      // ciò che vale per questo corpo solo: il lampo del colpo, il ghiaccio, e da morto la cenere che si stacca
      if (r.skel.stato) { a.lampo = Math.max(0, (a.lampo || 0) - dt0); a.gk = clamp((a.gk || 0) + (u.gelato > 0 ? dt0 * 7 : -dt0 * 3)); r.skel.stato(0, Math.min(1, a.lampo * 9)); r.skel.stato(2, a.gk); if (u.morto) { const t0 = u.D.capo ? 3.4 : 1.7, T = u.D.capo ? 3 : 1.5, q = clamp((u.morto - t0) / T); r.skel.stato(1, q * 1.02); r.skel.stato(3, u.D.voce === 'ossa' || u.D.voce === 'pietra' ? 0 : 1); if (a.mesh) { a.mesh.castShadow = q < .35; a.mesh.visible = q < 1; } if (q > 0 && q < 1 && dt0 > 0) for (let i = 0, m = u.D.capo ? 5 : 2; i < m; i++) if (Math.random() < .7) G.fx.p(x + (Math.random() - .5) * u.r * 3.2, y + .1 + Math.random() * .4 * (u.D.capo ? 2 : 1), z + (Math.random() - .5) * u.r * 3.2, (Math.random() - .5) * .5, .7 + Math.random() * 1.1, (Math.random() - .5) * .5, u.D.voce === 'ossa' || u.D.voce === 'pietra' ? 0xff8a30 : 0xc8e040, .05 + Math.random() * .07, 1 + Math.random() * .8, 0, .25, .5); giu = 0; } }
      if (!u.morto && Math.hypot(vx, vz) > .8 && dt > 0) { u.pa = (u.pa || 0) + Math.hypot(vx, vz) * dt; if (u.pa > (u.D.capo ? 1.9 : u.D.v > 5 ? 1.5 : 1.5)) { u.pa = 0; const V = u.D.voce, s = G.snd; if (u.D.capo) { s.suona('passone', { x, y, z, v: .7, rif: 9 }); if (cd < 9) G.tele.scossa = Math.max(G.tele.scossa, .16); } else if (d < 22) s.suona(V === 'ossa' ? 'ossa_p' : 'step_s', { x, y, z, v: V === 'ossa' ? .8 : .5, rif: 4, r: V === 'bestia' ? 1.4 : 1 }); } }
      if (!u.morto && u.stato === 'caccia' && !u.D.capo && dt > 0 && Math.random() < dt * .05) this.voce(u, 'attesa'); }
    for (const [id, a] of this.A) if (!M.nem.includes(a.u)) { a.dispose(); this.A.delete(id); }
  }
  gesto(u, m) { const a = this.A.get(u.id); if (!a) return; const n = CLIPS[m.g + '!'] ? m.g + '!' : m.g, r = a.rig, ritmo = u.fase ? 1.18 : 1, q = (m.colpi?.[0] ?? m.colpo) * m.t / ritmo; if (r.J) r.play(n, Math.min(q / hitAt(n), m.t * 1.5)); else r.play(n, m.t * .8 / ritmo); }
  voce(u, k) { const V = u.D.voce, s = this.G.snd, o = { x: u.x, y: u.y + 1.4, z: u.z, rif: u.D.capo ? 16 : 7, eco: 1.6 }, g = u.D.capo ? .72 : 1; if (u.D.capo && (k === 'desto' || k === 'rabbia')) return s.suona('ruggito', { ...o, v: 1.1, r: .85 + u.D.tinta * .35 }); if (k === 'morto') { if (V === 'ossa' || V === 'pietra') s.suona('ossa_m', { ...o, v: 1, r: g }); else if (V === 'morto') s.suona('trapassa', { ...o, v: 1, r: g }); else if (V === 'voce') s.suona('die', { ...o, v: .8, r: .8 * g }); else if (V === 'ragno') s.suona('hiss', { ...o, v: .8, r: .7 * g }); else s.suona('beastdie', { ...o, v: .8, r: (u.tipo === 'ratto' ? 1.7 : 1) * g }); return; }
    if (V === 'morto') s.suona(k === 'mossa' ? 'assale' : 'lamento', { ...o, v: .8, r: g }); else if (V === 'bestia') s.suona(k === 'mossa' || k === 'desto' ? 'growl' : 'growl', { ...o, v: u.tipo === 'ratto' ? .25 : .6, r: (u.tipo === 'ratto' ? 2.1 : 1.15) * g }); else if (V === 'ragno') s.suona('hiss', { ...o, v: .6, r: g }); else if (V === 'voce') s.suona(k === 'mossa' ? 'lancio_omb' : 'lamento', { ...o, v: .5, r: 1.15 * g }); else if (k === 'desto') s.suona('ossa_c', { ...o, v: .5 }); }
  evento(e) {
    const G = this.G, fx = G.fx, s = G.snd, u = e.u, a = u && this.A.get(u.id), at = u && { x: u.x, y: u.y + 1.1, z: u.z };
    switch (e.k) {
      case 'desto': this.voce(u, 'desto'); if (a?.rig.J && !u.D.capo) a.rig.play('point', .6); break;
      case 'mossa': this.gesto(u, e.m); if (u.D.capo || Math.random() < .35) this.voce(u, 'mossa'); if (e.m.area?.qui || e.m.linea || e.m.anello) s.suona('monito', { ...at, v: .8, rif: 14, r: .9 }); break;
      case 'impatto': { const m = e.m; if (!m.dardo && !m.area && !m.evoca && !m.anello) s.suona(m.forte ? 'fendente_p' : 'fendente', { ...at, v: .7, r: u.D.capo ? .75 : 1.05, rif: 7 }); if (m.dardo) s.suona(m.dardo.k === 'freccia' ? 'scocca' : 'lancio_omb', { ...at, v: .7, rif: 8 }); if (m.evoca) s.suona('urto_omb', { ...at, v: .7, rif: 12 }); if (u.D.capo && (m.forte > 1 || m.g === 'slam')) { G.tele.scossa = Math.max(G.tele.scossa, .5); for (let i = 0; i < 14; i++) { const q = Math.random() * 6.28, d = u.r + 1.6; fx.p(u.x + Math.sin(u.yaw) * d + Math.sin(q), u.y + .15, u.z + Math.cos(u.yaw) * d + Math.cos(q), Math.sin(q) * 2.4, 1.2 * Math.random(), Math.cos(q) * 2.4, 0x5a5248, .7, .7, 1, 0, 2); } } break; }
      case 'anello': fx.luci.onda({ x: u.x, y: u.y + .4, z: u.z }, 7, .022, .6); fx.luci.macchia(u, 3.4, 3, 0xffb040, 12); s.suona('schianto', { ...at, v: .8, rif: 14 }); G.tele.scossa = Math.max(G.tele.scossa, .45); break;
      case 'scoppio': { const q = e.a, z = q.r / 3; s.suona(q.m?.k === 'schianto' ? 'schianto' : 'urto_omb', { x: q.x, y: q.y, z: q.z, v: q.m?.k === 'schianto' ? 1 : .55, rif: 10 }); const omb = q.m?.k !== 'schianto'; fx.luci.macchia(q, q.r * 1.05, omb ? 4 : 3, omb ? 0x9040f0 : 0xffb050, omb ? 5 : 12); fx.luci.onda({ x: q.x, y: q.y + .4, z: q.z }, q.r * 2.2, omb ? .012 : .024, .5); for (let i = 0; i < 20 * z; i++) { const b = Math.random() * 6.28, d = q.r * Math.sqrt(Math.random()); fx.p(q.x + Math.sin(b) * d, q.y + .15, q.z + Math.cos(b) * d, Math.sin(b) * 1.4, omb ? 2 + Math.random() * 3 : 1 + Math.random() * 2, Math.cos(b) * 1.4, omb ? (i % 2 ? 0x9040f0 : 0x1a0c28) : (i % 2 ? 0x6a6054 : 0x3c362f), omb ? .5 : .6, .5 + Math.random() * .3, omb && i % 2 ? 5 : 1, omb ? 0 : -2, 1.5); } G.env.pulse({ x: q.x, y: q.y + 1, z: q.z }, omb ? 0x9a50ff : 0xffb070, 6, .35); if (hyp(q.x, q.z, G.io.pos.x, G.io.pos.z) < q.r + 7) G.tele.scossa = Math.max(G.tele.scossa, omb ? .3 : .6); break; }
      case 'dardoFine': { const q = e.p; if (q.k === 'freccia') { s.suona('ossa_c', { x: q.x, y: q.y, z: q.z, v: .25, r: 1.6 }); } else { fx.impatto(q, q.k === 'ombra' ? 'omb' : 'nat', q.vx, q.vz); s.suona('urto_omb', { x: q.x, y: q.y, z: q.z, v: .35, r: 1.4 }); } break; }
      case 'evoca': this.attore(u); fx.rise({ x: u.x, y: u.y, z: u.z }, 0xc8d060, 12, .7); break;
      case 'scosso': a?.rig.play('hit', .35); break; case 'stordito': a?.rig.play('stagger', .9); break;
      case 'rabbia': this.voce(u, 'rabbia'); a?.rig.play(a.rig.J ? 'cheer' : 'raise', 1.2); G.tele.scossa = .5; fx.burst({ x: u.x, y: u.y + 1.6, z: u.z }, 0xff5030, 30, 5, .3, .7); break;
      case 'colpito': { if (u.D.fantoccio) break; const q = { x: u.x - Math.sin(e.a) * u.r * .6, y: u.y + Math.min(1.25, u.h * .62), z: u.z - Math.cos(e.a) * u.r * .6 }, dx = Math.sin(e.a), dz = Math.cos(e.a), V = u.D.voce; fx.impatto(q, e.zona ? 'fis' : e.el || 'fis', dx, dz, e.crit || e.m.forte, V === 'ossa' && u.D.sodo ? 1 : 0); if (V === 'ossa' || V === 'pietra') { for (let i = 0; i < 6; i++) fx.p(q.x, q.y, q.z, dx * 2 + (Math.random() - .5) * 4, 1 + Math.random() * 2.5, dz * 2 + (Math.random() - .5) * 4, V === 'ossa' ? OSSA : 0x7a746a, .07 + Math.random() * .06, .6, 3, -10, .6); s.suona(u.D.sodo ? 'piastra' : 'ossa_c', { ...q, v: .8 }); } else { fx.blood(q, dx, dz, e.crit ? 16 : 9); if (e.crit || Math.random() < .4) fx.luci.macchia({ x: u.x + dx * (.3 + Math.random() * .8), y: u.y, z: u.z + dz * (.3 + Math.random() * .8) }, .3 + Math.random() * .45, 2, 0, 24); s.suona('carne', { ...q, v: .75 }); } if (e.crit) s.suona('critico', { ...q, v: .6 }); if (a) a.lampo = .12; break; }
      case 'morto': { this.voce(u, 'morto'); if (!['ossa', 'pietra', 'voce'].includes(u.D.voce)) fx.luci.macchia(u, .7 + u.r, 2, 0, 30); if (a) { const J = a.rig.J; a.rig.play(J ? p(['death', 'deathB', 'deathK'], u.id) : 'death', J ? .95 : .8, { hold: 1 }); a.oste(''); } if (u.D.voce === 'ossa') for (let i = 0; i < 12; i++) fx.p(u.x, u.y + 1, u.z, (Math.random() - .5) * 4 + Math.sin(e.a) * 2, 1 + Math.random() * 3, (Math.random() - .5) * 4 + Math.cos(e.a) * 2, OSSA, .09, .8, 3, -10, .5); if (u.D.capo) { s.suona('cade_boss', { ...at, v: 1.1, rif: 18 }); G.tele.scossa = .7; } break; }
    }
  }
}
