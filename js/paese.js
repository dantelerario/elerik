// Malpasso, il paese sopra il dungeon: una piazza, poche case abitate, un cimitero e la chiesa in rovina da cui si scende.
// Assi: x a destra, z verso l'ingresso del paese; la chiesa sta in fondo, a z negativa.
import { Terrain, GN } from './terrain.js';
import { tree, bush, rock, uvFromPos, Scatter, leafMat, VELO } from './flora.js';
import { uber, toGeo } from './gfx.js';
import * as BB from './build.js';
import * as C from './case.js';
import { nebbia, raggi, acqua } from './nebbia.js';
import { Corvi, Cane } from './fauna.js';
import { Actor } from './models.js';
import { Mondo } from './mondo.js';
import { ARREDI, cassa, coperchio, M as mat } from './arredi.js';
import * as B from './borgo.js';
import { monti } from './orizzonte.js';
import { rng, hex, hyp, TAU, noise2 } from './util.js';
const { MAT } = BB;

export const ZOLFO = 0xccc46a; // la luce che sale da sotto: giallo zolfo, diversa dal blu della notte e dall'arancio dei fuochi
MAT.pietra = { c: hex(0x62656c), l: 7, r: .92, m: 0, e: 0 }; MAT.concio = { c: hex(0x6c6e74), l: 25, r: .88, m: 0, e: 0 }; // la chiesa è di pietra grigia: con i bracieri vicini non deve sembrare mattone
const LUME = (c, e = 1) => ({ c: hex(c), l: 0, r: .5, m: 0, e });
const MURO = 60, ANELLO = [0, 11, 32], CHIESA = [0, -45], SCALA = { hx: 1.75, z0: -6.4, z1: 2.6, fondo: -5 };

const Z = {
  n: 'Malpasso', like: 'paese', size: 300, dng: 0,
  ter: { seed: 23, f: .009, a: 7, base: 6, m: 16, mb: -.05, edge: 46, lit: .12, dust: .5 },
  flats: [[0, 8, 52, 0, undefined, .3], [CHIESA[0], CHIESA[1], 24, 1.3, undefined, 0]],
  roads: [{ p: [[0, 112], [5, 84], [1, 62], [0, 47]], w: 3.4 }, { p: [[0, -22], [0, -31]], w: 3 }],
  col: { lay: [12, 17, 14, 24, 13], tint: [0x585a48, 0x5a4c3c, 0x64646a, 0x686051, 0x5c4e42, 0x5c5444, 0x888888] },
  grass: { a: 0x4c5038, b: 0x665a40, c: 0x9a9468, h: .36, d: .7, w: .028 },
  sky: { wet: .46, top: 0x10182c, mid: 0x3a4058, cl: 0x9088a0, cd: 0x2a2c3a, cov: .5, sun: [.42, .5, .3], sc: 0xc8b8c8, si: 2.4, fa: 0x4a5068, fb: 0x8c8090, fog: [.0052, .055, 0, .011], hs: 0x7c88ac, hg: 0x40403e, hi: 1.55, rim: 0x90a0c8, moon: 0xe4e8f4, disc: .045, lift: [.0, .006, .02], gain: [.98, .99, 1.04], exp: 1.85 },
};

// ---------- la chiesa ----------
// locale: la facciata guarda +z; dentro la navata una scala scende sotto il pavimento
function chiesa(g, x, y, z) {
  const HW = 6.6, L = 13, r = rng(12), m = 'pietra', t = 'concio', box = (...a) => g.box(...a), h = { '-1': [9.4, 9.4, 9, 6.2, 7.6], 1: [9.4, 8.2, 4.4, 2.6, 5.4] };
  g.gy = null; g.push(x, y, z); // il chiaroscuro si misura dal pavimento, non dallo scavo
  // muri laterali a campate: contrafforte, davanzale, finestra stretta, chiave
  for (const s of [-1, 1]) for (let i = 0; i <= 5; i++) {
    const zp = -L + i * 5.2, a = h[s][i - 1] ?? 0, b = h[s][i] ?? 0, hp = Math.max(a, b) + .3;
    box(s * HW, hp / 2 - .5, zp, .62, hp / 2 + .5, .55, t, { b: .07 }); box(s * (HW + 1), hp * .33 - .4, zp, .6, hp * .33 + .4, .45, m, { tp: .35, b: .08 }); g.cbox(s * (HW + .4), zp, 1.1, .55, -1, hp);
    if (i === 5) continue; const zc = zp + 2.6, H = b;
    box(s * HW, .9, zc, .42, 1.4, 2.1, m, { b: .05 }); box(s * HW, 2.38, zc, .52, .1, 1.1, t, { b: .03 });
    for (const q of [-1, 1]) if (H > 2.6) box(s * HW, (2.2 + Math.min(H, 6.7)) / 2, zc + q * 1.45, .42, (Math.min(H, 6.7) - 2.2) / 2, .66, m, { b: .05 });
    if (H > 6.6) { for (const q of [-1, 1]) g.beam([s * HW, 5.7, zc + q * .86], [s * HW, 6.95, zc], .4, t, .2); box(s * HW, (H + 6.7) / 2, zc, .42, (H - 6.7) / 2 + .05, 2.1, m, { b: .05 }); box(s * HW, H, zc, .55, .14, 2.3, t, { b: .04 }); }
    else for (let k = 0; k < 5; k++) box(s * HW + r.r(-.2, .2), H + r.r(-.3, .15), zc + r.r(-1.8, 1.8), .38, r.r(.15, .4), r.r(.25, .5), m, { r: [r.r(-.2, .2), r.r(-.4, .4), r.r(-.2, .2)], b: .06 });
    g.cbox(s * HW, zc, .5, 2.2, -1, H);
  }
  // abside: il rosone è l'unica cosa ancora intera
  box(0, 2, -L, HW, 2.5, .5, m, { b: .06 }); for (const s of [-1, 1]) { box(s * 4.5, 7, -L, 2.1, 2.6, .5, m, { b: .06 }); for (let k = 0; k < 4; k++) box(s * (2.05 - k * .42), 8.65 + k * .28, -L, .34, .45, .5, t, { r: [0, 0, s * (.5 + k * .28)], b: .05 }); }
  box(0, 9.95, -L, HW, .4, .5, m, { b: .06 }); g.gwall(0, 10.3, -L, HW, .45, 4.8, m); g.cbox(0, -L, HW, .7, -1, 14);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU, P = (q, R) => [Math.cos(q) * R, 6.9 + Math.sin(q) * R, -L + .05]; g.poly([P(a, .55), P(a, 2), P(b, 2), P(b, .55)], LUME(i % 2 ? ZOLFO : 0x8a7a30, i % 2 ? .5 : .32)); g.beam([...P(a, .5).slice(0, 2), -L + .1], [...P(a, 2.1).slice(0, 2), -L + .1], .05, t, .1); { const F = [P(a, 2.05), P(a, 3.5), P(b, 3.5), P(b, 2.05)], D = F.map(v => [v[0], v[1], -L - .05]); g.poly(F.slice().reverse(), m); g.poly(D, m); g.poly([P(a, 0), P(a, 2.1), P(b, 2.1)].map(v => [v[0], v[1], -L - .02]), 'dark'); } const p = P(a, 2.12), q = P(b, 2.12); g.beam([p[0], p[1], -L + .14], [q[0], q[1], -L + .14], .15, t, .26); }
  g.poly(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return [Math.cos(a) * .55, 6.9 + Math.sin(a) * .55, -L + .07]; }), LUME(ZOLFO, .7)); g.light(0, 6.4, -L + 2.6, ZOLFO, 1.3, 17);
  // facciata: portale a sesto acuto, timpano spezzato a destra
  for (const s of [-1, 1]) { const H = s < 0 ? 9.6 : 7.2; box(s * 4.3, H / 2 - .5, L, 2.3, H / 2 + .5, .55, m, { b: .06 }); g.cbox(s * 4.3, L, 2.3, .7, -1, H); for (let k = 0; k < 3; k++) box(s * (2.05 + k * .26), 2 - k * .05, L + .3 + k * .22, .14, 2.6, .16, t, { b: .04 }); }
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const a = k / 5, b = (k + 1) / 5, P = q => [s * 2 * Math.cos(q * 1.32), 4.5 + 2.5 * Math.sin(q * 1.32) ** .9, L + .12]; g.beam(P(a), P(b), .26, t, .7); }
  box(-1.1, 8.3, L, 1.2, 1.3, .5, m, { b: .06 }); box(.9, 7.6, L, .9, .5, .5, m, { b: .06, r: [0, 0, -.12] }); g.poly([[-HW, 9.6, L + .5], [-.3, 9.6, L + .5], [-.9, 13, L + .5]], m); g.poly([[-.3, 9.6, L - .5], [-HW, 9.6, L - .5], [-.9, 13, L - .5]], m); g.beam([-HW - .2, 9.6, L], [-.8, 13.2, L], .5, t, .22);
  g.push(-1.72, .1, L - .1, -1.15); BB.door(g, 1.05, 0, 0, 1.9, 4.2, 0, 'plankD'); g.pop(); g.cbox(-1.2, L - 1, .25, .9, 0, 4); // un battente resta appeso
  g.push(.8, .16, L - 3.2, .5); box(0, .06, 0, .95, .07, 2, 'plankD', { r: [.05, 0, .03], b: .02 }); for (const q of [-1.2, 1.2]) box(0, .15, q, .9, .02, .08, 'iron', { b: .01 }); g.pop(); // l'altro è a terra
  for (let k = 0; k < 3; k++) { box(0, -.1 - k * .22, L + 1 + k * .5, 3.2 + k * .5, .2, .5 + k * .02, t, { b: .04 }); g.cbox(0, L + 1 + k * .5, 3.2 + k * .5, .52, -1.4, .1 - k * .22); }
  C.edera(g, 5, -.6, L + .6, 0, 3, 5.2, 260, 6); C.edera(g, HW + .46, -.6, 3, Math.PI / 2, 5, 4, 300, 7); C.edera(g, -HW - .46, -.6, -8, -Math.PI / 2, 6, 5.5, 380, 8);
  // cordoli, doccioni e nicchie spezzano le pareti
  for (const s of [-1, 1]) { const H = s < 0 ? 9.6 : 7.2; for (const yy of [3.3, 6.2]) if (yy < H) box(s * 4.35, yy, L + .58, 2.25, .09, .12, t, { b: .03 }); if (H > 8) { box(s * 4.5, 4.7, L + .5, .62, 1.05, .1, 'dark', { b: .02 }); for (const q of [-1, 1]) box(s * 4.5 + q * .72, 4.7, L + .6, .12, 1.15, .16, t, { b: .03 }); g.beam([s * 4.5 - .8, 5.8, L + .62], [s * 4.5, 6.5, L + .62], .14, t, .16); g.beam([s * 4.5 + .8, 5.8, L + .62], [s * 4.5, 6.5, L + .62], .14, t, .16); } }
  for (const s of [-1, 1]) for (const zz of [-7.8, -2.6, 2.6]) { const H = zz < 0 || s < 0 ? 8.9 : 4.2; g.beam([s * (HW + .3), H, zz], [s * (HW + 1.5), H + .12, zz], .13, t, .16); box(s * (HW + 1.62), H + .17, zz, .17, .15, .13, t, { b: .05 }); for (const q of [-1, 1]) g.beam([s * (HW + .7), H + .1, zz + q * .1], [s * (HW + .9), H + .42, zz + q * .34], .03, t, .1); }
  // tetto: capriate annerite, qualche lastra ancora su
  for (let i = 0; i < 4; i++) { const zz = -L + 1.6 + i * 4.2, rot = i === 3; for (const s of [-1, 1]) if (!(rot && s > 0)) g.beam([s * (HW + .3), 9.2, zz], [rot ? -1.6 : 0, rot ? 12.4 : 14.2, zz], .16, 'timberD', .24); if (i < 3) { g.beam([-HW * .62, 11.1, zz], [HW * .62, 11.1, zz], .12, 'timberD', .16); } }
  for (const [s, a, b, u0, u1] of [[-1, -L, -5.5, 0, 1], [-1, -5.5, -1.5, 0, .55], [1, -L, -8.4, 0, .8], [-1, -1.5, 1.6, 0, .3]]) { const P = (u, zz, d = 0) => [s * (HW + .7) * (1 - u), 9 + 5.5 * u + d, zz]; const q = [P(u0, a, .3), P(u0, b, .3), P(u1, b, .3), P(u1, a, .3)], w = [P(u0, a), P(u0, b), P(u1, b), P(u1, a)]; g.poly(s > 0 ? [...q].reverse() : q, 'slate', [.85, .85, 1, 1]); g.poly(s > 0 ? w : [...w].reverse(), 'timberD', .6); g.beam(P(u0, b, .15), P(u1, b, .15), .12, 'timberD', .2); }
  // pavimento a lastre attorno alla scala
  const S = SCALA, lastra = (cx, cz, hx, hz) => { box(cx, -.22, cz, hx, .34, hz, 'cobble', { b: .03, f: 63 }); g.cbox(cx, cz, hx, hz, -.45, .12); };
  for (const s of [-1, 1]) lastra(s * (S.hx + HW) / 2, 0, (HW - S.hx) / 2, L); lastra(0, (S.z1 + L) / 2, S.hx, (L - S.z1) / 2); lastra(0, (S.z0 - L) / 2, S.hx, (L + S.z0) / 2);
  // la scala
  const n = 20, dz = (S.z1 - S.z0) / n, dy = -S.fondo / n; for (let i = 0; i < n; i++) { const yy = -dy * (i + .4), zz = S.z1 - (i + .5) * dz; box(0, yy - 1, zz, S.hx, 1, dz / 2 + .03, i % 2 ? 'stone' : t, { b: .035, f: 63 }); }
  g.ramp(0, (S.z0 + S.z1) / 2, S.hx, (S.z1 - S.z0) / 2, S.fondo + dy * .5, -.02);
  for (const s of [-1, 1]) { box(s * (S.hx + .22), -4.2, -4.2, .24, 3.95, 7.1, 'brickD', { b: .03 }); g.cbox(s * (S.hx + .22), -4.2, .24, 7.1, -9, -.35); }
  box(0, S.fondo - .4, -8.8, S.hx, .4, 2.6, 'cobble', { b: .02 }); g.cbox(0, -8.8, S.hx, 2.6, -9, S.fondo); box(0, -1.55, S.z0 - .3, S.hx, 1.05, .35, t, { b: .05 }); for (const s of [-1, 1]) box(s * 1.45, -3.9, S.z0 - .3, .32, 1.35, .42, t, { b: .05 });
  // in fondo: una grata, e dietro la luce di sotto
  g.cbox(0, -11.75, S.hx, .3, -9, -.4); for (const s of [-1, 1]) box(s * (S.hx - .06), -3.4, -10.2, .1, 1.7, .16, t, { b: .03 });
  g.poly([[-S.hx, -5, -11.3], [S.hx, -5, -11.3], [S.hx, -.5, -11.3], [-S.hx, -.5, -11.3]], LUME(0x6c7430, .5), [1.8, 1.8, .1, .1]);
  g.light(0, -3.2, -9.2, ZOLFO, .75, 12); g.light(0, -1.4, -3, ZOLFO, .6, 10); g.smoke.push(g.w([0, -4.9, -9]), g.w([.4, -2.6, -4]));
  // parapetto rotto, candele di chi è sceso, panche spinte da parte
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { if (s > 0 && i > 3) continue; const zz = S.z0 + .5 + i * 1.55; box(s * (S.hx + .24), .52, zz, .1, .42, .1, t, { b: .03 }); if (i < 5 && !(s > 0 && i > 2)) { box(s * (S.hx + .24), .98, zz + .78, .15, .08, .82, t, { b: .03 }); g.cbox(s * (S.hx + .24), zz + .78, .16, .85, .1, 1.06); } }
  for (const [cx, cz, k] of [[-2.6, 3.2, 5], [2.7, 3.4, 4], [-3.1, -6.4, 3], [4.9, 6.6, 4]]) for (let i = 0; i < k; i++) { const a = i * 2.4, d = .1 + i * .09, hh = .1 + r() * .22; g.lathe(cx + Math.cos(a) * d, cz + Math.sin(a) * d, [[.12, .05], [.12 + hh, .04], [.12 + hh, 0]], 6, 'bone'); g.fires.push({ p: g.w([cx + Math.cos(a) * d, .13 + hh, cz + Math.sin(a) * d]), s: .16, c: 0 }); if (!i) g.light(cx, .7, cz, 0xffa04a, .5, 7); }
  for (const [cx, cz, a, b] of [[-4.4, 8.6, .15, 0], [-4.6, 6.4, -.1, 0], [4.3, 9.2, -.3, 0], [4.7, 2, 1.4, .5], [-4.5, 1.4, 1.7, 0]]) { g.push(cx, .12, cz, a); if (b) g.T = BB.tilt(g.T, 0, 1.1); box(0, .48, 0, 1.25, .05, .24, 'plankD', { b: .02 }); box(0, .85, -.24, 1.25, .2, .04, 'plankD', { r: [-.12, 0, 0], b: .02 }); for (const s of [-1, 1]) box(s * 1.15, .42, -.05, .06, .42, .28, 'timberD', { b: .02 }); g.cbox(0, 0, 1.25, .3, 0, .95); g.pop(); }
  box(0, .62, -L + 1.7, 1.5, .5, .6, t, { b: .06 }); box(0, 1.16, -L + 1.7, 1.75, .08, .75, 'stone', { b: .04 }); g.cbox(0, -L + 1.7, 1.75, .75, 0, 1.24);
  for (let i = 0; i < 46; i++) { const s = r() < .6 ? 1 : -1, cx = s * r.r(3, HW + 2.8), cz = r.r(-4, L + 3), q = r.r(.14, .46); if (Math.abs(cx) < 2.6 || Math.abs(cx) > HW - .3 && Math.abs(cx) < HW + .5) continue; box(cx, q * .4 + (Math.abs(cx) < HW ? .1 : -.75), cz, q, q * .7, q * .85, i % 3 ? m : t, { r: [r.r(-.5, .5), r() * 3, r.r(-.5, .5)], b: .06 }); }
  // campanile
  g.push(-HW - 3.3, 0, L - 2.4); const T = 2.9, Ht = 17; box(0, 1, 0, T + .4, 2.4, T + .4, m, { b: .2 }); box(0, Ht / 2, 0, T, Ht / 2, T, m, { b: .08 }); for (const yy of [6.4, 11.6, Ht]) box(0, yy, 0, T + .2, .17, T + .2, t, { b: .05 }); for (const a of [-1, 1]) for (const b of [-1, 1]) box(a * T, Ht / 2 - .4, b * T, .42, Ht / 2, .42, t, { b: .07 });
  for (let i = 0; i < 4; i++) { g.push(0, 0, 0, i * Math.PI / 2); for (const q of [-.95, .95]) { box(q, 13.9, T - .02, .52, 1.35, .09, 'dark', { b: .01 }); for (let k = 0; k < 4; k++) box(q, 13 + k * .6, T + .06, .5, .05, .1, 'timberD', { r: [.5, 0, 0], b: .01 }); g.beam([q - .55, 15.1, T + .06], [q, 15.8, T + .06], .1, t, .14); g.beam([q + .55, 15.1, T + .06], [q, 15.8, T + .06], .1, t, .14); } box(0, 8.8, T + .02, .16, .8, .08, 'dark', { b: .01 });
    if (i !== 1) { const w = T + .6; g.poly([[-w, Ht + .1, w], [w, Ht + .1, w], [0, Ht + 7.4, 0]], 'slate', [.8, .8, 1.1]); } g.beam([(T + .6), Ht + .1, (T + .6)], [0, Ht + 7.5, 0], .13, 'timberD', .18); g.pop(); }
  C.edera(g, .4, -.6, T + .06, 0, 4.4, 7.5, 420, 3); C.edera(g, -T - .06, -.6, .4, -Math.PI / 2, 4, 6, 300, 4);
  box(.12, Ht + 8.3, 0, .06, 1.1, .06, 'iron', { r: [0, 0, -.16] }); box(.22, Ht + 8.7, 0, .5, .06, .06, 'iron', { r: [0, 0, -.16] }); g.cbox(0, 0, T + .4, T + .4, -1, Ht); g.pop();
  g.pop();
}

// ---------- pezzi della piazza ----------
function fucina(g, x, y, z, ry) {
  g.push(x, y, z, ry); const b = (...a) => g.box(...a);
  for (const [px, pz, hh] of [[-2.6, 1.9, 2.5], [2.6, 1.9, 2.5], [-2.6, -1.9, 3.2], [2.6, -1.9, 3.2]]) { b(px, hh / 2, pz, .12, hh / 2, .12, 'timber', { b: .02 }); g.cbox(px, pz, .14, .14, 0, 2.6); }
  g.poly([[-3.1, 2.45, 2.5], [3.1, 2.45, 2.5], [3.1, 3.5, -2.5], [-3.1, 3.5, -2.5]], 'shingleD', [.85, .85, 1, 1]); g.poly([[-3.1, 3.38, -2.5], [3.1, 3.38, -2.5], [3.1, 2.33, 2.5], [-3.1, 2.33, 2.5]], 'timberD', .6); for (let i = 0; i < 5; i++) g.beam([-2.9 + i * 1.45, 2.36, 2.45], [-2.9 + i * 1.45, 3.4, -2.45], .06, 'timber', .1); g.beam([-3.1, 2.38, 2.4], [3.1, 2.38, 2.4], .09, 'timber', .13);
  b(-1.1, .55, -1.35, 1.05, .6, .7, 'brickD', { b: .05 }); g.disk(-1.1, 1.17, -1.3, .55, 9, LUME(0xff6a20, .9)); b(-1.1, 2.6, -1.7, .7, 1.3, .4, 'brickD', { tp: .3, b: .05 }); b(-1.1, 4.2, -1.8, .34, 1, .32, 'brickD', { b: .05 }); g.fire(-1.1, 1.18, -1.25, .55, 0xff7a28); g.light(-1.1, 1.7, -.6, 0xff8a3a, 1.5, 12); g.smoke.push(g.w([-1.1, 5.2, -1.8])); g.cbox(-1.1, -1.45, 1.1, .8, 0, 3);
  b(.7, .3, .1, .3, .32, .26, 'timberD', { b: .04 }); b(.7, .72, .1, .17, .12, .14, 'iron', { b: .03 }); b(.7, .9, .1, .42, .09, .17, 'iron', { b: .03 }); b(1.24, .9, .1, .2, .05, .08, 'iron', { tp: .5, b: .02 }); g.ccyl(.7, .1, .42, 0, 1);
  BB.barrel(g, 2, -1.2, .95); g.disk(2, .8, -1.2, .25, 9, 'dark'); b(2.45, 1.5, .3, .05, .5, .9, 'plank', { b: .02 }); for (let i = 0; i < 5; i++) b(2.36, 1.55 + (i % 2) * .12, -.4 + i * .34, .025, .34, .035, i % 2 ? 'iron' : 'timber', { b: .01 }); BB.crate(g, -2.1, .7, .34, .3); g.pop();
}
// lampione: palo storto, lanterna appesa
function lampione(g, x, z, ry) {
  g.push(x, g.gy(x, z), z, ry); const s = Math.sin(x * 7) * .1; g.beam([0, -.3, 0], [s, 2.95, .04], .065, 'timberD', .075); g.beam([s, 2.8, 0], [s, 2.86, .72], .04, 'timberD', .05); g.beam([s, 2.3, .02], [s, 2.8, .42], .028, 'timberD', .035);
  g.box(s, 2.7, .66, .008, .12, .008, 'iron', { b: .002 }); g.box(s, 2.56, .66, .12, .025, .12, 'iron', { b: .008, tp: .3, tz: 1 }); g.box(s, 2.24, .66, .11, .02, .11, 'iron', { b: .006 }); g.box(s, 2.4, .66, .062, .11, .062, LUME(0xffb258, .95), { b: .02 }); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(s + a * .09, 2.4, .66 + b * .09, .01, .14, .01, 'iron', { b: .003 });
  g.light(s, 2.2, .7, 0xffa24c, .95, 9); g.ccyl(0, 0, .14, 0, 3); g.pop();
}
// il santo senza testa: nessuno ricorda chi fosse
function santo(g, x, z, ry) {
  g.push(x, g.gy(x, z), z, ry); const t = 'stone', d = 'stoneD'; for (let i = 0; i < 2; i++) g.box(0, .16 + i * .3, 0, 1.25 - i * .3, .17, 1.25 - i * .3, d, { b: .05 }); g.cbox(0, 0, 1.25, 1.25, -1, .62); g.box(0, 1.15, 0, .62, .6, .62, t, { b: .05, tp: .06, tz: 1 }); g.box(0, 1.78, 0, .74, .09, .74, d, { b: .04 }); g.cbox(0, 0, .7, .7, 0, 4.4);
  g.lathe(0, 0, [[1.86, .44], [2.3, .36], [2.95, .27], [3.3, .29], [3.55, .24], [3.68, .1], [3.72, 0]], 13, t, { wob: .07 }); for (const s of [-1, 1]) { g.beam([s * .27, 3.45, 0], [s * .34, 2.95, .14], .095, t, .1); g.beam([s * .34, 2.95, .14], [s * .06, 2.84, .33], .078, t, .08); } g.beam([.03, 2.0, .36], [.03, 3.05, .36], .035, d, .035); g.box(.03, 2.75, .37, .15, .028, .028, d, { b: .008 });
  g.push(1.5, 0, .9, 1); g.box(0, .16, 0, .15, .19, .17, t, { r: [.6, .4, 1], b: .09 }); g.pop(); for (let i = 0; i < 5; i++) { const a = i * 1.9, q = .72 + (i % 2) * .18; g.lathe(Math.cos(a) * q, .95 + Math.sin(a) * .1, [[.62, .04], [.7 + (i % 3) * .06, .035], [.7 + (i % 3) * .06, 0]], 6, 'bone'); g.fires.push({ p: g.w([Math.cos(a) * q, .72 + (i % 3) * .06, .95 + Math.sin(a) * .1]), s: .14, c: 0 }); } g.light(0, 1.2, 1.3, 0xffa04a, .55, 7); g.pop();
}
function bacheca(g, x, z, ry) { g.push(x, g.gy(x, z), z, ry); for (const s of [-1, 1]) { g.box(s * .85, 1, 0, .065, 1.15, .065, 'timberD', { b: .015 }); g.ccyl(s * .85, 0, .12, 0, 2); } g.box(0, 1.35, 0, .8, .52, .04, 'plank', { b: .01 }); g.poly([[-1.08, 1.98, .3], [1.08, 1.98, .3], [1.08, 2.24, -.04], [-1.08, 2.24, -.04]], 'shingleD'); g.poly([[1.08, 1.98, -.38], [-1.08, 1.98, -.38], [-1.08, 2.24, -.04], [1.08, 2.24, -.04]], 'shingleD'); g.poly([[-1.08, 2.2, -.04], [1.08, 2.2, -.04], [1.08, 1.94, .3], [-1.08, 1.94, .3]], 'timberD', .6); for (const [a, b, w, h, q] of [[-.5, 1.45, .17, .23, .05], [-.05, 1.3, .2, .27, -.06], [.42, 1.5, .16, .2, .1], [.5, 1.08, .14, .16, -.12], [-.48, 1.02, .19, .13, .02]]) g.box(a, b, .05, w, h, .006, { c: hex(0xa89c80), l: 1, r: .95, m: 0, e: 0 }, { r: [0, 0, q], b: .002 }); g.cbox(0, 0, .85, .08, .8, 2.1); g.pop(); }
function stenditoio(g, a, b) { const y0 = g.gy(...a), y1 = g.gy(...b), P = t => [a[0] + (b[0] - a[0]) * t, y0 + (y1 - y0) * t + 2.05 - .35 * Math.sin(t * Math.PI), a[1] + (b[1] - a[1]) * t], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const [p, y] of [[a, y0], [b, y1]]) { g.beam([p[0], y - .3, p[1]], [p[0], y + 2.15, p[1]], .06, 'timberD', .06); g.ccyl(p[0], p[1], .12, y, y + 2); } for (let i = 0; i < 10; i++) g.beam(P(i / 10), P((i + 1) / 10), .012, 'timberD', .012); for (const [t, w, h, c] of [[.16, .9, 1.25, 0x8a8474], [.42, .62, .85, 0x6a4a3a], [.6, .5, .95, 0x7a7668], [.82, .8, 1.15, 0x5a6058]]) { const M = { c: hex(c), l: 1, r: .95, m: 0, e: 0 }, d = w / L / 2, p = P(t - d), q = P(t + d), k = [p, q, [q[0], q[1] - h, q[2]], [p[0], p[1] - h * .94, p[2]]]; g.poly(k, M, [1, 1, .75, .75]); g.poly(k.slice().reverse(), M, [.75, .75, 1, 1]); } }
function tronco(g, x, z, ry, l = 1.1) { g.push(x, g.gy(x, z), z, ry); g.beam([-l, .24, 0], [l, .24, 0], .24, { c: hex(0x4a3a2c), l: 11, r: .95, m: 0, e: 0 }); for (const s of [-1, 1]) g.box(s * (l + .01), .24, 0, .02, .19, .19, { c: [.5, .4, .28], l: 19, r: .9, m: 0, e: 0 }, { b: .02 }); g.cbox(0, 0, l, .24, 0, .48); g.pop(); }
function legnaia(g, x, z, ry) { g.push(x, g.gy(x, z), z, ry); for (let j = 0; j < 4; j++) for (let i = 0; i < 7 - j; i++) g.beam([-.95 + i * .29 + j * .145, .14 + j * .25, -.45], [-.95 + i * .29 + j * .145, .14 + j * .25, .45], .13, { c: hex(i % 2 ? 0x54432f : 0x463628), l: 11, r: .95, m: 0, e: 0 }); g.cbox(0, 0, 1.1, .5, 0, 1); g.pop(); }
// fantoccio da allenamento: un pezzo a parte, perché quando lo si colpisce oscilla
function fantoccio(W, x, z) {
  const g = new BB.Geo(), y = W.h(x, z), paglia = { ...MAT.hay }; g.lathe(0, 0, [[-.3, .09], [1.1, .08]], 7, 'timber'); g.lathe(0, 0, [[.62, .16], [.8, .27], [1.15, .3], [1.42, .24], [1.5, .1]], 11, paglia, { wob: .12 }); g.beam([-.62, 1.3, 0], [.62, 1.3, 0], .055, 'timber'); for (const s of [-1, 1]) g.lathe(s * .5, 0, [[1.17, .02], [1.22, .11], [1.38, .11], [1.43, .02]], 8, paglia); g.lathe(0, 0, [[1.5, .08], [1.58, .15], [1.74, .165], [1.86, .1], [1.88, 0]], 10, { c: hex(0x8a7654), l: 1, r: .95, m: 0, e: 0 }); for (const yy of [.86, 1.12]) g.lathe(0, 0, [[yy, .31], [yy + .05, .315]], 11, 'leather'); g.box(0, 1.12, .29, .1, .1, .02, { c: hex(0x7a2c20), l: 1, r: .9, m: 0, e: 0 }, { b: .01 });
  const m = W.pezzo(g, x, y, z, Math.atan2(-x, 6 - z)); W.O.metti([{ t: 1, x, z, r: .3, y0: y - 1, y1: y + 1.9, tronco: 1, vetro: 1 }]); W.cose.push({ k: 'fantoccio', x, y, z, r: .34, m, a: 0, v: 0, dx: 0, dz: 0 });
}

export async function paese(avanza = async () => { }, q = 2) {
  const W = new Mondo('paese', Z), r = rng(77);
  await avanza('Il terreno prende forma', .1); const T = new Terrain(Z);
  // lo scavo sotto la chiesa: il pavimento della navata ne copre i bordi
  const cy = Z.flats[1].y, cell = T.cell; for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const x = i * cell - T.h2 - CHIESA[0], z = j * cell - T.h2 - CHIESA[1]; if (Math.abs(x) < SCALA.hx + .45 && z > -11.6 && z < SCALA.z1 - .35) T.H[j * GN + i] = cy - 9; else if (Math.abs(x) < 6.4 && Math.abs(z) < 12.9) T.H[j * GN + i] = cy - .3; }
  W.terreno(T, 74); await avanza('Si accendono i lumi', .3);

  let g = W.geo(); chiesa(g, CHIESA[0], cy, CHIESA[1]); W.posa(g);
  // la grata in fondo alla scala: un pezzo a parte, perché si alza
  { const q = new BB.Geo(); q.gy = () => -9; for (let i = -6; i <= 6; i++) { q.beam([i * .27, 0, 0], [i * .27, 3.3, 0], .032, 'iron', .032); q.box(i * .27, -.05, 0, .03, .09, .03, 'iron', { tp: .8, tz: 1, r: [Math.PI, 0, 0], b: .005 }); } for (const y of [.35, 1.35, 2.35, 3.2]) q.box(0, y, 0, SCALA.hx, .045, .05, 'iron', { b: .012 }); q.box(0, 1.5, .06, .24, .3, .05, 'ruggine', { b: .04 }); const y = cy + SCALA.fondo, m = W.pezzo(q, CHIESA[0], y, CHIESA[1] - 10.2), o = { t: 0, x: CHIESA[0], z: CHIESA[1] - 10.2, hx: SCALA.hx, hz: .2, a: 0, y0: y - 4, y1: y + 4.6 }; W.O.metti([o]); W.grata = { m, o, y, su: 0, corsa: 3.1 }; W.chiudi = () => { if (W.grata.su) { W.grata.su = 0; W.O.metti([o]); } }; W.soglia = s => W.grata.su > .5 && s.z < CHIESA[1] - 10.55 && Math.abs(s.x) < 2 && s.y < cy - 3; }
  // ---------- il borgo ----------
  // un anello di case-mura attorno alla piazza e alla torre; vicoli coperti, due porte, scale esterne. presi: posti già occupati [x, z, raggio]
  const verso = (x, z, a) => Math.atan2(a[0] - x, a[1] - z), Y0 = W.h(0, 11), [CX, CZ, RA] = ANELLO, fini = [], presi = [[CX, CZ, RA + 4.6], [...CHIESA, 19], [-10, -36, 6]], E = (x, z, ry, o) => { const q2 = W.geo(), f = o.d / 2 + .4; q2.fini = W.geo(); B.edificio(q2, x, z, ry, { y: W.h(x + Math.sin(ry) * f, z + Math.cos(ry) * f), giu: 2.6, ...o }); { const m = W.posa(q2.fini, false); if (m) { m.px = x; m.pz = z; fini.push(m); } } // la soglia sta alla quota della strada davanti
    W.posa(q2); }, in2 = f => { const q2 = W.geo(); q2.push(0, Y0, 0); f(q2); q2.pop(); W.posa(q2); }, rb = rng(311);
  // l'anello: fronte verso il centro. Le altezze salgono e scendono, i tetti cambiano verso
  E(CX, CZ + RA, Math.PI, { w: 10, d: 7.4, h: 10.4, seme: 2, arco: [3.8, 3.9], calce: .3, lit: .6, scarpa: .5, tetto: 'due', camini: 1, retro: 1 }); E(CX, CZ - RA, 0, { w: 9, d: 6.6, h: 9, seme: 3, arco: [3.5, 4.2], calce: .35, lit: .5, scarpa: .5, tetto: 'retro', retro: 1 });
  for (const lato of [1, -1]) { const a0 = 5 / RA, a1 = Math.PI - 4.5 / RA, n = 9, K = Array.from({ length: n }, () => rb.r(.82, 1.2)), tot = K.reduce((a, b) => a + b, 0); let a = a0; K.forEach((k, i) => { const da = (a1 - a0) * k / tot, m = (a + da / 2) * lato, R = RA + rb.r(-.45, .6), w = da * RA * 1.13 + .5, h = [7.2, 9.6, 6.6, 8.8, 10.2, 7.6, 9, 6.4, 8.2][(i * 4 + (lato > 0 ? 0 : 5)) % 9] + rb.r(-.4, .4), x = CX + Math.sin(m) * R, z = CZ + Math.cos(m) * R; const larga = Math.abs(z - 6) < 15 && !(Math.abs(z - 5) < 5 && lato < 0) && !(lato > 0 && Math.abs(z - 20) < 5); E(x, z, m + Math.PI + rb.r(-.035, .035), { w, d: 7 + rb.r(-.3, .5), h, seme: 20 + i + (lato > 0 ? 0 : 20), porta: [rb.r(-.22, .22) * w, rb.r(1.1, 1.5), rb.r(1.5, 1.8)], calce: rb.r(.1, .75), lit: rb() < .65 ? rb.r(.3, .8) : 0, scarpa: .6, tetto: rb.pick(['due', 'due', 'una', 'retro']), fiori: 1, edera: rb() < .35, scala: larga && i % 2 && w > 9 ? (rb() < .5 ? 1 : -1) : 0, camini: rb.i(1, 2), nobile: rb() < .25 }); a += da; }); }
  // dentro: la locanda con il portico, la bottega del fabbro, le case dei vicoli
  const L0 = [-17.5, 20], rl = Math.PI / 2, pos = (x, z, ry, u, v) => [x + Math.cos(ry) * u + Math.sin(ry) * v, z - Math.sin(ry) * u + Math.cos(ry) * v];
  E(...L0, rl, { w: 12, d: 8, h: 9.8, seme: 61, porta: [-.4, 1.6, 2], calce: .6, lit: .95, nobile: 1, fiori: 1, tetto: 'due', camini: 2, retro: 1 }); in2(g => B.portico(g, -13.5, 20, rl, 3, 3.5, 3.3, 3.5, rng(8)));
  E(17.8, 20.5, -Math.PI / 2, { w: 13, d: 7.6, h: 8, seme: 62, porta: [4.6, 1.3, 1.7], calce: .35, lit: .6, fiori: 1, tetto: 'una', camini: 2, retro: 1, edera: 1 });
  E(-17.2, 3.5, Math.PI / 2, { w: 12, d: 7.5, h: 8.4, seme: 63, porta: [-3, 1.3, 1.7], calce: .5, lit: .5, scala: -1, tetto: 'due', fiori: 1, retro: 1 });
  E(-13.9, -8, 1.9, { w: 8, d: 5.8, h: 7.2, seme: 64, porta: [.6, 1.2, 1.6], calce: .3, lit: .3, tetto: 'una', retro: 1 }); E(13.8, -7.9, -1.9, { w: 8.4, d: 5.8, h: 8.8, seme: 65, porta: [-1, 1.2, 1.6], calce: .55, lit: .4, tetto: 'due', retro: 1, edera: 1 });
  E(19.4, -.9, 0, { w: 8.6, d: 6, h: 6.2, seme: 66, porta: [-1.4, 1.1, 1.6], calce: .45, lit: 1, tetto: 'una', fiori: 1, edera: 1, camini: 1 }); // la guaritrice, con l'orto davanti
  E(-8.9, 33.6, Math.PI, { w: 11, d: 5.4, h: 8.8, seme: 67, porta: [2, 1.3, 1.7], calce: .5, lit: .7, nobile: 1, tetto: 'due', fiori: 1, retro: 1 }); E(9.3, 33.4, Math.PI, { w: 10.6, d: 5.2, h: 7.2, seme: 68, porta: [-1.5, 1.3, 1.7], calce: .65, lit: .6, tetto: 'una', fiori: 1, retro: 1 });
  // i passaggi coperti: case che scavalcano la strada
  E(.3, 33.6, Math.PI, { w: 9, d: 4.8, h: 10, seme: 69, arco: [3.9, 3.7], calce: .45, lit: .8, nobile: 1, tetto: 'due', camini: 0, retro: 1, cieche: [2, 3] }); E(-24.4, 5, 0, { w: 8, d: 4.6, h: 7.6, seme: 70, arco: [3.5, 3.3], calce: .2, lit: .5, tetto: 'due', camini: 0, retro: 1, cieche: [2, 3] }); E(24.3, 20, 0, { w: 7.4, d: 5, h: 8.2, seme: 71, arco: [3.4, 3.3], calce: .3, lit: .5, tetto: 'retro', camini: 1, retro: 1, cieche: [2, 3] });
  // la rocca: uno spiazzo rialzato con la torre, due scale e un parapetto
  const YR = 2.8; in2(g => {
    const q = rng(41), A = [-9, 9, -6, 8]; for (const [a, b] of [[[-9, 8], [-2.6, 8]], [[2.6, 8], [9, 8]], [[9, 8], [9, -6]], [[9, -6], [7.4, -6]], [[5, -6], [-9, -6]], [[-9, -6], [-9, 8]]]) B.sostegno(g, a, b, -.6, YR); g.cbox(0, 1, 9, 7, -3, YR); B.lastrico(g, ...A, YR + .05, q, { passo: 1.05 });
    for (const [x0, x1, z0, dz, n] of [[-2.6, 2.6, 8, 1, 16], [5, 7.4, -6, -1, 16]]) { const p = .34, L = n * p, xm = (x0 + x1) / 2, hw = (x1 - x0) / 2; for (let i = 0; i < n; i++) { const yy = YR * (1 - i / n), z = z0 + dz * (i + .5) * p; g.box(xm, yy - .1, z, hw, .1, p / 2 + .025, i % 3 ? B.CONCIO : B.LASTRE, { b: .03 }); g.box(xm, (yy - .2) / 2 - .4, z, hw - .02, (yy - .2) / 2 + .4, p / 2, B.PIETRA, { b: .01, f: 19 }); } g.push(xm, 0, z0 + dz * L / 2, dz > 0 ? Math.PI : 0); g.ramp(0, 0, hw, L / 2, 0, YR); g.pop(); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const t = (k + .5) / 4, yy = YR * (1 - t), z = z0 + dz * t * L; g.box(xm + s * (hw + .2), (yy + .7) / 2 - .4, z, .2, (yy + .7) / 2 + .4, L / 8 + .01, B.PIETRA, { b: .03 }); g.box(xm + s * (hw + .2), yy + .74, z, .25, .06, L / 8 + .03, B.CONCIO, { b: .03 }); g.cbox(xm + s * (hw + .2), z, .2, L / 8, -2, yy + .8); } }
    for (const [a, b] of [[[-9, 7.8], [-3.1, 7.8]], [[3.1, 7.8], [9, 7.8]], [[8.8, 8], [8.8, -6]], [[9, -5.8], [7.9, -5.8]], [[4.5, -5.8], [-9, -5.8]], [[-8.8, -6], [-8.8, 8]]]) B.parapetto(g, a, b, YR, .8);
    B.torre(g, -3.9, YR, -.2, 3.7, 17); for (const [x, z, s, f] of [[-2.9, 9, .9, 1], [2.9, 9.2, .8, 1], [8.2, 7.2, 1, 2], [-8.1, 7.1, .9, 1], [7.9, -5, .8, 1]]) { g.push(0, x > 3.4 || x < -3.4 ? YR : 0, 0); B.vaso(g, x, z, s, q, f); g.pop(); }
    // cantine ad arco nei muri della rocca, panche di pietra, edera
    for (const [x, z, a] of [[-6, 8.02, 0], [6, 8.02, 0], [9.02, 3.4, rl], [9.02, -2.4, rl], [-9.02, 4.2, -rl], [-9.02, -2.2, -rl], [-3, -6.02, Math.PI]]) { g.push(x, z < 0 ? W.h(x, z) - Y0 : 0, z, a); B.porta(g, 0, .16, 1.5, 1.15, q); g.pop(); } for (const [x, z, a] of [[-4.2, 8.5, 0], [4.3, 8.5, 0], [9.5, .6, rl], [-9.5, 1.2, -rl]]) { g.push(x, 0, z, a); g.box(0, .42, 0, .9, .07, .24, B.CONCIO, { b: .03 }); for (const s of [-1, 1]) g.box(s * .65, .18, 0, .13, .2, .2, B.PIETRA, { b: .03 }); g.cbox(0, 0, .9, .24, -1, .49); g.pop(); }
    C.edera(g, 7.9, -.2, 8.2, 0, 2.2, 2.8, 260, 21); C.edera(g, -9.2, -.2, -4.4, -rl, 2.6, 2.7, 280, 22); C.edera(g, 9.2, -.2, -5, rl, 1.8, 2.4, 200, 23);
  });
  // la piazza: lastre chiare, la fontana, le lanterne ai muri, i vasi alle porte
  in2(g => { const q = rng(52); B.lastrico(g, -10.1, 13.7, 14, 30.8, .05, q, { dentro: (x, z) => hyp(x, z, .6, 22) > 2.2 }); g.acque = []; g.push(.6, 0, 22); ARREDI.fontana(g, { s: 1.45 }, null, { liscio: B.CONCIO, concio: B.BLOCCHI, lastre: B.LASTRE }, q); g.ccyl(0, 0, 2.1, -1, 1); g.ccyl(0, 0, .5, 0, 3); g.pop(); W.polle = g.acque;
    for (const [x, y, z, a] of [[-13.5, 3, 27.2, rl], [13.95, 3, 27.4, -rl], [13.95, 3, 15.6, -rl], [-5.6, 3, 30.85, Math.PI], [6, 3, 30.75, Math.PI], [-13.4, 3, 8.2, rl], [-3.4, 3, 46.9, 0], [3.4, 3, 46.9, 0], [-3.2, 2.9, -24.4, Math.PI], [3.2, 2.9, -24.4, Math.PI], [21.2, 2.9, 2.15, 0], [-10.7, 2.9, -9.5, 1.9], [10.9, 2.9, -9.6, -1.9]]) { const q = z < 0 ? W.h(x, z) - Y0 : 0; B.lanterna(g, x, y + q, z, a, .9, 10); }
    for (const [x, z, s, f] of [[-9.9, 14.2, 1, 1], [-9.9, 25.9, .9, 2], [13.3, 24.2, .9, 1], [13.3, 28.4, 1, 1], [-2.9, 30.3, .8, 1], [3.9, 30.2, .9, 2], [-12.9, .4, .9, 1], [-12.9, 9, .8, 1], [-2.6, 47.1, 1.1, 1], [2.6, 47.1, 1.1, 1], [18.7, 2.6, .8, 1], [16.6, 2.6, .7, 2]]) B.vaso(g, x, z, s, q, f);
    B.arcoStrada(g, -14.6, 11.75, Math.PI / 2, 4.4, 3.9, .32); B.parapetto(g, [13.5, 10.9], [13.5, 2.4], 0, 1); });
  await avanza('Si accendono i lumi', .42);
  // strade: acciottolato nel borgo, terra battuta fuori, lastre consumate davanti alla chiesa
  T.stamp(CX, CZ, RA + 7, 0, 1, .82); T.stamp(0, 52, 6, 0, .9, .5); T.stamp(0, -27.5, 8, 0, .95, .5); T.stamp(19.6, 7.4, 6.5, 0, 0, .7, 1); T.stamp(19.6, 7.4, 6.5, 3, .8, .6); for (let i = 0; i < 30; i++) { const z = 62 + i * 1.5; for (const s of [-1.1, 1.1]) T.stamp(2.4 * Math.sin(z * .06) + s, z, .8, 2, .9, .3); }
  g = W.geo();
  fucina(g, 11.5, Y0, 21.4, -Math.PI / 2); BB.campfire(g, 8.2, 12.6); tronco(g, 8, 15, .1); tronco(g, 10.7, 12.4, 1.5); tronco(g, 5.9, 11.2, 2.3, .9);
  // sotto il portico: tavoli, botti, sacchi; un carro che nessuno ha più scaricato
  for (const [x, z, a] of [[-11.9, 23.4, 1.6], [-11.9, 16.8, 1.5]]) C.tavolo(g, x, z, a); C.panca(g, -12.9, 20, Math.PI / 2); for (const [x, z] of [[-9.3, 26.9], [-9.4, 27.9], [-8.6, 27.4]]) { g.push(0, Y0, 0); BB.barrel(g, x, z, .95); g.pop(); } C.sacchi(g, -9.6, 29.4, 5, 3); BB.cart(g, -5.6, 27.6, 1.25); BB.stall(g, 6.2, 27.6, Math.PI + .1, hex(0x7a4a34), 0);
  // l'orto della guaritrice: aiuole, erbe appese, un calderone, un pergolato
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const x = 17.2 + i * 1.15, z = 5.4 + j * 1.35; g.push(x, W.h(x, z), z, .05); g.box(0, -.03, 0, .5, .09, .42, { c: hex(0x6a523c), l: 13, r: .95, m: 0, e: 0 }, { b: .06 }); for (let k = 0; k < 26; k++) { const s = r.r(.06, .13); B.foglia(g, Math.sin(k * 2.1 + i) * .36, .1 + (k % 4) * .07, Math.cos(k * 1.7 + j) * .28, s, { c: hex([0x3e5a2a, 0x5a6e34, 0x4a6a48, 0x6a5a34][(i + j) % 4]), l: 12, r: .9, m: 0, e: 0 }, r); } g.pop(); }
  g.push(15, Y0, 4.4, .4); for (let i = 0; i < 3; i++) g.beam([Math.sin(i * 2.09) * .7, 0, Math.cos(i * 2.09) * .7], [0, 1.6, 0], .03, 'trave', .03); g.lathe(0, 0, [[.42, .1], [.5, .3], [.72, .38], [.92, .3], [.96, .34]], 12, 'iron'); g.disk(0, .88, 0, .29, 12, C.lume(0x3a6030, .3)); g.beam([0, .95, 0], [0, 1.55, 0], .008, 'iron', .008); g.fires.push({ p: g.w([0, .02, 0]), s: .4, c: 0 }); g.light(0, .5, .4, 0xff9040, .5, 7); g.ccyl(0, 0, .6, 0, 1.3); g.pop();
  for (const [x, z] of [[22.3, 5], [24.6, 5], [22.3, 8.6], [24.6, 8.6]]) { g.beam([x, Y0 - .3, z], [x, Y0 + 2.5, z], .07, 'trave', .07); g.ccyl(x, z, .12, Y0, Y0 + 2.4); } for (let i = 0; i < 5; i++) g.beam([22, Y0 + 2.55, 4.7 + i * 1.05], [24.9, Y0 + 2.55, 4.7 + i * 1.05], .045, 'trave', .05); for (let i = 0; i < 460; i++) B.foglia(g, r.r(21.9, 25), Y0 + 2.62 - r() ** 3 * .9, r.r(4.5, 9.1), r.r(.07, .15), { c: hex([0x4a6a2c, 0x5a7434, 0x7a6a30][i % 3]), l: 2, r: .85, m: 0, e: 0 }, r);
  // ciò che riempie gli angoli: legna, botti, casse, panni stesi, attrezzi
  legnaia(g, -23.2, 13.6, 1.2); legnaia(g, 15.6, 13.1, 0); C.attrezzi(g, 13.6, 17.3, -Math.PI / 2); C.attrezzi(g, -13.2, 6.4, Math.PI / 2); stenditoio(g, [-26.2, 9.6], [-21.2, 10.4]); stenditoio(g, [21.6, 25.4], [26, 25]); C.scala(g, 13.4, 25.6, -1.5, 2.8); C.panca(g, 4.6, 6.9, Math.PI); C.panca(g, 3.1, -14.6, -1.2); C.panca(g, -13, -1.6, 1.57);
  for (const [x, z, k] of [[-20.8, -4.6, 0], [-21.6, -3.8, 1], [20.9, 12.6, 0], [22, 13.2, 1], [-3.3, 37.2, 0], [-4.3, 38, 1], [4.1, 37.4, 1], [24.6, -4.4, 0], [-24.9, 15.4, 1], [8.9, -13.6, 0], [-8.6, -13.4, 1]]) { g.push(0, Y0, 0); k ? (BB.crate(g, x, z, .44, x), BB.crate(g, x + .15, z + .1, .3, z, .88)) : (BB.barrel(g, x, z), BB.barrel(g, x + .82, z + .25, .88)); g.pop(); }
  for (const [x, z] of [[-4.6, -28.6], [4.6, -28.6], [-4.4, 50.2], [4.4, 50.2]]) { BB.brazier(g, x, W.h(x, z), z, .85); g.lights[g.lights.length - 1].i = .72; presi.push([x, z, 1.2]); }
  g.push(0, YR, 0); { const G0 = g.gy; g.gy = () => Y0; santo(g, 4.9, 1.4, -.3); g.gy = G0; } g.pop(); bacheca(g, 4.1, 29.9, Math.PI + .15); for (const s of [-1, 1]) { C.statua(g, s * 7.4, -28.4, -s * .35, 1); presi.push([s * 7.4, -28.4, 1.2]); }
  // fuori dalle mura: covoni, steccati, un carro rotto, un rudere
  for (const [x, z, s] of [[-44.5, 18, 1.2], [-47, 15.4, .9], [44, 30, 1]]) { g.push(x, W.h(x, z), z, x); g.lathe(0, 0, [[-.2, 1.5 * s], [.7 * s, 1.55 * s], [1.6 * s, 1.1 * s], [2.2 * s, .4 * s], [2.35 * s, 0]], 13, 'hay', { wob: .12 }); g.beam([.2, 1, .2], [.5, 3 * s, .3], .025, 'timber', .025); g.ccyl(0, 0, 1.5 * s, 0, 2 * s); g.pop(); presi.push([x, z, 2]); } BB.cart(g, 12.5, 50.5, -.8); presi.push([12.5, 50.5, 3]); C.carcassa(g, 40, -19, .7);
  BB.fence(g, [-52, 10], [-41, 22]); BB.fence(g, [-49, 27], [-38, 32]); BB.fence(g, [28, -28], [36, -22]); BB.fence(g, [36, -22], [44, -14]); BB.fence(g, [40, 36], [48, 26]); BB.fence(g, [8, 53], [20, 50]); BB.fence(g, [-20, 50], [-8, 53]); W.posa(g);
  g = W.geo(); C.rudere(g, 27, -35, verso(27, -35, [2, -14]), 5); W.posa(g); T.stamp(27, -35, 8, 2, 1, .6); T.stamp(27, -35, 7.5, 3, .32, .5, 1); presi.push([27, -35, 6]);

  // cimitero, a sinistra della chiesa: cancellata di ferro, lapidi storte, una tomba di famiglia e una fossa pronta
  g = W.geo(); C.mausoleo(g, -31, -44.5, 1.35); presi.push([-31, -44.5, 4.6]); C.fossa(g, -21.4, -37.6, .2); presi.push([-21.4, -37.6, 2]); C.statua(g, -24.4, -47.4, .7, 1); presi.push([-24.4, -47.4, 1.3]);
  for (let i = 0; i < 66; i++) { const x = -19.6 - (i % 7) * 2.55 + r.r(-.4, .4), z = -57 + Math.floor(i / 7) * 2.7 + r.r(-.45, .45); if (z > -34.6 || r() < .1 || hyp(x, z, 0, 0) > MURO - 3 || presi.some(p => hyp(p[0], p[1], x, z) < p[2] + .5) || Math.abs(z + 42.5) < 1.5 && x > -27) continue; C.lapide(g, x, z, r.r(-.16, .16), i + 3); presi.push([x, z, .9]); T.stamp(x, z + .7, 1.4, 2, .9, .4); }
  C.cancellata(g, [-17.6, -57], [-17.6, -44.4]); C.cancellata(g, [-17.6, -40.6], [-17.6, -33.4]); C.cancellata(g, [-17.6, -33.4], [-38, -33.4], { rotta: .2 }); BB.brazier(g, -19.4, W.h(-19.4, -44.4), -44.4, .8, 0x9ab0ff); for (const z of [-44.4, -40.6]) { g.push(-17.6, W.h(-17.6, z), z); g.box(0, 1.1, 0, .3, 1.3, .3, 'sassoS', { b: .05 }); g.box(0, 2.5, 0, .38, .1, .38, 'concioS', { b: .04, tp: .3, tz: 1 }); g.lathe(0, 0, [[2.58, .1], [2.7, .2], [2.88, .2], [3, 0]], 9, 'concioS'); g.pop(); } T.stamp(-26, -46, 13, 3, .72, .4, 1); W.posa(g);

  // muretto a secco attorno al paese, con la porta a sud
  g = W.geo(); const n = 92; for (let i = 0; i < n; i++) { const a = i / n * TAU, x = Math.sin(a) * MURO, z = Math.cos(a) * MURO; if (Math.abs(((a + Math.PI) % TAU) - Math.PI) < .075) continue; const y = W.h(x, z), l = MURO * Math.PI / n, hh = .75 + .3 * noise2(i * .7, 3), giu = noise2(i * .31, 9) > .46; g.push(x, y, z, a);
    if (!giu) { g.box(0, hh * .45 - .2, 0, l + .06, hh * .55 + .2, .42, 'stoneD', { b: .1, tp: .06 }); for (let k = 0; k < 4; k++) g.box((k - 1.5) * l * .5, hh + .06, r.r(-.06, .06), l * .26, .13 + r() * .07, .4, k % 2 ? 'stoneM' : 'stone', { r: [r.r(-.06, .06), r.r(-.1, .1), r.r(-.07, .07)], b: .06 }); } else for (let k = 0; k < 6; k++) g.box(r.r(-l, l), .12, r.r(-.9, .9), r.r(.16, .4), r.r(.12, .25), r.r(.16, .34), k % 2 ? 'stoneM' : 'stoneD', { r: [r.r(-.4, .4), r() * 3, r.r(-.4, .4)], b: .07 });
    g.col.push({ t: 0, x, z, hx: l + .3, hz: .45, a, y0: y - 3, y1: y + 6, vetro: 1 }); g.pop(); } W.posa(g);
  g = W.geo(); BB.arch(g, 0, MURO, 0, 1.15, 'stoneD'); for (const s of [-1, 1]) BB.brazier(g, s * 4.6, W.h(s * 4.6, MURO - 3), MURO - 3, 1.1); g.push(0, W.h(0, MURO + 5), MURO + 5); for (let i = 0; i < 9; i++) g.box((i - 4) * .8, .5 + .4 * Math.sin(i * 2), Math.sin(i * 5) * .8, .7, .7 + .3 * Math.sin(i * 3), .8, 'rock', { r: [i, i * 2, i * .7], b: .16 }); g.col.push({ t: 0, x: 0, z: MURO + 3.4, hx: 6, hz: .6, a: 0, y0: -9, y1: 40, vetro: 1 }, ...[-1, 1].map(s => ({ t: 0, x: s * 5.6, z: MURO + 1.4, hx: .5, hz: 2.4, a: 0, y0: -9, y1: 40, vetro: 1 }))); g.pop(); W.posa(g);

  for (const [x, z] of [[-6.6, 10.6], [-4.2, 9.9], [-9, 11.6]]) { fantoccio(W, x, z); presi.push([x, z, 1.5]); }
  // il cortile dove si provano armi e magie: una riga di pietra chiara a filo del selciato dice dove comincia, e la paglia dei fantocci è finita per terra
  W.cortile = [[-13.6, -2.7, 8, 14.4], [-9.4, -2.7, 14.3, 16.4]];
  { const q = rng(23), g = W.geo(), CHIARA = mat(0xd8ccb0, 25, .8); for (const [a, b, c, d] of [[-9.4, 16.4, -2.7, 16.4], [-2.7, 16.4, -2.7, 14.5], [-12.7, 8.5, -9.7, 8.5]]) { const l = hyp(a, b, c, d), n = Math.round(l / .62), ry = Math.atan2(c - a, d - b) + Math.PI / 2; for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = a + (c - a) * t, z = b + (d - b) * t; g.push(x, W.h(x, z) + .03, z, ry); g.box(0, 0, 0, l / n / 2 - .02, .045, .1 + q() * .015, CHIARA, { b: .014 }); g.pop(); } }
    for (let i = 0; i < 260; i++) { const [fx, fz] = [[-6.6, 10.6], [-4.2, 9.9], [-9, 11.6]][i % 3], a = q() * TAU, k = .2 + 1.9 * q() * q(), x = fx + Math.sin(a) * k, z = fz + Math.cos(a) * k, b = q() * TAU, l = .09 + q() * .16, y = W.h(x, z) + .035 + q() * .02; g.beam([x - Math.sin(b) * l, y, z - Math.cos(b) * l], [x + Math.sin(b) * l, y + q() * .02, z + Math.cos(b) * l], .009, 'hay', .006); } W.posa(g, false); }

  // bosco spoglio: fitto fuori dal muro, qualche albero dentro
  await avanza('Cresce il bosco', .55); const S = W.S = new Scatter(40), im = [uber({ uv: 1, rim: .3, fragPars: 'uniform float uCamD;', frag: VELO }), leafMat()], col = [];
  const libero = (x, z, m) => presi.every(p => hyp(p[0], p[1], x, z) > p[2] + m) && T.splat(x, z, 0) < .16;
  const TIPI = [['dead', { bark: 0x4a423c, s: 1.15 }], ['dead', { bark: 0x3e3834, s: 1.4 }], ['gnarl', { bark: 0x40362e, leaf: [0x5a3420, 0x74502a, 0x4c3a24], s: 1.1, dens: 1.6, ls: 1.7, few: 1 }], ['pine', { bark: 0x40342a, leaf: [0x243430, 0x30443a, 0x2a3a34], s: 1.1, gap: .18 }]];
  TIPI.forEach(([k, o], i) => { for (let v = 0; v < 2; v++) S.kind('a' + i + v, tree(k, i * 10 + v + 2, o, 0), tree(k, i * 10 + v + 2, o, 1), im, { near: 52, max: 400 }); });
  const alberi = []; for (let k = 0; k < 9000 && alberi.length < 560; k++) { const a = r() * TAU, d = 20 + 118 * Math.sqrt(r()), x = Math.sin(a) * d, z = Math.cos(a) * d, dentro = d < MURO + 2.5; if (dentro && (r() > .035 || d < 34) || !libero(x, z, 3.4) || alberi.some(p => hyp(p[0], p[1], x, z) < (dentro ? 9 : 3.1)) || Math.abs(d - MURO) < 2.4 || T.slope(x, z) > 1) continue; const t = dentro ? r.i(0, 2) : r() < .45 ? 3 : r.i(0, 2), s = r.r(.8, 1.3); alberi.push([x, z]); S.add('a' + t + r.i(0, 1), x, W.h(x, z) - .15, z, s, r() * TAU, r.r(-.05, .05), r.r(.92, 1.14)); col.push({ t: 1, x, z, r: .36 * s, y0: W.h(x, z) - 1, y1: W.h(x, z) + 6, tronco: 1 }); T.stamp(x, z, 3 * s, 3, .62, .1, 1); T.stamp(x, z, 2.6 * s, 1, .8, .1); }
  [[3, [0x6a5038, 0x7a6040], .8], [4, [0x5a5a3c, 0x746a44], .75]].forEach(([tile, tint, s], i) => { for (let v = 0; v < 2; v++) S.kind('c' + i + v, bush(tile, i * 7 + v + 3, tint, s), null, im, { near: 80, max: 70, shadow: false }); });
  for (let k = 0, m = 0; k < 6000 && m < 620; k++) { const x = r.r(-100, 100), z = r.r(-100, 100); if (noise2(x * .06, z * .06) < .02 && r() < .8 || !libero(x, z, .5) || Math.abs(hyp(x, z, 0, 0) - MURO) < .9) continue; S.add('c' + r.i(0, 1) + r.i(0, 1), x, W.h(x, z), z, r.r(.6, 1.15), r() * TAU); m++; }
  const sassi = [0, 1, 2].map(i => { const a = uvFromPos(rock(i + 3, 0x64646a, 1, 1)), b = uvFromPos(rock(i + 3, 0x64646a, 1, 2)); return [a, b]; }); sassi.forEach(([a, b], i) => S.kind('s' + i, [toGeo(a)], [toGeo(b)], im, { near: 40, max: 300 }));
  for (let k = 0, m = 0; k < 2000 && m < 90; k++) { const a = r() * TAU, d = 24 + 110 * Math.sqrt(r()), x = Math.sin(a) * d, z = Math.cos(a) * d; if (!libero(x, z, 2) || Math.abs(d - MURO) < 2 || d < MURO && r() < .8) continue; const s = r.r(.3, d < MURO ? .8 : 1.9); S.add('s' + r.i(0, 2), x, W.h(x, z) + .05, z, s, r() * TAU, r.r(-.2, .2)); if (s > .5) col.push({ t: 1, x, z, r: s * .8, y0: W.h(x, z) - 1, y1: W.h(x, z) + s * .8 }); m++; }
  // ciò che sta per terra: foglie marce, ciottoli, rametti
  { const minuti = (n, f) => { const q = new BB.Geo(); q.gy = () => -9; f(q, rng(n + 40)); return [toGeo(q.bake())]; }, FG = [0x4a3420, 0x5c4024, 0x3a2c1c, 0x54301c].map(c => ({ c: hex(c), l: 2, r: .8, m: 0, e: 0 }));
    for (let v = 0; v < 3; v++) { S.kind('f' + v, minuti(v, (q, u) => { for (let i = 0; i < 11; i++) { const a = u() * TAU, d = u() * .75, x = Math.cos(a) * d, z = Math.sin(a) * d, t = u() * TAU, l = u.r(.05, .1), c = Math.cos(t) * l, n = Math.sin(t) * l, h = u.r(.012, .035); q.poly([[x - c, h, z - n], [x + n * .6, h + u.r(-.005, .02), z - c * .6], [x + c, h + u.r(0, .02), z + n], [x - n * .6, h, z + c * .6]].reverse(), FG[i % 4], u.r(.7, 1.2)); } }), null, im, { near: 40, max: 34, shadow: false });
      S.kind('p' + v, minuti(v + 9, (q, u) => { for (let i = 0; i < 7; i++) { const a = u() * TAU, d = u() * .8, l = .018 + .05 * u() ** 2; q.box(Math.cos(a) * d, l * .3, Math.sin(a) * d, l, l * .55, l * .8, i % 2 ? 'sassoS' : 'concioS', { r: [u() * .6, u() * 3, u() * .6], b: l * .42 }); } }), null, im, { near: 40, max: 38, shadow: false });
      S.kind('r' + v, minuti(v + 19, (q, u) => { for (let i = 0; i < 4; i++) { const a = u() * TAU, x = u.r(-.4, .4), z = u.r(-.4, .4), l = u.r(.2, .55); q.beam([x, .02, z], [x + Math.cos(a) * l, .03, z + Math.sin(a) * l], .012, 'trave', .012); } }), null, im, { near: 40, max: 26, shadow: false }); }
    const vic = (x, z) => alberi.some(p => hyp(p[0], p[1], x, z) < 4.5); for (let k = 0, m = 0; k < 9000 && m < 1900; k++) { const a = r() * TAU, d = 66 * Math.sqrt(r()), x = Math.sin(a) * d, z = Math.cos(a) * d; if (hyp(x, z, ...CHIESA) < 15 && Math.abs(x) < 7.4 || W.O.vicini(x, z).some(o => o.t === 0 && o.hx > 1 && o.y1 > W.h(x, z) + 1 && hyp(o.x, o.z, x, z) < Math.min(o.hx, o.hz))) continue; const lon = vic(x, z), t = lon ? (r() < .75 ? 'f' : 'r') : r() < .42 ? 'f' : r() < .85 ? 'p' : 'r'; if (!lon && t === 'f' && r() < .35) continue; S.add(t + r.i(0, 2), x, W.h(x, z), z, r.r(.8, 1.5), r() * TAU); m++; } }
  W.O.metti(col); W.g.add(S.build());
  // coppi, sassi e intonaci delle case lontane si vedono solo se la scheda regge
  { const prima = S.lod.bind(S); S.lod = (c, k = 1) => { prima(c, k); const R = k >= 1 ? 76 : k > .6 ? 44 : 30; for (const m of fini) m.visible = hyp(m.px, m.pz, c.x, c.z) < R; }; }
  // aria: nebbia a terra, più fitta fuori dal muro e fra le tombe; la luce di sotto che taglia la navata
  { const L = []; for (let i = 0; i < 90; i++) { const a = r() * TAU, d = 12 + 78 * Math.sqrt(r()), x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.abs(x) < 9 && z < -28 && z > -62) continue; L.push([x, W.h(x, z), z, r.r(11, 22), d < 34 ? .4 : d < MURO ? .7 : 1]); } for (let i = 0; i < 9; i++) { const x = r.r(-36, -20), z = r.r(-56, -35); L.push([x, W.h(x, z), z, r.r(8, 13), .9]); } W.g.add(nebbia(L)); W.g.add(monti([0, 0], Y0)); if (W.polle?.length) W.g.add(acqua([], W.polle.map(([p, R]) => [...p, R]))); W.g.add(raggi([0, cy + 6.9, CHIESA[1] - 12.8], [.4, cy + .2, CHIESA[1] + 1.5], 1.9, ZOLFO, .3)); }

  await avanza('Si stende la notte', .7); W.g.add(T.mesh()); W.erba = T.grass(); if (W.erba) { W.g.add(W.erba, T.grass(1)); T.fitta(q); }

  // chi abita qui
  W.gente = [
    { n: 'Il fabbro', vende: 'fabbro', da: 'dal fabbro', d: { race: 'robusto', sex: 0, cls: 'mastro', seed: 3, sk: 3, hc: 1, hs: 4, bd: 3, fc: 4 }, x: 10.6, z: 21, ry: -1.45, fa: ['work', 1.5], dice: ['Ogni lama che scende la segno sul muro. Ne sono tornate undici.', 'Se cadi laggiù, resta laggiù anche il ferro. Pensaci, prima di metterti addosso il meglio che hai.', 'Uno spadone chiede spazio. In un corridoio stretto, prega di avere anche altro.'] },
    { n: 'La guardia', d: { race: 'umano', sex: 0, cls: 'guardia', seed: 5, sk: 2, hc: 2, bd: 2, fc: 0, st: 'spear' }, x: 3.4, z: -28.4, ry: .15, ruolo: 'tank', dice: ['La grata si alza da sola, se tiri forte. L’hanno fatta per chi vuole salire, non per chi vuole scendere.', 'Ieri le scale avevano ventidue gradini. Oggi ne ho contati venti. Laggiù cambia tutto, ogni notte.', 'Se vedi un fuoco acceso laggiù, dormici accanto. Chi dorme ritrova la strada dov’era. Chi torna su ricomincia da capo.'] },
    { n: 'La guaritrice', vende: 'guaritrice', da: 'dalla guaritrice', d: { race: 'snello', sex: 1, cls: 'tonaca', hel: 'none', seed: 8, sk: 1, hc: 6, hs: 2, fc: 1, wp: ',' }, x: 6.1, z: 12.9, ry: 1.2, ruolo: 'heal', dice: ['Siediti, se ti serve. Questo fuoco non si spegne mai, e non sono io ad accenderlo.', 'Le ferite di sotto guariscono come le altre. Sono i sogni, dopo, che non si chiudono.', 'Sopra ci si aiuta. Sotto guardati le spalle anche da chi parla la tua lingua.'] },
    { n: 'Il becchino', d: { race: 'umano', sex: 0, cls: 'popolano', pal: [0x3c3a3c, 0x2c2a2a, 0x3a2e24, 0x6a6864, 0x5a5044, 0xffc070], seed: 11, sk: 0, hc: 8, hs: 1, bd: 3, fc: 3, tool: 'lantern', st: 'staff' }, x: -18.8, z: -36.6, ry: .9, dice: ['Scavo in anticipo. Lui non ha mai fretta, la terra gelata sì.', 'Cento piani, dicono, e in fondo Elerik. Nessuno l’ha visto e tutti ne sanno il nome. Chiediti chi lo racconta.', 'Metà di queste tombe sono vuote. L’altra metà non lo so più.'] },
  ];
  { const [ox, oz] = [-11.2, 20.2], [vx, vz] = [-12.4, 18.2]; W.gente.push(
    { n: 'L’ostessa', vende: 'ostessa', da: 'dall’ostessa', d: { race: 'umano', sex: 1, cls: 'popolano', pal: [0x5a3a34, 0x8a8070, 0x3a2a20, 0x6a6864, 0x7a6248, 0xffc070], seed: 14, sk: 2, hc: 3, hs: 5, bd: 0, fc: 2 }, x: ox, z: oz, ry: rl - .2, dice: ['Un letto costa poco. Chi scende di solito non torna a dormirci.', 'Il vino è cattivo, ma laggiù rimpiangerai anche questo.', 'Un boccale l’ho lasciato sul tavolo per ognuno. Guarda quanti ne ho dovuti lavare.'] },
    { n: 'Il vecchio', d: { race: 'umano', sex: 0, cls: 'popolano', pal: [0x4a4438, 0x35302a, 0x3a2e24, 0x6a6864, 0x6a5a44, 0xffc070], seed: 19, sk: 1, hc: 8, hs: 0, bd: 3, fc: 3, st: 'staff', wp: 'staff' }, x: vx, z: vz, ry: rl + .4, dice: ['Quando ero ragazzo da quella scala saliva l’odore del pane. Poi quello della cera. Adesso non lo so dire.', 'Corri, se devi. Il fiato torna, le gambe no.', 'Le campane non le suona nessuno. Il campanaro è sceso undici anni fa.'] }); }
  W.cose.push({ k: 'grata', x: CHIESA[0], y: cy + SCALA.fondo, z: CHIESA[1] - 9.4, r: 2.4 });
  // il forziere di chi scende: accanto al fuoco, dove la guaritrice lo vede
  { const [x, z, a] = [11.3, 10.4, -.5], y = W.h(x, z), g = W.geo(); g.push(x, y, z, a); cassa(g, 1); g.pop(); W.posa(g); const c = new BB.Geo(); c.gy = () => -9; coperchio(c, 1); W.pezzo(c, x - Math.sin(a) * .38, y + .575, z - Math.cos(a) * .38, a); W.O.metti([{ t: 0, x, z, hx: .7, hz: .45, a, y0: y - 1, y1: y + .95, vetro: 1 }]); W.cose.push({ k: 'banco', x, y, z, r: 2.4 }); }
  W.nascita = { x: .3, z: 54.5, yaw: Math.PI }; W.portale = { x: -5.6, z: 18.4, yaw: .9 }; // dove si apre il portale di una pergamena
  // luce calda di ogni finestra e di ogni fuoco, anche lontano
  W.pianta = W.rileva(); W.lmI = .72; W.lmR = 1.25; W.lmB = .15;
  const su = (x, z, dy = 0) => [x, W.O.suolo(x, z, W.h(x, z) + 1.2) + dy, z, r() * TAU];
  W.corvi = new Corvi([su(-22.3, -40.1), su(-25.2, -38.4), su(-20.6, -48.2), su(40.6, -18.2), su(39.2, -19.6), su(39.8, -17.4), su(7.4, 18.4), su(-6.2, 51), su(-27.4, -50.5)], W); W.g.add(W.corvi.g);
  W.cane = new Cane(Actor, [[6.6, 14.9], [-4.6, 18.4], [1.4, 27.5], [.4, 39], [1, 29], [10.2, 16]], W); W.g.add(W.cane.a.g);
  // che rumore fa il suolo: pietra sulle lastre e nella chiesa, terra altrove, foglie sotto gli alberi
  W.fondo = (x, y, z) => y > W.h(x, z) + .12 || T.splat(x, z, 0) > .42 ? 'step_s' : T.splat(x, z, 1) > .5 ? 'step_w' : 'step_g';
  return W;
}
