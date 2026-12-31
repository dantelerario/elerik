// Prove delle regole pure, senza browser: node tools/prove/regole.mjs
import { Ostacoli } from '../../js/ostacoli.js';
import { corpo, muovi, salvo, MOTO, PASSO, CORPO } from '../../js/moto.js';
import { attacco, colpisci, colpiti, CATENE } from '../../js/mosse.js';
let male = 0; const prova = (n, ok, v = '') => { if (!ok) male++; console.log(`${ok ? 'ok ' : 'NO '} ${n}${v !== '' ? `: ${v}` : ''}`); }, circa = (a, b, e) => Math.abs(a - b) <= e;
const fermo = { x: 0, z: 0, mira: 0 }, avanti = { x: 0, z: 1, mira: 0 }, piano = () => new Ostacoli(() => 0), va = (s, c, W, t, f) => { for (let i = 0; i < Math.round(t / PASSO); i++) { const e = muovi(s, typeof c === 'function' ? c(i) : c, W); f?.(s, e, i); } return s; };

{ const s = va(corpo(), avanti, piano(), 2); prova('corsa a regime', circa(Math.hypot(s.vx, s.vz), MOTO.corsa, .05), Math.hypot(s.vx, s.vz).toFixed(2) + ' m/s'); }
{ const s = va(corpo(), { x: 1, z: 1, mira: 0 }, piano(), 2); prova('in diagonale non si va più forte', Math.hypot(s.vx, s.vz) < MOTO.corsa + .05); }
{ let alto = 0; const s = va(corpo(), i => ({ ...fermo, salta: i === 0 }), piano(), 1.2, q => alto = Math.max(alto, q.y)); prova('salto', alto > .85 && alto < 1.2 && s.terra && s.y === 0, alto.toFixed(2) + ' m'); }
{ const s = va(corpo(), i => ({ ...fermo, schiva: i === 0, z: i === 0 ? 1 : 0 }), piano(), 1.2); prova('capriola in avanti', circa(s.z, MOTO.capriola.strada, .75), s.z.toFixed(2) + ' m'); }
{ const s = va(corpo(), i => ({ ...fermo, schiva: i === 0 }), piano(), 1.2); prova('capriola all’indietro, guardando avanti', s.z < -5 && circa(s.yaw, 0, .01), s.z.toFixed(2) + ' m'); }
{ const c = { ...avanti, corre: true }, s = va(corpo(), c, piano(), 2); prova('scatto a regime, gratis fuori dal combattimento', circa(Math.hypot(s.vx, s.vz), MOTO.scatto.v, .1) && s.vig === MOTO.vigore, Math.hypot(s.vx, s.vz).toFixed(2) + ' m/s'); }
{ const s = corpo(); let t = 0; for (let i = 0; i < 900; i++) { s.guardia = 5; muovi(s, { ...avanti, corre: true }, piano()); if (s.corre) t += PASSO; else if (!s.corre) break; } prova('in combattimento lo scatto consuma vigore e finisce', circa(t, MOTO.vigore / MOTO.scatto.costo, .1) && !s.corre, t.toFixed(1) + ' s'); }
{ const s = va(corpo(), { ...fermo, corre: true }, piano(), 1); prova('da fermi non si scatta', !s.corre && Math.hypot(s.vx, s.vz) < .01); }
{ let n = 0; va(corpo(), { ...fermo, schiva: true }, piano(), 4, (s, e) => n += e === 'capriola'); prova('due capriole con il vigore pieno, non tre', n === 2, n); }
{ let t = 0; va(corpo(), i => ({ ...fermo, schiva: i === 0 }), piano(), 1.5, s => t += salvo(s) ? PASSO : 0); prova('colpi a vuoto durante la capriola', circa(t, MOTO.capriola.salvo, .03), t.toFixed(2) + ' s'); }
// un muro sottile non si attraversa mai, nemmeno rotolando, da nessun angolo
{ let fuori = 0; for (let k = 0; k < 200; k++) { const a = k / 200 * Math.PI, W = piano().metti([{ t: 0, x: 0, z: 3, hx: 9, hz: .08, a: (k % 7) * .05, y0: -1, y1: 3 }]), s = va(corpo(), i => ({ x: Math.cos(a), z: Math.sin(a), mira: 0, schiva: i % 50 === 0 }), W, 2); const o = W.L[0], dx = s.x, dz = s.z - 3, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; if (Math.abs(lx) < 8.5 && lz > 0) fuori++; } prova('muro sottile', fuori === 0, fuori + ' passaggi su 200'); }
{ const W = piano().metti([{ t: 1, x: 0, z: 3, r: .5, y0: 0, y1: 4, tronco: 1 }]); let min = 9; va(corpo(0, 0, 0), avanti, W, 2, s => min = Math.min(min, Math.hypot(s.x, s.z - 3))); prova('non si entra in un tronco', min > .5 + CORPO.r - .02, min.toFixed(2)); }
// scalini e rampe
{ const W = piano().metti([{ t: 0, x: 0, z: 4, hx: 3, hz: 2, a: 0, y0: 0, y1: .4 }]), s = va(corpo(), avanti, W, .7); prova('un gradino di 40 cm si sale camminando', circa(s.y, .4, .03), s.y.toFixed(2)); }
{ const W = piano().metti([{ t: 0, x: 0, z: 4, hx: 3, hz: 2, a: 0, y0: 0, y1: 1.4 }]), s = va(corpo(), avanti, W, 1.2); prova('un muretto di 1,4 m ferma', s.y < .01 && s.z < 2, s.z.toFixed(2)); }
{ const W = new Ostacoli((x, z) => z > 0 ? 0 : -9).metti([{ t: 2, x: 0, z: -4, hx: 2, hz: 4, a: 0, y0: -5, y1: 0 }, { t: 0, x: 0, z: -10, hx: 2, hz: 2, a: 0, y0: -9, y1: -5 }]); let volo = 0; const s = va(corpo(0, 0, 2), { x: 0, z: -1, mira: Math.PI }, W, 1.75, q => volo += !q.terra); prova('una scala si scende senza volare', circa(s.y, -5, .05) && volo === 0, `y ${s.y.toFixed(2)}, passi in aria ${volo}`); const su = va(s, avanti, W, 1.6); prova('e si risale', circa(su.y, 0, .05), su.y.toFixed(2)); }
{ const W = new Ostacoli((x, z) => z > 3 ? -4 : 0), s = va(corpo(), avanti, W, 1.6); prova('oltre un ciglio si cade e si atterra', circa(s.y, -4, .01) && s.terra); }
{ const s = va(corpo(), avanti, new Ostacoli(() => 0, 5), 3); prova('il limite del luogo tiene', Math.hypot(s.x, s.z) <= 5.001); }
// raggio della telecamera
{ const W = piano().metti([{ t: 0, x: 0, z: 5, hx: 3, hz: .2, a: 0, y0: 0, y1: 3 }, { t: 1, x: 6, z: 0, r: 1, y0: 0, y1: 3, tronco: 1 }, { t: 0, x: 0, z: -5, hx: 3, hz: .2, a: 0, y0: 0, y1: 3, vetro: 1 }]), r = (dx, dz, dy = 0) => W.raggio(0, 1.5, 0, dx, dy, dz, 10); prova('raggio contro una scatola', circa(r(0, 1), 4.8, .01), r(0, 1).toFixed(2)); prova('raggio contro un cilindro', circa(r(1, 0), 5, .01), r(1, 0).toFixed(2)); prova('raggio libero, anche attraverso i muri invisibili', r(0, -1) === 10); prova('raggio contro il terreno', circa(r(0, -.8, -.6), 2.5, .45), r(0, -.8, -.6).toFixed(2)); }
// catena di colpi
{ const a = attacco('spadone'), s = corpo(), ev = []; for (let i = 0; i < 240; i++) { const e = colpisci(a, s, true, PASSO); if (e) ev.push(e === 'inizio' ? a.m.gesto : '*'); } prova('tenendo premuto la catena gira', ev.slice(0, 7).join(' ') === 'slash * slash2 * chop * slash', ev.slice(0, 7).join(' ')); }
{ const a = attacco('spadone'), s = corpo(); for (let i = 0; i < 20; i++) colpisci(a, s, true, PASSO); s.cap = { t: 0 }; colpisci(a, s, true, PASSO); prova('la schivata interrompe il colpo', a.m === null && s.freno === 1); }
{ const s = corpo(), m = CATENE.spadone.mosse[0], b = [{ x: 0, z: 2, r: .3 }, { x: 0, z: -2, r: .3 }, { x: 0, z: 6, r: .3 }, { x: 1.8, z: 1.6, r: .3 }]; prova('colpisce davanti e di lato, non dietro né lontano', colpiti(s, m, b).length === 2 && !colpiti(s, m, b).includes(b[1])); }
// stesso ingresso, stesso risultato: serve al server e a chi deve prevedere i propri passi
{ const g = () => { const s = corpo(), W = piano().metti([{ t: 1, x: 2, z: 6, r: 1, y0: 0, y1: 4, tronco: 1 }]); va(s, i => ({ x: Math.sin(i * .03), z: 1, mira: i * .01, salta: i % 70 === 0, schiva: i % 110 === 5 }), W, 8); return JSON.stringify(s); }; prova('le regole sono ripetibili', g() === g()); }
console.log(male ? `${male} PROVE NON RIUSCITE` : 'tutte le regole tengono'); process.exit(male ? 1 : 0);
