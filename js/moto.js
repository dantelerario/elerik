// REGOLE. Come ci si muove: cammino, scatto, salto, schivata, stamina. Solo numeri: lo stesso passo gira nel browser e nel server.
import { clamp, damp, angDiff } from './util.js';
import { RISERVE } from './doti.js';

export const PASSO = 1 / 60; // le regole avanzano sempre di questo tempo, qualunque sia lo schermo
export const CORPO = { r: .34, h: 1.8 };
export const MOTO = {
  cammina: 2.4, indietro: .8, // metri al secondo, anche con l'arma alta; all'indietro, in guardia, si va più piano
  scatto: { v: 6.6, costo: 12, lotta: 22, soglia: 20 }, // si corre solo così: consuma stamina al secondo, quasi il doppio in combattimento; finita, non si riparte sotto la soglia
  salto: 6.1, peso: 18, cade: 25, // il salto arriva a un metro; scendendo si pesa di più, così è più deciso
  grazia: .1, attesa: .13, // si salta ancora un istante dopo il bordo, e un tasto premuto appena prima di toccare terra vale
  capriola: { t: .74, strada: 6, salvo: .5, costo: 30, perfetta: .2 }, // durata, metri, secondi in cui i colpi passano a vuoto, stamina spesa; schivare un colpo in questi primi istanti è una schivata perfetta
};
export const corpo = (x = 0, y = 0, z = 0, yaw = 0) => ({ x, y, z, vx: 0, vy: 0, vz: 0, yaw, terra: true, sta: RISERVE.sta, staMax: RISERVE.sta, mana: RISERVE.mana, manaMax: RISERVE.mana, sosta: 0, cap: null, guardia: 0, freno: 1, corre: false, slancio: null, spinta: null, stordito: 0, evita: 0 });

// spende stamina o mana: per un poco non torna
export const spende = (s, k, v) => { if (k === 'mana') s.mana = Math.max(0, s.mana - v); else { s.sta = Math.max(0, s.sta - v); s.sosta = RISERVE.sosta; } };
// c: ciò che chiede chi gioca. x, z: direzione nel mondo (lunghezza al più 1); mira: dove guarda; corre: tasto dello scatto tenuto; salta, schiva: richieste di questo passo
// restituisce che cosa è successo: 'salto', 'atterra', 'capriola'
export function muovi(s, c, W, dt = PASSO) {
  let evento = ''; const K = MOTO.capriola, S = MOTO.scatto;
  s.guardia = Math.max(0, s.guardia - dt); if (s.evita > 0) s.evita -= dt; if (s.stordito > 0) { s.stordito = Math.max(0, s.stordito - dt); }
  let L = Math.hypot(c.x, c.z), mx = c.x, mz = c.z; if (s.stordito > 0) L = mx = mz = 0; if (L > 1) { mx /= L; mz /= L; L = 1; }
  // scatto: si corre dove si vuole andare, senza più coprirsi. Mentre si colpisce non si può
  const lotta = s.guardia > 0, puo = c.corre && L > .1 && !s.cap && s.freno === 1 && !(s.stordito > 0); s.corre = puo && (s.corre ? s.sta > 0 : s.sta > S.soglia);
  if (s.corre) spende(s, 'sta', (lotta ? S.lotta : S.costo) * dt); else if (s.sosta > 0) s.sosta -= dt; else if (!s.cap) s.sta = Math.min(s.staMax, s.sta + RISERVE.ripresa * (s.ripresa || 1) * dt);
  s.sta = clamp(s.sta, 0, s.staMax); s.mana = clamp(s.mana + RISERVE.ripresaM * (s.ripresaM || 1) * (lotta ? 1 : 2.5) * dt, 0, s.manaMax);

  if (c.schiva && !s.cap && s.terra && s.sta >= K.costo && !(s.stordito > 0)) {
    // senza direzione si rotola all'indietro, continuando a guardare avanti
    const dietro = L < .1, a = dietro ? c.mira + Math.PI : Math.atan2(mx, mz);
    s.cap = { t: 0, x: Math.sin(a), z: Math.cos(a), verso: dietro ? -1 : 1 }; s.yaw = dietro ? c.mira : a; spende(s, 'sta', K.costo); evento = 'capriola';
  }
  if (s.cap) {
    // si parte forte e si rallenta; l'area sotto la curva è esattamente la strada della capriola
    const v = K.strada / K.t * (1.4 - .8 * s.cap.t / K.t); s.vx = s.cap.x * v; s.vz = s.cap.z * v;
    if ((s.cap.t += dt) >= K.t) s.cap = null;
  } else if (s.spinta) { // un colpo pesante sposta chi lo prende
    s.vx = s.spinta.x * s.spinta.t * 4; s.vz = s.spinta.z * s.spinta.t * 4; if ((s.spinta.t -= dt) <= 0) s.spinta = null;
  } else if (s.slancio) { s.vx = s.slancio.x * s.slancio.v; s.vz = s.slancio.z * s.slancio.v;
  } else {
    const inGuardia = s.guardia > 0 && !s.corre, avanti = mx * Math.sin(c.mira) + mz * Math.cos(c.mira), v = (s.corre ? S.v : MOTO.cammina) * (inGuardia && avanti < -.3 * L ? MOTO.indietro : 1) * s.freno * (s.passo || 1) * (s.svelto || 1), veloce = Math.hypot(s.vx, s.vz), k = !s.terra ? 2.6 : s.corre ? 7 : s.freno === 1 && veloce > MOTO.cammina * 1.7 ? 8 : L ? 13 : 15; // chi smette di correre rallenta in qualche passo
    s.vx = damp(s.vx, mx * v, k, dt); s.vz = damp(s.vz, mz * v, k, dt);
    const verso = inGuardia ? c.mira : L > .1 ? Math.atan2(mx, mz) : null; if (verso != null) s.yaw += angDiff(s.yaw, verso) * (1 - Math.exp(-(inGuardia ? 18 : 12) * dt));
    if (c.salta) s.vuole = MOTO.attesa; if (s.vuole > 0 && (s.terra || s.bordo > 0)) { s.vy = MOTO.salto; s.terra = false; s.vuole = s.bordo = 0; evento = 'salto'; }
  }

  // spostamento a pezzetti: a nessuna velocità si attraversa un muro sottile
  const n = clamp(Math.ceil(Math.hypot(s.vx, s.vz) * dt / .15), 1, 12);
  for (let i = 0; i < n; i++) { s.x += s.vx * dt / n; s.z += s.vz * dt / n; W.spingi(s, CORPO.r, s.y, CORPO.h); }

  s.vuole = Math.max(0, (s.vuole || 0) - dt); s.bordo = Math.max(0, (s.bordo || 0) - dt);
  const g = W.suolo(s.x, s.z, s.y);
  if (s.terra) { if (g < s.y - .6) { s.terra = false; s.vy = 0; s.bordo = MOTO.grazia; } else s.y = damp(s.y, g, 24, dt); }
  if (!s.terra) { s.vy -= (s.vy > 0 ? MOTO.peso : MOTO.cade) * dt; s.y += s.vy * dt; if (s.vy <= 0 && s.y <= g) { s.y = g; s.vy = 0; s.terra = true; evento ||= 'atterra'; } }
  return evento;
}
// durante la prima parte della capriola i colpi passano a vuoto. s.evita: lo stesso, per le mosse che portano via
export const salvo = s => !!s.cap && s.cap.t < MOTO.capriola.salvo || s.evita > 0;
