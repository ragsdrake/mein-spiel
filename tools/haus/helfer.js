/** Gemeinsames fuer die Spieltests: kleiner Server, Browser und Umrechnung von Hausbild in Bildschirm. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };

/** Liefert den Export aus und gibt die Adresse zurueck. */
exports.server = (ordner = 'dist-haus') => {
  const root = path.resolve(__dirname, '../..', ordner);
  const s = http.createServer((q, r) => {
    let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, 'index.html');
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  return { url: () => `http://localhost:${s.address().port}/#test`, close: () => s.close() };
};
exports.start = async (W, H, opt = {}) => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, ...opt });
  const p = await c.newPage(); p.setDefaultTimeout(9000); const errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  return { b, c, p, errors };
};
/** Bedient das Haus: Punkte sind Pixel im Hausbild; es wird hingeschoben, was nicht zu sehen ist. */
exports.hand = (p, W, H) => {
  const w = Math.min(W, H * 0.62), OBEN = 185, UNTEN = 95; let cdp;
  const sicht = () => p.evaluate(() => ({ ...globalThis.__haus.sicht }));
  const px = async (x, y) => { const v = await sicht(); return { x: (W - w) / 2 + v.left + x * v.s, y: v.top + v.y + y * v.s }; };
  const zeige = async (x, y) => {
    for (let i = 0, y0; i < 20 && y0 !== (y0 = Math.round((await sicht()).y)); i++) await p.waitForTimeout(60);   // rollt das Haus noch von selbst?
    let q = await px(x, y);
    const unterKachel = q.x > (W + w) / 2 - 110 && q.y > H - UNTEN - 110;   // dort liegt der Raetsel-Knopf ueber dem Haus
    if (q.y < OBEN || q.y > H - UNTEN || unterKachel) { await p.evaluate((d) => globalThis.__haus.sicht.rolle(globalThis.__haus.sicht.y + d), H * 0.5 - q.y); await p.waitForTimeout(80); q = await px(x, y); }
    return q;
  };
  const touch = async (type, q) => { cdp ??= await p.context().newCDPSession(p); await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [q] : [] }); };
  const wische = async (a, z, schritte = 10) => {
    await touch('touchStart', a);
    for (let i = 1; i <= schritte; i++) { await touch('touchMove', { x: a.x + (z.x - a.x) * i / schritte, y: a.y + (z.y - a.y) * i / schritte }); await p.waitForTimeout(14); }
  };
  return {
    sicht, px, zeige, touch, wische,
    tippe: async (x, y) => { const q = await zeige(x, y); await p.touchscreen.tap(q.x, q.y); },
    los: () => touch('touchEnd'),
    /** Gast greifen und ins Zimmer ziehen; liegt es zu hoch, am oberen Rand warten, bis das Haus nachgerueckt ist. */
    ziehe: async (von, nach, halt) => {
      const a = await zeige(...von); let z = await px(...nach);
      if (z.y < OBEN) { await wische(a, { x: z.x, y: 130 }); for (let i = 0; i < 60 && (z = await px(...nach)).y < OBEN + 15; i++) await p.waitForTimeout(50); await touch('touchMove', { x: z.x, y: z.y }); } else await wische(a, z);
      if (halt) await halt();
      z = await px(...nach); await touch('touchMove', z); await touch('touchEnd');
    },
  };
};
/** Titelkarte und Begruessung wegtippen; neu = true laesst die Anleitung an. */
exports.anfangen = async (p, neu = false) => {
  await p.getByText('Ohne Film spielen').waitFor(); await p.waitForTimeout(500); await p.getByText('Ohne Film spielen').tap();
  await p.getByText(neu ? 'Zeig mir, wie es geht' : 'Ich kenne das schon').tap(); await p.waitForTimeout(300);
};
/** Alles schon erklaert, fuer Tests, die spaeter im Spiel anfangen. */
exports.GELERNT = Object.fromEntries(['ziehen', 'buh', 'putzen', 'bar', 'ausbau', 'spuk', 'raetsel', 'auftrag', 'ende', 'start_nachtruh', 'start_dracula'].map(k => [k, 1]));
/** Reihenfolge der Zimmer wie in game/haus/data.js: Eigenschaften und Betten. */
exports.ZIMMER = {
  T: [['dunkel', 'still', 'spinnen'], ['feucht', 'spinnen', 'dunkel'], ['mond', 'prunk', 'still'], ['spinnen', 'dunkel', 'prunk'], ['still', 'mond', 'feucht'], ['prunk', 'still', 'mond'], ['still', 'spinnen', 'dunkel'], ['feucht', 'mond', 'prunk']],
  BED: [[272, 1534], [798, 1534], [380, 1254], [832, 1254], [862, 640], [334, 640], [270, 1008], [808, 1006]],
};
