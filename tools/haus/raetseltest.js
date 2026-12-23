/**
 * Spielt Raetsel, Herrichten und die besonderen Auftraege mit echten Fingerbewegungen.
 *   npm run haus:web && node tools/haus/raetseltest.js <bildordner> <neu|verlieren|auftraege|level>
 * neu: erster Kontakt bis zur ersten Farbe. verlieren: Niederlage, Zuege kaufen, Helfer, Abbruch.
 * auftraege: heiss oder kalt, Hotelpruefer, alter Spielstand. level: alle Level einmal zeichnen.
 */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../../dist-haus');
const [out = '.', mode = 'neu', size = '390x844'] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, 'index.html');
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const ok = {}, check = (k, v) => { ok[k] = v; };
(async () => {
  const br = await chromium.launch();
  const c = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await c.newPage(); p.setDefaultTimeout(9000); const errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  await p.goto(`http://localhost:${server.address().port}/#test`);
  let n = 0; const shot = (name) => p.screenshot({ path: path.join(out, `${mode}-${String(n++).padStart(2, '0')}-${name}.png`) });
  const cdp = await c.newCDPSession(p);
  const swipe = async (a, z, steps = 5) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
    for (let i = 1; i <= steps; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + (z.x - a.x) * i / steps, y: a.y + (z.y - a.y) * i / steps }] }); await p.waitForTimeout(14); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const w = Math.min(W, H * 0.62), s = Math.max(w / 1080, Math.min(w / 1000, (H - 64) / 1900)), px = (x, y) => ({ x: (W - w) / 2 + (w - 1080 * s) / 2 + x * s, y: H - 64 - 1920 * s + y * s });
  const set = (fn, arg) => p.evaluate(fn, arg);
  const haus = () => set(() => { const { useHotel, useHaus, haus: h } = globalThis.__haus; const S = useHotel.getState(); return { ...S.haus, hint: useHaus.getState().hint?.key, gems: S.gems, coins: S.coins, rooms: S.hotels.nachtruh.rooms, mission: h.mission, q: h.queue.map(i => h.guests.get(i)).filter(g => g.state === 'wartet').map(g => ({ id: g.id, x: g.x, y: g.y, vip: g.vip, w: g.wishes })) }; });
  const best = () => set(() => { const { b, moves, w: bw } = globalThis.__haus.raetsel; const m = moves(b).map(([i, j]) => ({ i, j, v: ((b.steine[i].kind || b.steine[j].kind) ? 3 : 0) + (b.ziele[b.steine[i].art] > 0) + (b.ziele[b.steine[j].art] > 0) + (b.netz[i] > 0) + (b.netz[j] > 0) + Math.floor(i / bw) / 10 })); m.sort((x, y) => y.v - x.v); return { m: m[0], left: b.zuege, done: Object.values(b.ziele).every(z => z <= 0) }; });
  const cellAt = async (i) => { const r = await p.getByLabel('Rätselbrett').boundingBox(); const bw = await set(() => globalThis.__haus.raetsel.w); const k = r.width / bw; return { x: r.x + (i % bw + 0.5) * k, y: r.y + (Math.floor(i / bw) + 0.5) * k }; };
  /** Wartet, bis das Brett wieder ruhig ist: Zugzahl und Steine aendern sich nicht mehr. */
  const quiet = async () => { await p.waitForTimeout(60); await p.waitForFunction(() => !globalThis.__haus.raetsel.busy.current, null, { timeout: 9000 }).catch(() => {}); await p.waitForTimeout(40); };
  const move = async () => { const { m, left } = await best(); if (m.i === m.j) { const a = await cellAt(m.i); await p.touchscreen.tap(a.x, a.y); } else await swipe(await cellAt(m.i), await cellAt(m.j)); return left; };
  const play = async (limit = 60, mid = null) => { for (let k = 0; k < limit; k++) { const st = await best(); if (st.done || st.left <= 0) return st; const before = st.left; await move(); if (mid && k === 2) { await p.waitForTimeout(230); await shot(mid); } await quiet(); if ((await best()).left === before) throw new Error('Zug kam nicht an'); } return best(); };

  await p.getByText('Ohne Film spielen').waitFor(); await p.waitForTimeout(600); if (mode === 'neu') await shot('start'); await p.getByText('Ohne Film spielen').tap(); await set(() => { globalThis.__haus.haus.unfallTimer = 1e9; }); await p.waitForTimeout(500);
  const skip = (extra) => set((e) => { const S = globalThis.__haus.useHotel.getState(); S.hausPatch(h => ({ kapitel: 99, learned: { ziehen: 1, buh: 1, putzen: 1, bar: 1, ausbau: 1, spuk: 1, raetsel: 1, auftrag: 1 }, ...e })); }, extra ?? {});

  if (mode === 'neu') {
    await set(() => globalThis.__haus.useHotel.getState().hausPatch({ learned: { ziehen: true, buh: true, putzen: true } })); await p.waitForTimeout(1500);
    check('hinweisRaetsel', (await haus()).hint === 'raetsel'); await shot('hinweis');
    await p.getByLabel('Rätsel 1 spielen').tap({ force: true }); await p.waitForTimeout(700); await shot('raetsel');
    const st = await play(40, 'zug'); check('gewonnen', st.done); await p.waitForTimeout(500); await shot('finale');
    await p.getByText('Zwei Irrlichter gefangen!').waitFor({ timeout: 9000 }); await p.waitForTimeout(500); await shot('sieg');
    const h1 = await haus(); check('irrlicht', h1.licht === 2 && h1.serie === 1 && h1.level === 1 && h1.coins > 0);
    await p.getByText('Herrichten', { exact: true }).last().tap(); await p.waitForTimeout(700); await shot('herrichten');
    await p.getByText('Schleimtapete').waitFor();
    await p.getByRole('button').filter({ hasText: /^Herrichten\s*1$/ }).first().tap();
    await p.waitForTimeout(400); await shot('flug'); await p.waitForTimeout(700); await shot('leuchten'); await p.waitForTimeout(2000); await shot('farbe'); await p.getByLabel('Verwunschen').tap(); await p.waitForTimeout(400); await shot('stil'); await p.getByText('So gefällt’s mir').tap(); await p.waitForTimeout(300);
    const h2 = await haus(); check('farbe', h2.renov.gruft2 === 1 && h2.licht === 1 && h2.stil['gruft2-0'] === 'b');
    await p.reload(); await p.waitForTimeout(2200); check('gespeichert', (await haus()).renov.gruft2 === 1);
  }
  if (mode === 'verlieren') {
    await skip({ level: 4 }); await set(() => globalThis.__haus.useHotel.setState({ gems: 7 })); await p.getByLabel('Rätsel 5 spielen').tap(); await p.waitForTimeout(700); await shot('kisten');
    const m0 = await set(() => { const { b } = globalThis.__haus.raetsel; return b.zuege; });
    await swipe(await cellAt(0), await cellAt(1)); await p.waitForTimeout(700);
    await play(1); const spieler = await haus();
    await p.getByLabel('Mopp, 2 übrig').tap(); await p.waitForTimeout(300); await shot('mopp'); const vor = await best(); const a = await cellAt(10); await p.touchscreen.tap(a.x, a.y); await quiet();
    const nach = await haus(); check('mopp', nach.booster.mopp === 1 && (await best()).left === vor.left); check('zuegeStart', m0);
    await p.getByLabel('Fegewind, 2 übrig').tap(); await p.waitForTimeout(200); const z = await cellAt(24); await p.touchscreen.tap(z.x, z.y); await p.waitForTimeout(150); await shot('fegen'); await quiet();
    await set(() => { const { b } = globalThis.__haus.raetsel; b.zuege = 1; b.ziele.kiste = 99; }); await play(1); await p.getByText('Keine Züge mehr!').waitFor(); await p.waitForTimeout(400); await shot('aus');
    await p.getByText('+5 Züge', { exact: true }).tap(); await p.waitForTimeout(400); const k = await haus(); check('mehrZuege', k.gems === spieler.gems - 5 && (await best()).left === 5);
    await set(() => { globalThis.__haus.raetsel.b.zuege = 1; }); await play(1); await p.getByText('Keine Züge mehr!').waitFor(); await p.getByText('Noch mal').tap(); await p.waitForTimeout(600);
    check('nochmal', (await best()).left === m0 && (await haus()).level === 4);
    await p.getByLabel('Zurück ins Hotel').tap(); await p.waitForTimeout(600); check('zurueck', await p.getByLabel('Rätselbrett').count() === 0 && (await haus()).licht === 0);
    // Spezialsteine ansehen
    await p.getByLabel('Rätsel 5 spielen').tap(); await p.waitForTimeout(600);
    await set(() => { const { b } = globalThis.__haus.raetsel; ['besenH', 'besenV', 'kessel', 'kugel'].forEach((x, i) => { b.steine[15 + i] = { ...b.steine[15 + i], art: null, kind: x }; }); });
    await p.getByLabel('Fegewind, 1 übrig').tap(); const e = await cellAt(1); await p.touchscreen.tap(e.x, e.y); await p.waitForTimeout(1600); await quiet(); await shot('sondersteine');
  }
  if (mode === 'auftraege') {
    await skip({ level: 3 });
    await set(() => { const S = globalThis.__haus.useHotel; S.setState(s => ({ hotels: { ...s.hotels, nachtruh: { ...s.hotels.nachtruh, rooms: [3, 3, 2, 0, 0, 0] } } })); S.getState().hausOpen(); });
    check('alterStand', (await haus()).renov.mondschein === 2); await p.waitForTimeout(500);
    await p.getByLabel('Aufträge').first().tap(); await p.waitForTimeout(700); await shot('tafel');
    await p.getByText('Los!', { exact: true }).tap(); await p.waitForTimeout(600); await shot('suche');
    let m = (await haus()).mission; check('sucheLaeuft', m?.art === 'suche');
    for (const [dx, dy] of [[-520, -700], [300, 200], [0, 170], [0, 0]]) { const t = px(Math.max(60, Math.min(1000, m.x + dx)), Math.max(300, Math.min(1800, m.y + dy))); await p.touchscreen.tap(t.x, t.y); await p.waitForTimeout(260); if (dx === 0 && dy) await shot('heiss'); }
    await shot('gefunden'); let h = await haus(); const a = h.auftraege[2]; check('gefunden', a.done && a.doppelt && !h.mission);
    await p.waitForTimeout(600); await p.getByLabel('Aufträge').first().tap(); await p.waitForTimeout(600); const g0 = h.gems; await p.getByText('Abholen').first().tap(); await p.waitForTimeout(400); h = await haus();
    check('belohnt', h.gems - g0); check('danachPruefer', h.auftraege[2].art === 'pruefer'); await shot('tafel2');
    await p.getByText('Los!', { exact: true }).tap(); await p.waitForTimeout(3500); await shot('pruefer');
    h = await haus(); const vip = h.q.find(g => g.vip); check('pruefer', vip?.w.length);
    const T = [['dunkel', 'still', 'spinnen'], ['feucht', 'spinnen', 'dunkel'], ['mond', 'prunk', 'still']], BED = [[272, 1230], [798, 1230], [380, 950]];
    const r = T.findIndex((t, i) => vip.w.every(x => t.filter((_, k) => h.rooms[i] >= [1, 3, 6][k]).includes(x))); await swipe(px(vip.x, vip.y - 70), px(...BED[r]), 8); await p.waitForTimeout(700); await shot('bestanden');
    h = await haus(); check('bestanden', h.auftraege[2].done === true); const l0 = h.licht; await p.getByLabel('Aufträge').first().tap(); await p.waitForTimeout(500); await p.getByText('Abholen').first().tap(); await p.waitForTimeout(300); check('irrlicht', (await haus()).licht === l0 + 1);
    // Zeit laeuft ab: der Auftrag bleibt, der Gast geht
    await set(() => { const { useHotel } = globalThis.__haus; const l = useHotel.getState().haus.auftraege; useHotel.getState().hausPatch({ auftraege: [l[0], l[1], { uid: 'x', slot: 2, art: 'pruefer', licht: 1, booster: 'mopp' }] }); }); await p.waitForTimeout(300);
    await p.getByText('Los!', { exact: true }).tap(); await p.waitForTimeout(600); await set(() => { globalThis.__haus.haus.mission.left = 0.4; }); await p.waitForTimeout(1200); h = await haus(); check('zeitUm', !h.mission && !h.q.some(g => g.vip) && !h.auftraege[2].done);
    // gesperrtes Zimmer fuehrt zum Herrichten, volles Zimmer zeigt die Grenze
    let t = px(700, 940); await p.touchscreen.tap(t.x, t.y); await p.waitForTimeout(600); check('gesperrtesZimmer', await p.getByText(/Wieder ganz/).count() > 0); await shot('gesperrt'); await p.touchscreen.tap(W / 2, 20); await p.waitForTimeout(500);
    await set(() => { const { useHotel } = globalThis.__haus; useHotel.setState(st => ({ hotels: { ...st.hotels, nachtruh: { ...st.hotels.nachtruh, rooms: st.hotels.nachtruh.rooms.map((l, i) => (i === 1 ? 7 : l)) } } })); });   // Gruft 2 with two of four steps: cap 3 + 2 * 2
    t = px(760, 1240); await p.touchscreen.tap(t.x, t.y); await p.waitForTimeout(700); check('grenze', await p.getByText('ERST HERRICHTEN').count() > 0); await shot('grenze');
  }
  if (mode === 'level') {
    await skip({}); const bad = [];
    for (const l of [7, 11, 12, 15, 20, 28, 35, 40]) {
      await set((x) => { globalThis.__haus.useHotel.getState().hausPatch({ level: x }); globalThis.__haus.useUi.setState({ raetsel: true }); }, l); await p.waitForTimeout(600);
      const vor = (await best()).left; await move(); await quiet(); if ((await best()).left !== vor - 1) bad.push(l + 1); await shot('level' + (l + 1));
      await p.getByLabel('Zurück ins Hotel').tap(); await p.waitForTimeout(350);
    }
    check('nichtSpielbar', bad);
  }
  console.log(JSON.stringify({ teil: mode, ...ok, fehler: [...new Set(errors)].slice(0, 5) }));
  await br.close(); server.close();
})().catch(e => { console.error('FEHLER', mode, JSON.stringify(ok), e.message.slice(0, 500)); process.exit(1); });
