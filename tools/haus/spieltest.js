/**
 * Spielt die Web-Fassung mit echten Wischbewegungen auf Handygroesse.
 *   npm run haus:web && node tools/haus/spieltest.js <bildordner> [sekunden] [breite x hoehe]
 */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../../dist-haus');
const [out = '.', secs = '40', size = '390x844'] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, 'index.html');
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await c.newPage(); p.setDefaultTimeout(9000); const errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(`http://localhost:${server.address().port}/#test`);
  await p.getByText('Ohne Film spielen').waitFor({ timeout: 9000 }).catch(async (e) => { console.log(errors.slice(0, 4), await p.evaluate(() => document.body.innerText.slice(0, 300))); throw e; });
  let n = 0; const shot = async (name) => { await p.screenshot({ path: path.join(out, `${W}-${String(n++).padStart(2, '0')}-${name}.png`) }); };
  await p.waitForTimeout(900); await shot('start'); await p.getByText('Ohne Film spielen').tap(); await p.evaluate(() => { globalThis.__haus.haus.unfallTimer = 1e9; }); await p.waitForTimeout(3200); await shot('hinweis');
  const cdp = await c.newCDPSession(p);
  const w = Math.min(W, H * 0.62), s = Math.max(w / 1080, Math.min(w / 1000, (H - 64) / 1900)), L = (W - w) / 2 + (w - 1080 * s) / 2, T = H - 64 - 1920 * s;
  const px = (x, y) => ({ x: L + x * s, y: T + y * s });
  const state = () => p.evaluate(() => { const { haus: h, useHotel, useHaus } = globalThis.__haus; const S = useHotel.getState(); return {
    q: h.queue.map(i => h.guests.get(i)).filter(g => g.state === 'wartet').map(g => ({ x: g.x, y: g.y, w: g.wishes })), rooms: S.hotels.nachtruh.rooms, occ: h.occ.map(Boolean), dirty: h.dirty,
    ready: [...h.guests.values()].filter(g => g.state === 'bereit').map(g => g.room), thirsty: [...h.guests.values()].filter(g => g.state === 'durst').map(g => [g.x, g.y]), items: h.items.map(i => [i.x, i.y]), villain: h.villain?.state, hint: useHaus.getState().hint?.key, coins: S.coins, series: h.series, earned: S.hotels.nachtruh.totalEarned, energy: S.haus.energy, chases: S.haus.chases, story: Boolean(useHaus.getState().story) }; });
  const T_ = [['dunkel', 'still', 'spinnen'], ['feucht', 'spinnen', 'dunkel'], ['mond', 'prunk', 'still'], ['spinnen', 'dunkel', 'prunk'], ['still', 'mond', 'feucht'], ['prunk', 'still', 'mond']];
  const BED = [[272, 1230], [798, 1230], [380, 950], [832, 950], [862, 640], [334, 640]];
  const wipe = async (a, z, mid) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
    for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + (z.x - a.x) * i / 8, y: a.y + (z.y - a.y) * i / 8 }] }); await p.waitForTimeout(22); if (mid && i === 7) await shot(mid); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  if (process.env.ENERGIE) await p.evaluate(() => { globalThis.__haus.useHotel.getState().hausPatch({ energy: 38 }); });
  if (process.env.MUENZEN) await p.evaluate((n) => { const S = globalThis.__haus.useHotel; S.setState({ coins: n }); const g = S.getState(); g.hausPatch({ renov: Object.fromEntries(['haus', 'empfang', 'bar', 'gruft1', 'gruft2', 'mondschein', 'spinnweben', 'turm', 'koenigsgruft'].map(a => [a, 4])), level: 30 }); S.setState(s => ({ hotels: { ...s.hotels, nachtruh: { ...s.hotels.nachtruh, rooms: [1, 1, 1, 1, 1, 1] } } })); g.upgradeBar(); ['reception', 'cleaner', 'bar'].forEach(r => g.upgradeStaff(r)); for (let i = 0; i < 6; i++) for (let k = 0; k < 5; k++) g.upgradeRoom(i); g.earn(17000, 'nachtruh'); g.dismissStarUp(); }, Number(process.env.MUENZEN));
  const seen = new Set(); const once = async (k) => { if (!seen.has(k)) { seen.add(k); await shot(k); } };
  const end = Date.now() + Number(secs) * 1000; let last, dragged = 0, assigned = 0;
  while (Date.now() < end) {
    const st = last = await state();
    if (st.hint) { await p.waitForTimeout(250); await once('hinweis-' + st.hint); }
    if (st.story) { await p.waitForTimeout(500); await once('geschichte'); await p.getByText(/Gute Besserung!|Hurra!/).tap(); await p.waitForTimeout(400); continue; }
    if (await p.getByText('Juhu!').count()) { await p.waitForTimeout(900); await once('stern'); await p.getByText('Juhu!').tap(); await p.waitForTimeout(400); continue; }
    if (await p.getByText('Umblättern').count()) { await p.waitForTimeout(500); await once('kapitel'); await p.getByText('Umblättern').first().tap(); await p.waitForTimeout(500); continue; }
    if (st.villain === 'steht') { await p.waitForTimeout(500); await once('sonnenschein'); await p.getByLabel('Großer Spuk bereit').tap({ force: true }); await p.waitForTimeout(450); await once('spuk'); await p.waitForTimeout(700); await once('flucht'); continue; }
    if (st.ready.length) { const z = px(...BED[st.ready[0]]); await p.touchscreen.tap(z.x, z.y); await p.waitForTimeout(250); await once('buh'); continue; }
    const free = st.rooms.map((l, i) => i).filter(i => st.rooms[i] > 0 && !st.occ[i] && !st.dirty[i]);
    let best = null; for (const g of st.q) for (const r of free) { const have = T_[r].filter((_, i) => st.rooms[r] >= [1, 3, 6][i]); const sc = g.w.filter(x => have.includes(x)).length / g.w.length; if (!best || sc > best.sc) best = { g, r, sc }; }
    if (best && (best.sc > 0 || st.q.length > 2)) {
      dragged++; await wipe(px(best.g.x, best.g.y - 70), px(...BED[best.r]), dragged === 1 || dragged === 6 ? 'ziehen' + dragged : null); await p.waitForTimeout(260);
      const after = await state(); if (after.occ[best.r]) assigned++; await once('im-zimmer'); continue;
    }
    const d = st.dirty.findIndex(Boolean); if (d >= 0) { const z = px(BED[d][0] + (d % 2 ? -120 : 120), BED[d][1] + 90); await p.touchscreen.tap(z.x, z.y); await p.waitForTimeout(550); continue; }
    if (st.items.length) { const z = px(st.items[0][0], st.items[0][1] - 24); await p.touchscreen.tap(z.x, z.y); await p.waitForTimeout(200); continue; }
    await p.waitForTimeout(150);
  }
  last = await state(); await shot('ende');
  // Karte, Menues und Album ansehen
  for (let k = 0; k < 6 && !(await p.getByText('WAS DIESES ZIMMER').count()); k++) {
    await p.waitForTimeout(900); if (await p.getByText(/Gute Besserung!|Hurra!|Juhu!/).count()) { await p.getByText(/Gute Besserung!|Hurra!|Juhu!/).first().tap(); continue; }
    const t = px(150, 1240); await p.touchscreen.tap(t.x, t.y); await p.waitForTimeout(600);
  } await shot('karte'); const karte = await p.getByText('WAS DIESES ZIMMER').count() > 0;
  const lvl0 = (await state()).rooms[0]; const up = p.getByText('VERBESSERN'); if (karte) await up.tap({ timeout: 3000 });
  await p.waitForTimeout(300); const gekauft = (await state()).rooms[0] > lvl0; await shot('gekauft'); await p.touchscreen.tap(W / 2, 24); await p.waitForTimeout(500);
  await p.getByLabel('Logbuch', { exact: true }).tap(); await p.waitForTimeout(700); await shot('logbuch'); await p.getByLabel('Logbuch schließen').tap(); await p.waitForTimeout(400);
  await p.getByLabel('Personal').tap(); await p.waitForTimeout(600); await shot('personal');
  // jedes Menue einmal oeffnen, dabei darf nichts weiss werden
  await p.evaluate(() => { const S = globalThis.__haus.useHotel; S.setState({ event: { key: null, points: 0, claimed: [], seen: null, trophies: 0 } }); });
  const leer = [];
  for (const sheet of ['herrichten', 'rooms', 'ops', 'staff', 'quests', 'shop', 'settings', 'event']) {
    await p.evaluate(x => globalThis.__haus.useUi.getState().openSheet(x), sheet); await p.waitForTimeout(350); if (sheet === 'event') await shot('event');
    if (!(await p.getByText('SPUK').count())) leer.push(sheet);
  }
  const saved = await state(); await p.reload(); await p.waitForTimeout(2500); const back = await state();
  const fps = await p.evaluate(() => new Promise(r => { let k = 0; const t0 = performance.now(); const f = () => { k++; performance.now() - t0 < 2000 ? requestAnimationFrame(f) : r(k / 2); }; f(); }));
  console.log(JSON.stringify({ groesse: size, gezogen: dragged, angekommen: assigned, karte, gekauft, verdient: last.earned, serie: last.series, energie: last.energy, spuk: last.chases, menuesLeer: leer, nachNeuladen: back.earned >= saved.earned, fps, fehler: [...new Set(errors)].slice(0, 5) }));
  await b.close(); server.close();
})().catch(e => { console.error('FEHLER', e.message); process.exit(1); });
