/**
 * Spielt die Web-Fassung mit echten Wischbewegungen auf Handygroesse.
 *   npm run haus:web && node tools/haus/spieltest.js <bildordner> [sekunden] [breite x hoehe]
 */
const path = require('path'), { ZIMMER: { T: T_, BED }, anfangen, hand, server, start } = require('./helfer');
const [out = '.', secs = '40', size = '390x844'] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
(async () => {
  const srv = server(), { b, p, errors } = await start(W, H, { deviceScaleFactor: 2 }), haus = hand(p, W, H);
  await p.goto(srv.url());
  await p.getByText('Ohne Film spielen').waitFor({ timeout: 9000 }).catch(async (e) => { console.log(errors.slice(0, 4), await p.evaluate(() => document.body.innerText.slice(0, 300))); throw e; });
  let n = 0; const shot = async (name) => { await p.screenshot({ path: path.join(out, `${W}-${String(n++).padStart(2, '0')}-${name}.png`) }); };
  await p.waitForTimeout(900); await shot('start'); await anfangen(p, true); await p.evaluate(() => { globalThis.__haus.haus.unfallTimer = 1e9; }); await p.waitForTimeout(3200); await shot('hinweis');
  const state = () => p.evaluate(() => { const { haus: h, useHotel, useHaus } = globalThis.__haus; const S = useHotel.getState(); return {
    q: h.queue.map(i => h.guests.get(i)).filter(g => g.state === 'wartet').map(g => ({ x: g.x, y: g.y, w: g.wishes })), rooms: S.hotels.nachtruh.rooms, occ: h.occ.map(Boolean), dirty: h.dirty,
    ready: [...h.guests.values()].filter(g => g.state === 'bereit').map(g => g.room), thirsty: [...h.guests.values()].filter(g => g.state === 'durst').map(g => [g.x, g.y]), items: h.items.map(i => [i.x, i.y]), villain: h.villain?.state, hint: useHaus.getState().hint?.key, coins: S.coins, series: h.series, earned: S.hotels.nachtruh.totalEarned, energy: S.haus.energy, chases: S.haus.chases, story: Boolean(useHaus.getState().story) }; });
  if (process.env.ENERGIE) await p.evaluate(() => { globalThis.__haus.useHotel.getState().hausPatch({ energy: 38 }); });
  if (process.env.MUENZEN) await p.evaluate((n) => { const S = globalThis.__haus.useHotel; S.setState({ coins: n }); const g = S.getState(); g.hausPatch({ renov: Object.fromEntries(['haus', 'empfang', 'bar', 'gruft1', 'gruft2', 'mondschein', 'spinnweben', 'turm', 'koenigsgruft', 'bibliothek', 'nebelbad'].map(a => [a, 4])), level: 30 }); S.setState(s => ({ hotels: { ...s.hotels, nachtruh: { ...s.hotels.nachtruh, rooms: [1, 1, 1, 1, 1, 1, 1, 1] } } })); g.upgradeBar(); ['reception', 'cleaner', 'bar'].forEach(r => g.upgradeStaff(r)); for (let i = 0; i < 8; i++) for (let k = 0; k < 5; k++) g.upgradeRoom(i); g.earn(17000, 'nachtruh'); g.dismissStarUp(); }, Number(process.env.MUENZEN));
  const seen = new Set(); const once = async (k) => { if (!seen.has(k)) { seen.add(k); await shot(k); } };
  const end = Date.now() + Number(secs) * 1000; let last, dragged = 0, assigned = 0;
  while (Date.now() < end) {
    const st = last = await state();
    if (st.hint) { await p.waitForTimeout(250); await once('hinweis-' + st.hint); }
    if (st.story) { await p.waitForTimeout(500); await once('geschichte'); await p.getByText(/Gute Besserung!|Hurra!/).tap(); await p.waitForTimeout(400); continue; }
    if (await p.getByText('Alles klar!').count()) { await p.waitForTimeout(500); await p.getByText('Alles klar!').tap(); await p.waitForTimeout(400); continue; }
    if (await p.getByText('Juhu!').count()) { await p.waitForTimeout(900); await once('stern'); await p.getByText('Juhu!').tap(); await p.waitForTimeout(400); continue; }
    if (await p.getByText('Umblättern').count()) { await p.waitForTimeout(500); await once('kapitel'); await p.getByText('Umblättern').first().tap(); await p.waitForTimeout(500); continue; }
    if (st.villain === 'steht') { await p.waitForTimeout(500); await once('sonnenschein'); await p.getByLabel('Großer Spuk bereit').tap({ force: true }); await p.waitForTimeout(450); await once('spuk'); await p.waitForTimeout(700); await once('flucht'); continue; }
    if (st.ready.length) { await haus.tippe(...BED[st.ready[0]]); await p.waitForTimeout(250); await once('buh'); continue; }
    const free = st.rooms.map((l, i) => i).filter(i => st.rooms[i] > 0 && !st.occ[i] && !st.dirty[i]);
    let best = null; for (const g of st.q) for (const r of free) { const have = T_[r].filter((_, i) => st.rooms[r] >= [1, 3, 6][i]); const sc = g.w.filter(x => have.includes(x)).length / g.w.length; if (!best || sc > best.sc) best = { g, r, sc }; }
    if (best && (best.sc > 0 || st.q.length > 2)) {
      dragged++; await haus.ziehe([best.g.x, best.g.y - 70], BED[best.r], dragged === 1 || dragged === 6 ? () => shot('ziehen' + dragged) : null); await p.waitForTimeout(260);
      const after = await state(); if (after.occ[best.r]) assigned++; await once('im-zimmer'); continue;
    }
    const d = st.dirty.findIndex(Boolean); if (d >= 0) { await haus.tippe(BED[d][0] + (d % 2 ? -100 : 100), BED[d][1] + 60); await p.waitForTimeout(550); continue; }
    if (st.items.length) { await haus.tippe(st.items[0][0], st.items[0][1] - 24); await p.waitForTimeout(200); continue; }
    await p.waitForTimeout(150);
  }
  last = await state(); await shot('ende');
  // Karte, Menues und Album ansehen
  // Geschichten und Kapitel kommen, wann sie wollen: ab hier klickt die Seite sie selbst weg
  await p.evaluate(() => { setInterval(() => { for (const k of document.querySelectorAll('[role=button],button')) if (/^(Gute Besserung!|Hurra!|Juhu!|Umblättern|Alles klar!)$/.test(k.innerText.trim())) k.click(); }, 150); });
  for (let k = 0; k < 6 && !(await p.getByText('WAS DIESES ZIMMER').count()); k++) {
    await p.waitForTimeout(700);
    await haus.tippe(150, 1544); await p.waitForTimeout(600);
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
  await b.close(); srv.close();
})().catch(e => { console.error('FEHLER', e.message); process.exit(1); });
