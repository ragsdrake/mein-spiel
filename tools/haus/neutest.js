/**
 * Prueft, was rund ums Haus neu ist: node tools/haus/neutest.js <bildordner> <film|unfall|sonne|rest> [breite x hoehe]
 * film: alle Szenen und das Ende. unfall: Rohr, Kerzen, Dieb, Poltergeist. sonne: Karte, Uebernahme, Finale. rest: Logbuch, Laden, Stil, Kapitel.
 */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../../dist-haus');
const [out = '.', mode = 'film', size = '390x844'] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, 'index.html');
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const ok = {}, check = (k, v) => { ok[k] = v; };
(async () => {
  const br = await chromium.launch();
  const c = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const p = await c.newPage(); p.setDefaultTimeout(9000); const errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  await p.goto(`http://localhost:${server.address().port}/#test`);
  let n = 0; const shot = (name) => p.screenshot({ path: path.join(out, `${mode}-${String(n++).padStart(2, '0')}-${name}.png`) });
  const set = (fn, arg) => p.evaluate(fn, arg), wait = (ms) => p.waitForTimeout(ms);
  const w = Math.min(W, H * 0.62), s = Math.max(w / 1080, Math.min(w / 1000, (H - 64) / 1900)), px = (x, y) => [(W - w) / 2 + (w - 1080 * s) / 2 + x * s, H - 64 - 1920 * s + y * s];
  const haus = () => set(() => { const { useHotel, haus: h } = globalThis.__haus; const S = useHotel.getState(); return { ...S.haus, gems: S.gems, coins: S.coins, stats: S.stats, settings: S.settings, unfall: h.unfall && { ...h.unfall } }; });
  await p.getByText('Ohne Film spielen').waitFor(); await wait(700);

  if (mode === 'film') {
    await shot('titel'); await p.getByText('Geschichte starten').tap();
    const t0 = Date.now(); let k = 0;
    for (const ms of [3000, 5200, 8800, 13500, 17500, 22500, 27200, 30800, 32600, 35500, 40500, 44500]) { await wait(Math.max(0, ms - (Date.now() - t0))); await shot('s' + (++k)); }
    await p.getByText('Los geht').waitFor({ timeout: 12000 }); await wait(700); await shot('ende'); check('filmSekunden', Math.round((Date.now() - t0) / 1000));
    await p.getByText('Los geht').tap(); await wait(2500); await shot('haus'); check('gesehen', (await haus()).intro);
  } else {
    await p.getByText('Ohne Film spielen').tap(); await wait(400);
    await set(() => { const h = globalThis.__haus; h.haus.unfallTimer = 1e9; const S = h.useHotel; S.getState().hausPatch(x => ({ level: 6, licht: 9, kapitel: 0, learned: { ziehen: 1, buh: 1, putzen: 1, bar: 1, ausbau: 1, spuk: 1, raetsel: 1, auftrag: 1 }, renov: { ...x.renov, gruft2: 2, haus: 1, mondschein: 2, empfang: 1 }, met: { gespenst: 9, poltergeist: 4, banshee: 1 } })); S.setState(z => ({ gems: 50, coins: 900, hotels: { ...z.hotels, nachtruh: { ...z.hotels.nachtruh, rooms: [2, 1, 1, 0, 0, 0] } } })); });
    await wait(1500);
  }
  const best = () => set(() => { const { b, moves, w: bw } = globalThis.__haus.raetsel; const m = moves(b).map(([i, j]) => ({ i, j, v: ((b.steine[i].kind || b.steine[j].kind) ? 3 : 0) + (b.ziele[b.steine[i].art] > 0) + Math.floor(i / bw) / 10 })); m.sort((x, y) => y.v - x.v); return { m: m[0], left: b.zuege, done: Object.values(b.ziele).every(z => z <= 0) }; });
  /** Ein Zug, dann den Rest abkuerzen: die Ziele auf null. */
  const siege = async (name) => {
    await p.getByLabel('Rätselbrett').waitFor(); await wait(600); await shot(name);
    await set(() => { const { b } = globalThis.__haus.raetsel; for (const z of Object.keys(b.ziele)) b.ziele[z] = Math.min(b.ziele[z], 1); b.steine.forEach(x => { if (Math.random() < 0.12 && x?.art) { x.kind = 'kessel'; x.art = null; } }); });
    const r = await p.getByLabel('Rätselbrett').boundingBox(), bw = await set(() => globalThis.__haus.raetsel.w), kk = r.width / bw, at = (i) => ({ x: r.x + (i % bw + 0.5) * kk, y: r.y + (Math.floor(i / bw) + 0.5) * kk });
    const cdp = await c.newCDPSession(p);
    for (let q = 0; q < 14 && await p.getByLabel('Rätselbrett').count(); q++) {
      const { m, done } = await best(); if (done || !m) break; const a = at(m.i), z = at(m.j);
      if (m.i === m.j) await p.touchscreen.tap(a.x, a.y); else {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] }); for (let i = 1; i <= 5; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + (z.x - a.x) * i / 5, y: a.y + (z.y - a.y) * i / 5 }] }); await wait(14); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
      if (q < 2) { await wait(330); await shot(`${name}-zug${q}`); }
      await wait(60); await p.waitForFunction(() => !globalThis.__haus.raetsel.busy.current, null, { timeout: 9000 }).catch(() => {}); await wait(60);
    }
  };

  if (mode === 'unfall') {
    await set(() => globalThis.__haus.useHotel.getState().hausPatch({ kapitel: 2 })); await wait(500); if (await p.getByText('Umblättern').count()) await p.getByText('Umblättern').first().tap(); await wait(600);
    const start = (art) => set((a) => { const h = globalThis.__haus; h.haus.occ.fill(null); h.haus.dirty.fill(false); for (const [id, g] of h.haus.guests) if (g.room != null) h.haus.guests.delete(id); return h.starteUnfall(a); }, art);
    check('rohrStart', await start('rohr')); await wait(1700); await shot('rohr'); const vor = await haus();
    await p.getByText('Reparieren').tap(); await wait(600); await shot('rohrspiel');
    // loesen: jedes Rohr auf dem Weg drehen, bis es passt
    const dreh = await set(() => { const { rohre: b } = globalThis.__haus; const z = b.zellen.map(x => ({ ...x })); const out = []; const F = { i: [0, 2], l: [0, 1], t: [0, 1, 3] }, N = 5, dir = (a, c) => (c === a - N ? 0 : c === a + 1 ? 1 : c === a + N ? 2 : 3); b.weg.forEach((i, k) => { const need = [k ? dir(i, b.weg[k - 1]) : 3, k < b.weg.length - 1 ? dir(i, b.weg[k + 1]) : 1]; let t = 0; while (!need.every(d => F[z[i].form].map(a => (a + z[i].dreh) % 4).includes(d))) { z[i].dreh++; t++; if (t > 4) throw new Error('unloesbar'); } for (let q = 0; q < t; q++) out.push(i); }); return out; });
    for (const i of dreh) { if (!(await p.getByLabel(`Rohr ${i + 1}`, { exact: true }).count())) break; await p.getByLabel(`Rohr ${i + 1}`, { exact: true }).tap({ timeout: 1500 }).catch(() => {}); } await wait(500); await shot('dicht'); await wait(1900);
    let h = await haus(); check('rohr', !h.unfall && h.gems === vor.gems + 1 && h.coins > vor.coins); await shot('danach');
    check('lichtStart', await start('licht')); await wait(900); await shot('dunkel'); await p.getByText('Kerzen an').tap(); await wait(500);
    for (let r = 0; r < 6 && await p.getByLabel('Kerze 1').count(); r++) for (let i = 1; i <= 9; i++) { const k = p.getByLabel(`Kerze ${i}`, { exact: true }); if (await k.count()) await k.tap({ timeout: 1200 }).catch(() => {}); if (r === 0 && i === 5) await shot('kerzen'); }
    await wait(1700); check('licht', !(await haus()).unfall);
    check('diebStart', await start('dieb')); await wait(1200); await shot('dieb');
    for (let i = 0; i < 25; i++) { const u = (await haus()).unfall; if (!u) break; if (u.alpha > 0.6) { const [x, y] = px(u.x, u.y - 80); await p.touchscreen.tap(x, y); if (u.taps === 0) { await wait(120); await shot('dieb-tipp'); } } await wait(160); }
    check('dieb', !(await haus()).unfall);
    check('polterStart', await start('polter')); await wait(1500); await shot('polter'); await p.getByText('Beruhigen').tap(); await siege('polterspiel');
    await p.getByText('Endlich Ruhe!').waitFor(); await wait(700); await shot('ruhe'); await p.getByText('Zum Hotel').tap(); await wait(600); h = await haus(); check('polter', !h.unfall && h.level === 6 && h.stats.unfall === 4);
  }
  if (mode === 'sonne') {
    await set(() => globalThis.__haus.useHotel.getState().hausPatch(x => ({ kapitel: 99, renov: { ...x.renov, bar: 2, spinnweben: 2 } }))); await wait(300);
    await p.getByLabel(/Karte der Nachtwelt/).tap(); await wait(800); await shot('karte'); await p.getByLabel('Hotel Sonnenschein ansehen').tap(); await wait(900); await shot('tag');
    await p.getByLabel(/auswählen/).tap(); await wait(600); await shot('wahl'); await p.getByLabel(/schicken/).first().tap(); await siege('uebernahme');
    await p.getByText('BUUUH!').waitFor(); await wait(500); await shot('gewonnen'); await p.getByText('Ansehen', { exact: true }).tap(); await wait(1100); await shot('flucht'); await wait(2600); await shot('spukt');
    let h = await haus(); check('genommen', Object.keys(h.sonne).length === 1 && h.level === 6);
    await set(() => { const S = globalThis.__haus.useHotel.getState(); S.hausPatch(x => ({ renov: Object.fromEntries(['gruft1', 'gruft2', 'mondschein', 'spinnweben', 'turm', 'koenigsgruft', 'empfang', 'bar', 'haus'].map(a => [a, 4])) })); const ids = globalThis.__haus.SONNE.map(z => z.id); ids.slice(0, 7).forEach(i => S.nimmZimmer(i)); }); await wait(500); await shot('fast');
    await p.getByLabel(/auswählen/).tap(); await wait(500); await p.getByLabel(/schicken/).nth(1).tap(); await siege('letztes'); await p.getByText('Ansehen', { exact: true }).tap(); await wait(4800); await shot('finale'); await p.getByText('Buuuh!').tap(); await wait(600); await shot('schauerschein');
    await p.getByLabel('Zurück ins Hotel').tap(); await wait(500); await shot('karte2'); await p.getByLabel('Zurück ins Hotel').tap(); await wait(1200); await shot('hausfertig'); h = await haus(); check('alle', Object.keys(h.sonne).length === 8);
  }
  if (mode === 'rest') {
    await p.getByText('Umblättern').waitFor(); await wait(700); await shot('kapitel'); await p.getByText('Umblättern').tap(); await wait(500); check('kapitel', (await haus()).kapitel);
    await wait(1200); while (await p.getByText('Umblättern').count()) { await p.getByText('Umblättern').first().tap(); await wait(1800); }
    await p.getByLabel(/^Kapitel /).tap(); await wait(400); await shot('ziele'); await p.getByLabel(/^Kapitel /).tap();
    await p.getByLabel('Logbuch', { exact: true }).tap(); await wait(900); await shot('gaeste'); await wait(2600); await shot('gaeste2'); await p.getByLabel('Steckbrief Huschi').tap(); await wait(700); await shot('akte'); await p.getByLabel('Steckbrief schließen').tap({ position: { x: 10, y: 10 } }); await wait(300);
    for (const t of ['Menschen', 'Ganoven', 'Bald']) { await p.getByText(t, { exact: true }).tap(); await wait(700); await shot(t.toLowerCase()); } await p.getByLabel('Logbuch schließen').tap(); await wait(400);
    await p.getByLabel('Herrichten', { exact: true }).tap(); await wait(600); await p.getByText('Umgestalten').scrollIntoViewIfNeeded(); await shot('herrichten'); await p.getByLabel(/Grabsteinbett umgestalten/).tap(); await wait(400); await p.getByLabel('Prunkvoll').tap(); await wait(500); await shot('stil'); const g = (await haus()).gems; await p.getByText('So gefällt’s mir').tap(); await wait(300); let h = await haus(); check('stil', h.stil['gruft2-1'] === 'c' && h.gems === g - 6);
    await p.getByLabel('Kristall-Shop').tap(); await wait(600); await shot('laden'); await p.getByText('Gratis', { exact: true }).last().tap(); await wait(600); await shot('video'); await wait(3300); h = await haus(); check('helfer', h.booster.mopp === 3 && h.helferAb > Date.now());
    await p.getByText('2,99 €').tap(); await wait(200); await p.getByText('Ja, testen').scrollIntoViewIfNeeded(); await shot('kauf'); const g1 = (await haus()).gems; await p.getByText('Ja, testen').tap(); await wait(300); h = await haus(); check('testkauf', h.gems === g1 + 60 && h.gekauft.start === 1); await shot('gekauft');
    await p.touchscreen.tap(W / 2, 20); await wait(400); await p.getByLabel('Einstellungen').tap(); await wait(500); await shot('einstellungen'); await p.getByText('An', { exact: true }).first().tap(); await wait(200); check('tonAus', (await haus()).settings.ton === false); await p.getByText('Aus', { exact: true }).tap();
    await p.getByText('Ansehen', { exact: true }).tap(); await wait(1200); check('nochmal', await p.getByText('Überspringen').count() === 1); await p.getByText('Überspringen').tap(); await wait(700); check('klang', await set(() => globalThis.__haus.testStand())); await shot('haus');
  }
  console.log(JSON.stringify({ teil: mode, ...ok, fehler: [...new Set(errors)].slice(0, 5) }));
  await br.close(); server.close();
})().catch(e => { console.error('FEHLER', mode, JSON.stringify(ok), e.message.slice(0, 500)); process.exit(1); });
