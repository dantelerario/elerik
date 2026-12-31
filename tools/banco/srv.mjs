// srv.mjs CARTELLA_DEL_GIOCO [porta] [larghezzaxaltezza]: apre il gioco in un browser vero con grafica software e resta in ascolto su porta+1 (vedi e.sh)
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process'; import { fileURLToPath } from 'url';
const QUI = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 8100), [W, H] = (process.argv[4] || '1280x720').split('x').map(Number);
let pw; for (const d of [execSync('npm root -g').toString().trim() + '/', QUI + '/node_modules/']) try { pw = createRequire(d)('playwright'); break; } catch { } if (!pw) throw 'manca playwright';
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.json': 'application/json' };
http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), p = path.join(ROOT, u), f = p.endsWith('/') ? p + 'index.html' : p; if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(PORT);
// i caratteri veri, presi da npm: senza rete la pagina avrebbe quelli di ripiego
const CAR = [['Fira Sans Condensed', 'fira-sans-condensed', [400, 500, 600]], ['IM Fell Double Pica', 'im-fell-double-pica', [400]], ['IM Fell Double Pica SC', 'im-fell-double-pica-sc', [400]]];
const css = CAR.flatMap(([n, k, w]) => w.map(x => `@font-face{font-family:'${n}';font-weight:${x};src:url(data:font/woff2;base64,${fs.readFileSync(`${QUI}/${k}/files/${k}-latin-${x}-normal.woff2`).toString('base64')})}`)).join('\n');
const br = await pw.chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const ctx = await br.newContext({ viewport: { width: W, height: H }, locale: 'it-IT' }), pg = await ctx.newPage(), errs = [];
pg.on('pageerror', e => errs.push('ERRORE ' + e.message)); pg.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/GPU stall due to ReadPixels/.test(m.text())) /* quell'avviso nasce dalle foto del banco */ errs.push(m.text().slice(0, 400)); });
await ctx.route(/cdn\.jsdelivr\.net/, r => r.fulfill({ path: `${QUI}/three/build/` + r.request().url().split('/').pop(), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
await ctx.route(/fonts\.googleapis\.com/, r => r.fulfill({ body: css, contentType: 'text/css' }));
await ctx.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__stop = false; window.requestAnimationFrame = f => window.__stop ? 0 : raf(f); }); // __stop ferma il ciclo: i fotogrammi si chiedono a mano
await pg.goto(`http://localhost:${PORT}/${process.env.PAGINA || 'index.html'}`);
http.createServer(async (q, r) => { let b = ''; for await (const c of q) b += c; const u = new URL(q.url, 'http://x'), o = u.searchParams.get('o'), run = () => pg.evaluate(`(async()=>{${b}\n})()`);
  try {
    if (u.pathname === '/eval') r.end(JSON.stringify(await run() ?? null)); else if (u.pathname === '/save') { fs.writeFileSync(o, Buffer.from((await run()).split(',')[1], 'base64')); r.end('ok'); } else if (u.pathname === '/shot') { await pg.screenshot({ path: o, type: 'jpeg', quality: 88 }); r.end('ok'); }
    else if (u.pathname === '/errs') r.end(JSON.stringify(errs.splice(0), null, 1)); else if (u.pathname === '/reload') { await pg.reload(); r.end('ok'); }
    else if (u.pathname === '/mano') { const f = new Function('pg', 'attesa', `return (async()=>{${b}\n})()`); r.end(JSON.stringify(await f(pg, ms => new Promise(k => setTimeout(k, ms))) ?? null)); } // tastiera e mouse veri: pg è la pagina di Playwright
    else r.end('?');
  } catch (e) { r.end('ERRORE ' + e.message.slice(0, 1500)); } }).listen(PORT + 1);
console.log('pronto');
