/** Prueft die fertige Einzelseite in einem abgeschotteten Rahmen: node tools/haus/seitentest.js <seite.html> <bildordner> [ohne-speicher] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [file, out, mode] = process.argv.slice(2);
const box = mode ? 'allow-scripts' : 'allow-scripts allow-same-origin';
const server = http.createServer((q, r) => {
  r.writeHead(200, { 'Content-Type': 'text/html' });
  if (q.url.startsWith('/a/b/')) fs.createReadStream(file).pipe(r);
  else r.end(`<meta name="viewport" content="width=device-width"><body style="margin:0"><iframe sandbox="${box}" src="/a/b/seite.html?x=1" style="border:0;width:100vw;height:100vh;display:block"></iframe>`);
}).listen(0);
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
  p.setDefaultTimeout(7000);
  const errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  const t0 = Date.now(); await p.goto(`http://localhost:${server.address().port}/`);
  const f = p.frameLocator('iframe'); const shot = n => p.screenshot({ path: path.join(out, `${mode ? 'ohne' : 'mit'}-${n}.png`) });
  await f.getByText('Ohne Film spielen').waitFor(); const start = Date.now() - t0; await f.getByText('Ohne Film spielen').tap(); await f.getByText('Zeig mir, wie es geht').tap(); await f.getByText('Zieh den müden Gast').waitFor(); await p.waitForTimeout(500);
  const s = Math.max(390 / 1080, Math.min(390 / 960, (780 - 64) / 1650)), px = (x, y) => [(390 - 1080 * s) / 2 + x * s, 716 - 2224 * s + y * s];
  const cdp = await p.context().newCDPSession(p); const a = px(146, 2110), z = px(272, 1534);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a[0], y: a[1] }] });
  for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a[0] + (z[0] - a[0]) * i / 8, y: a[1] + (z[1] - a[1]) * i / 8 }] }); await p.waitForTimeout(20); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(500); const gezogen = await f.getByText('Perfekt').count() > 0; await shot('0-gezogen');
  const close = async () => { await p.touchscreen.tap(195, 20); await p.waitForTimeout(350); };
  for (const [l, n] of [['Herrichten', '1-herrichten'], ['Betrieb', '2-betrieb'], ['Kristall-Shop', '3-shop'], ['Einstellungen', '4-einstellungen']]) {
    await f.getByLabel(l, { exact: true }).tap(); await p.waitForTimeout(500); await shot(n); if (n[0] !== '4') await close();
  }
  await f.getByText('Zurücksetzen', { exact: true }).tap(); await f.getByText('Ja, löschen').tap(); await p.waitForTimeout(900);
  const neu = await f.getByText('Ohne Film spielen').count() > 0; await shot('5-neu');
  console.log(JSON.stringify({ speicher: !mode, gezogen, startMs: start, neuNachLoeschen: neu, fehler: [...new Set(errors)].slice(0, 4) }));
  await b.close(); server.close();
})().catch(e => { console.error('FEHLER', e.message.slice(0, 400)); process.exit(1); });
