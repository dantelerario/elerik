// aiuti del banco: il gioco avanza a comando e si fotografa
window.T = Object.assign(window.T || {}, {
  wait: ms => new Promise(r => setTimeout(r, ms)),
  // ferma il ciclo: da qui in poi i fotogrammi si chiedono a mano
  ferma() { window.__stop = true; },
  // tasti tenuti premuti, con i nomi delle azioni
  tieni(...a) { G.com.giuS.clear(); for (const q of a) for (const [t, z] of G.com.di) if (z === q) { G.com.giuS.add(t); break; } },
  premi(a) { G.com.att[a] = .16; },
  // avanza di s secondi disegnando solo l'ultimo fotogramma: regole, pose, effetti e luce vanno allo stesso passo del gioco vero
  run(s, dt = 1 / 60) { const n = Math.max(1, Math.round(s / dt)), R = G.post.render; for (let i = 0; i < n; i++) { G.post.render = i === n - 1 ? R : () => { }; G.fotogramma(dt); } G.post.render = R; },
  // come run, ma senza disegnare niente: per arrivare in fretta a un momento
  salta(s, dt = 1 / 30) { const n = Math.max(1, Math.round(s / dt)), R = G.post.render; G.post.render = () => { }; for (let i = 0; i < n; i++) G.fotogramma(dt); G.post.render = R; },
  entra(x, z, yaw = Math.PI, pitch = .12) { G.stato = 'gioco'; G.pausa = false; G.viaggio = false; G.hud.gioco(); const n = G.mondo.nascita; x ??= n.x; z ??= n.z; G.io.metti(x, G.mondo.O.suolo(x, z, (G.mondo.L ? G.mondo.L.quota(x, z) : G.mondo.h(x, z)) + 1.2), z, yaw); Object.assign(G.tele, { yaw, pitch, f: null, D: G.tele.distV }); G.resto = 0; },
  foto() { G.lodT = 0; G.fotogramma(1e-4); return G.cv.toDataURL('image/jpeg', .9); },
  // telecamera libera
  scatto(px, py, pz, tx, ty, tz, fov = 45) { const c = G.tele.cam, f0 = c.fov, p0 = c.position.clone(), q0 = c.quaternion.clone(); c.fov = fov; c.updateProjectionMatrix(); c.position.set(px, py, pz); c.lookAt(tx, ty, tz); c.updateMatrixWorld(); G.env.update(0, c, G.io.pos); G.mondo.T.lod(c.position); G.mondo.S.lod(c.position, 1); G.mondo.T.erba?.(c); G.r.info.reset(); G.post.render(G.scena, c); const u = G.cv.toDataURL('image/jpeg', .9); c.fov = f0; c.position.copy(p0); c.quaternion.copy(q0); c.updateProjectionMatrix(); c.updateMatrixWorld(); return u; },
  info() { const i = G.r.info; return { chiamate: i.render.calls, triangoli: i.render.triangles, texture: i.memory.textures, geometrie: i.memory.geometries }; },
}); return Object.keys(T);
