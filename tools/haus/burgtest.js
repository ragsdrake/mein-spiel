/**
 * Prueft Burg Dracula: node tools/haus/burgtest.js <bildordner> <film|morgen|unfall|karte> [breite x hoehe]
 * film: alle Szenen. morgen: Ruine, Hahnenschrei, Vorhaenge, Sonne, fertige Burg. unfall: Schwarm und Knoblauch-Raetsel.
 * karte: gesperrt, freischalten, hin und zurueck, Logbuch, Speichern.
 */
const path = require('path'), { GELERNT, anfangen, hand, server, start } = require('./helfer');
const [out = '.', mode = 'morgen', size = '390x844'] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
const ok = {}, check = (k, v) => { ok[k] = v; };
const AREAS = ['kerker', 'rot', 'ahnen', 'loft', 'turmgemach', 'suite', 'blutmond', 'nachtfluegel', 'empfang', 'bar', 'haus'];
(async () => {
  const srv = server(process.env.WURZEL), { b: br, c, p, errors } = await start(W, H, { deviceScaleFactor: 1.5 });   // WURZEL=seite prueft die Einzeldatei
  await p.goto(srv.url());
  let n = 0; const shot = (name) => p.screenshot({ path: path.join(out, `burg-${mode}-${String(n++).padStart(2, '0')}-${name}.png`) });
  const set = (fn, arg) => p.evaluate(fn, arg), wait = (ms) => p.waitForTimeout(ms);
  const tapAt = hand(p, W, H).tippe;
  const stand = () => set(() => { const { useHotel, haus: h } = globalThis.__haus; const S = useHotel.getState(); return { ...S.haus, hausId: S.hausId, active: S.activeHotel, rooms: S.hotels[S.hausId].rooms, gems: S.gems, coins: S.coins, stats: S.stats, unfall: h.unfall && { ...h.unfall, tiere: h.unfall.tiere?.map(b => ({ ...b })) }, tag: h.tag && { ...h.tag, zu: [...h.tag.zu] }, gaeste: [...h.guests.values()].map(g => g.type) }; });
  await anfangen(p); await wait(500);
  await set(() => { globalThis.__haus.haus.unfallTimer = 1e9; });
  const vorschau = async () => { await p.getByLabel('Einstellungen').tap(); await wait(400); const k = p.getByText('Öffnen', { exact: true }); await k.scrollIntoViewIfNeeded(); await shot('vorschau'); await k.tap(); await wait(700); };
  const alleGelernt = (extra) => set(([e, alles]) => { const h = globalThis.__haus; h.haus.unfallTimer = 1e9; h.useHotel.getState().hausPatch(x => ({ kapitel: 99, level: 6, learned: { ...alles, ...(e?.vorhang ? { vorhang: 1 } : null) }, ...(e?.renov ? { renov: { ...x.renov, ...e.renov } } : null) })); if (e?.rooms) h.useHotel.setState(z => ({ coins: 5e6, hotels: { ...z.hotels, dracula: { ...z.hotels.dracula, rooms: e.rooms, barLevel: e.bar ?? 0, ...(e.staff ? { staff: e.staff } : null) } } })); }, [extra, GELERNT]);

  if (mode === 'film') {
    await vorschau(); const t0 = Date.now(); let k = 0;
    for (const ms of [2500, 6000, 9500, 14000, 18000, 21500, 24500, 27500, 31000, 35000, 38500, 42500]) { await wait(Math.max(0, ms - (Date.now() - t0))); await shot('s' + (++k)); }
    await p.getByText('Los geht').waitFor({ timeout: 12000 }); await wait(700); await shot('ende'); await p.getByText('Los geht').tap(); await p.getByText('Verstanden!').waitFor(); await wait(700); await shot('gruss'); await p.getByText('Verstanden!').tap(); await wait(2500); await shot('haus');
    const h = await stand(); check('burg', h.hausId === 'dracula' && h.active === 'dracula' && h.intro && h.rooms.join() === '1,0,0,0,0,0,0,0'); check('gaeste', h.gaeste.every(g => g === 'fledermaus') && h.gaeste.length > 0);
    check('klang', await set(() => globalThis.__haus.testStand()));
  }
  if (mode === 'morgen' || mode === 'unfall') { await vorschau(); await p.getByText('Überspringen').tap(); await p.getByText('Verstanden!').tap(); await wait(500); }
  if (mode === 'morgen') {
    await alleGelernt(); await wait(1200); await shot('ruine');
    await alleGelernt({ rooms: [3, 2, 1, 0, 0, 0, 0, 0], renov: { rot: 2, ahnen: 2, haus: 1 } }); await wait(900);
    await set(() => { globalThis.__haus.haus.tag.t = 0.1; }); await wait(900); await shot('hahn'); check('warnung', (await stand()).tag.phase === 'warnung');
    await wait(3500); check('hinweis', await set(() => globalThis.__haus.useHaus.getState().hint?.key)); await shot('hinweis');
    await tapAt(244, 1504); await wait(200); await shot('zieht'); await wait(500); check('einZu', (await stand()).tag.zu.join() === 'true,false,false,false,false,false,false,false');
    await tapAt(700, 1504); await wait(600); await shot('zweiZu');
    await set(() => { globalThis.__haus.haus.tag.t = 0.1; }); await wait(2800); await shot('sonne'); check('tag', (await stand()).tag.phase === 'tag');
    await set(() => { globalThis.__haus.haus.tag.t = 0.1; }); await wait(1500); await shot('nacht'); check('dunkel0', (await stand()).dunkel ?? 0);
    await alleGelernt({ vorhang: 1, rooms: [4, 4, 4, 4, 4, 4, 4, 4], bar: 2, staff: { reception: 1, cleaner: 1, bar: 1 }, renov: Object.fromEntries(AREAS.map(a => [a, 4])) }); await wait(1500); await shot('fertig'); await wait(9000); await shot('betrieb');
    await set(() => { globalThis.__haus.haus.tag.t = 0.1; globalThis.__haus.useHotel.getState().hausPatch({ stil: { 'rot-0': 'b', 'suite-0': 'c' } }); }); await wait(1300); await shot('ruft');
    const karten = async () => { for (const t of ['Gute Besserung!', 'Hurra!', 'Juhu!']) while (await p.getByText(t).count()) { await p.getByText(t).first().tap({ timeout: 2000 }).catch(() => {}); await wait(350); } };
    await karten(); const vor = await stand(); for (const [x, y] of [[350, 1504], [560, 1504], [560, 1204], [700, 1204], [360, 980], [700, 980], [360, 620], [460, 620]]) {
      const offen = async () => (await stand()).tag?.zu.filter(z => !z).length; const n = await offen();
      // geht genau jetzt eine Geschichte auf, trifft der Finger die Karte (die Uhr steht so lange): danach noch einmal
      for (let k = 0; k < 3 && (await offen()) === n; k++) { await tapAt(x, y); await wait(150); await karten(); }
    } check('zuNach', (await stand()).tag?.zu.join()); await wait(500); await shot('alleZu');
    await set(() => { globalThis.__haus.haus.tag.t = 0.1; }); await wait(500); await shot('dunkel'); await wait(2300); await shot('tagsueber'); const h = await stand(); check('alleZu', h.dunkel === 1 && h.stats.vorhang >= 8 && h.coins > vor.coins);
    await set(() => { globalThis.__haus.useHotel.getState().hausPatch({ energy: 999 }); }); await wait(200); await set(() => { globalThis.__haus.haus.tag.t = 0.1; }); await wait(4200); await karten(); await shot('hering'); await p.getByLabel('Großer Spuk bereit').tap({ force: true }); await wait(900); await shot('spuk'); await wait(1500); await karten();
    await p.getByLabel('Herrichten', { exact: true }).tap(); await wait(600); await shot('herrichten'); await p.touchscreen.tap(W / 2, 20); await wait(300); await p.getByLabel('Personal', { exact: true }).tap(); await wait(600); await shot('personal'); await p.touchscreen.tap(W / 2, 20); await wait(300); await p.getByLabel('Betrieb', { exact: true }).tap(); await wait(600); await shot('betriebsblatt');
  }
  const best = () => set(() => { const { b, moves, w: bw } = globalThis.__haus.raetsel; const m = moves(b).map(([i, j]) => ({ i, j, v: ((b.steine[i].kind || b.steine[j].kind) ? 3 : 0) + (b.ziele[b.steine[i].art] > 0) + (b.ziele[b.steine[j].art] > 0) + [i, j].some(q => [q - 1, q + 1, q - bw, q + bw].some(z => b.knob[z])) * 4 + Math.floor(i / bw) / 10 })); m.sort((x, y) => y.v - x.v); return { m: m[0], left: b.zuege, ziele: b.ziele, knob: b.knob.filter(Boolean).length, done: Object.values(b.ziele).every(z => z <= 0) }; });
  if (mode === 'unfall') {
    await alleGelernt({ vorhang: 1, rooms: [3, 2, 2, 0, 0, 0, 0, 0], bar: 1, renov: { rot: 2, ahnen: 2, bar: 2, haus: 1 } }); await wait(4000);
    check('schwarmStart', await set(() => globalThis.__haus.starteUnfall('schwarm'))); await wait(900); await shot('schwarm');
    for (let i = 0; i < 40; i++) { const u = (await stand()).unfall; if (!u) break; const b = u.tiere[0]; await tapAt(b.x, b.y - 30); if (u.tiere.length === 4) { await wait(100); await shot('gefangen'); } await wait(90); }
    check('schwarm', !(await stand()).unfall); await shot('ruhe');
    check('knoblauchStart', await set(() => globalThis.__haus.starteUnfall('knoblauch'))); await wait(1700); await shot('gestank');
    await tapAt(290, 1864); await p.getByLabel('Rätselbrett').waitFor(); await wait(900); await shot('brett');
    const r = await p.getByLabel('Rätselbrett').boundingBox(), bw = await set(() => globalThis.__haus.raetsel.w), kk = r.width / bw, at = (i) => ({ x: r.x + (i % bw + 0.5) * kk, y: r.y + (Math.floor(i / bw) + 0.5) * kk });
    const cdp = await c.newCDPSession(p); let mehr = 0, vor = 99;
    for (let q = 0; q < 40; q++) {
      const { m, done, left, knob } = await best(); if (knob > vor) { mehr++; if (mehr === 1) await shot('waechst'); } vor = knob; if (done || !m) break;
      if (left <= 1) await set(() => { globalThis.__haus.raetsel.b.zuege += 6; });
      const a = at(m.i), z = at(m.j);
      if (m.i === m.j) await p.touchscreen.tap(a.x, a.y); else {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] }); for (let i = 1; i <= 5; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + (z.x - a.x) * i / 5, y: a.y + (z.y - a.y) * i / 5 }] }); await wait(14); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
      if (q === 1) { await wait(330); await shot('zug'); }
      await wait(60); await p.waitForFunction(() => !globalThis.__haus.raetsel.busy.current, null, { timeout: 9000 }).catch(() => {}); await wait(60);
    }
    check('gewachsen', mehr); await p.getByText('Frische Luft!').waitFor({ timeout: 15000 }); await wait(600); await shot('sieg'); await p.getByText('Zur Burg').tap(); await wait(800); await shot('danach');
    const h = await stand(); check('knoblauch', !h.unfall && h.level === 6 && h.stats.unfall === 2);
    // jedes Level der Burg einmal zeichnen
    for (const l of [0, 4, 9, 15]) { await set((x) => globalThis.__haus.useHotel.getState().hausPatch({ level: x }), l); await p.getByLabel(`Rätsel ${l + 1} spielen`).tap({ force: true }); await p.getByLabel('Rätselbrett').waitFor(); await wait(700); await shot(`level${l + 1}`); await p.getByLabel('Zurück ins Hotel').tap(); await wait(400); }
  }
  if (mode === 'karte') {
    await set((learned) => globalThis.__haus.useHotel.getState().hausPatch(x => ({ level: 6, kapitel: 3, learned: { ...learned, start_dracula: 0 }, renov: { ...x.renov, gruft2: 2 }, met: { gespenst: 9 } })), GELERNT); await wait(600);
    const karte = async () => { await p.getByLabel(/Karte der Nachtwelt/).tap(); await wait(900); };
    await karte(); await p.getByText('Zur Burg reisen').waitFor({ state: 'detached' }); await p.getByText('Burg Dracula').scrollIntoViewIfNeeded(); await shot('gesperrt');
    await set(() => { const h = globalThis.__haus.useHotel; h.getState().hausPatch({ kapitel: 6 }); h.setState(z => ({ coins: 50000, hotels: { ...z.hotels, nachtruh: { ...z.hotels.nachtruh, totalEarned: 60000 } } })); }); await wait(500); await shot('offen');
    await p.getByText('Zur Burg reisen').tap(); await wait(900); check('film', await p.getByText('Überspringen').count() === 1); await p.getByText('Überspringen').tap(); await p.getByText('Verstanden!').tap(); await wait(1200); await shot('burg');
    let h = await stand(); check('gekauft', h.coins < 11000 && h.hausId === 'dracula' && h.level === 0 && h.kapitel === 0 && h.met.gespenst === 9);
    await p.getByLabel(/^Kapitel 1/).tap(); await wait(300); await shot('kapitel'); await p.getByLabel(/^Kapitel 1/).tap();
    await p.getByLabel('Aufträge', { exact: true }).tap(); await wait(600); await shot('auftraege'); await p.touchscreen.tap(W / 2, 20); await wait(400);
    while (await p.getByText('Super', { exact: false }).count()) { await p.getByText('Super', { exact: false }).first().tap().catch(() => {}); await wait(300); }
    await p.getByLabel('Logbuch', { exact: true }).tap(); await wait(1200); await shot('logbuch'); await p.getByText('Ganoven', { exact: true }).tap(); await wait(800); await shot('ganoven'); await p.getByLabel('Logbuch schließen').tap(); await wait(400);
    await set(() => globalThis.__haus.useHotel.getState().hausPatch({ level: 2, licht: 5 }));
    await karte(); await shot('karteBurg'); await p.getByLabel('Hotel Sonnenschein ansehen').tap(); await wait(900); await shot('drueben'); await p.getByLabel('Zurück ins Hotel').tap(); await wait(600);
    await p.getByLabel('Spukhotel Nachtruh öffnen').tap(); await wait(1500); await shot('nachtruh'); h = await stand(); check('zurueck', h.hausId === 'nachtruh' && h.level === 6 && h.renov.gruft2 === 2 && h.licht === 5 && h.tag === null);
    await karte(); await p.getByLabel('Burg Dracula öffnen').tap(); await wait(1500); h = await stand(); check('wieder', h.hausId === 'dracula' && h.level === 2 && h.renov.kerker === 3 && h.renov.gruft2 === undefined);
    await wait(800); await p.reload(); await wait(2500); h = await stand(); check('gespeichert', h.hausId === 'dracula' && h.level === 2 && Boolean(h.tag)); await shot('neugeladen');
  }
  console.log(JSON.stringify({ teil: mode, ...ok, fehler: [...new Set(errors)].slice(0, 5) }));
  await br.close(); srv.close();
})().catch(e => { console.error('FEHLER', mode, JSON.stringify(ok), e.message.slice(0, 500)); process.exit(1); });
