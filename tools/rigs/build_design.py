"""Baut aus rig.js + scene.js die Claude-Design-Seiten. Aufruf: build_design.py <zielordner>"""
import json, pathlib, sys
SRC = pathlib.Path(__file__).resolve().parents[2] / 'assets/rigs/werwolf'
OUT = pathlib.Path(sys.argv[1]) / 'project'
OUT.mkdir(parents=True, exist_ok=True)
TEILE, KUECHE, KESSEL = ('/_blob/70b7058237fc11bf188fe71747d6b1a1', '/_blob/38f11765c2ae5cff135f55e748a1bcc1', '/_blob/75fd4af20f4a2d53920a2724aa237583')
HEAD = '''<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>%s</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&display=swap">
<style>
body{margin:0}
a{color:#ffb84d}a:hover{color:#ffe0a3}
</style>
</helmet>
'''
FONT = "font-family: 'Baloo 2', 'Trebuchet MS', sans-serif"
main = HEAD % 'Werwolf-Koch in Bewegung' + f'''<div style="width: 1200px; height: 960px; box-sizing: border-box; background: #1d1230; color: #fff3dc; {FONT}; display: flex; flex-direction: column">
<canvas ref="{{{{ canvas }}}}" width="2400" height="1600" role="img" aria-label="Der Werwolf-Koch bewegt sich in der Hotelküche neben einem Kessel" style="width: 1200px; height: 800px; display: block; background: #33203f"></canvas>
<div style="display: none">
<img ref="{{{{ teile }}}}" src="{TEILE}" alt="">
<img ref="{{{{ kueche }}}}" src="{KUECHE}" alt="">
<img ref="{{{{ kessel }}}}" src="{KESSEL}" alt="">
</div>
<div style="flex-grow: 1; padding: 0 32px; display: flex; align-items: center; justify-content: space-between; gap: 24px">
<h1 style="margin: 0; font-size: 34px; line-height: 1.05; font-weight: 800; width: 150px">Werwolf-Koch</h1>
<div style="display: flex; gap: 10px">
<sc-for list="{{{{ clips }}}}" as="clip" hint-placeholder-count="7">
<button type="button" onClick="{{{{ clip.pick }}}}" aria-pressed="{{{{ clip.on }}}}" style="font: inherit; font-size: 20px; font-weight: 800; height: 56px; padding: 0 16px; border-radius: 16px; border: 3px solid #120a1f; cursor: pointer; background: {{{{ clip.bg }}}}; color: {{{{ clip.fg }}}}">{{{{ clip.label }}}}</button>
</sc-for>
</div>
<button type="button" onClick="{{{{ toggleBones }}}}" aria-pressed="{{{{ bones }}}}" style="font: inherit; font-size: 20px; font-weight: 800; height: 56px; padding: 0 16px; border-radius: 16px; border: 3px solid #ffd45e; cursor: pointer; background: {{{{ boneBg }}}}; color: {{{{ boneFg }}}}">Skelett</button>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1200,"height":960}}}}'>
''' + (SRC / 'rig.js').read_text().split('if (typeof module')[0] + (SRC / 'scene.js').read_text() + '''
const LABELS = [['auto', 'Alles'], ['ruhe', 'Ruhe'], ['kochen', 'Kochen'], ['probieren', 'Probieren'], ['winken', 'Winken'], ['jubeln', 'Jubeln'], ['gehen', 'Gehen']];
const STILL = { auto: 1.2, ruhe: 1, kochen: 1.2, probieren: 2.5, winken: 1.1, jubeln: 1.28, gehen: 0.4 };
class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = { clip: 'auto', bones: false };
    this.canvas = { current: null }; this.teile = { current: null }; this.kueche = { current: null }; this.kessel = { current: null };
  }
  componentDidMount() {
    this.alive = true;
    this.calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.onCalm = () => { this.still(); this.run(); };
    this.calm.addEventListener('change', this.onCalm);
    this.wait();
  }
  componentWillUnmount() { this.alive = false; cancelAnimationFrame(this.raf); clearTimeout(this.timer); this.calm.removeEventListener('change', this.onCalm); }
  wait() {
    const im = { teile: this.teile.current, kueche: this.kueche.current, kessel: this.kessel.current };
    const ok = this.canvas.current && Object.values(im).every((i) => i && i.complete && i.naturalWidth);
    if (!this.alive) return;
    if (!ok) { this.timer = setTimeout(() => this.wait(), 80); return; }
    this.scene = new KitchenScene.Scene(im);
    this.still(); this.run();
  }
  still() { // Eine feste Pose zeichnen (auch bei reduzierter Bewegung)
    if (!this.scene) return;
    const { clip } = this.state;
    if (this.calm.matches) {
      const s = new KitchenScene.Scene(this.scene.img); s.choose(clip);
      for (let t = 0; t < STILL[clip]; t += 1 / 60) s.step(1 / 60);
      this.scene = s;
    }
    this.scene.bones = this.state.bones;
    this.paint();
  }
  paint() {
    const c = this.canvas.current && this.canvas.current.getContext('2d');
    if (!c) return;
    c.setTransform(2, 0, 0, 2, 0, 0); this.scene.draw(c);
  }
  run() {
    cancelAnimationFrame(this.raf);
    if (this.calm.matches || !this.scene) return;
    let last = performance.now();
    const tick = (now) => {
      if (!this.alive) return;
      this.scene.step(Math.min(0.05, Math.max(0, (now - last) / 1000))); last = now;
      this.paint(); this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  componentDidUpdate(_, prev) {
    if (!this.scene) return;
    if (prev && prev.clip !== this.state.clip) this.scene.choose(this.state.clip);
    this.scene.bones = this.state.bones;
    if (this.calm.matches) this.still();
  }
  renderVals() {
    const { clip, bones } = this.state;
    return {
      canvas: this.canvas, teile: this.teile, kueche: this.kueche, kessel: this.kessel, bones,
      boneBg: bones ? '#ffd45e' : '#1d1230', boneFg: bones ? '#1d1230' : '#ffd45e',
      toggleBones: () => this.setState({ bones: !this.state.bones }),
      clips: LABELS.map(([id, label]) => ({
        label, on: clip === id, bg: clip === id ? '#ff9a2e' : '#4a3166', fg: clip === id ? '#24102e' : '#fff3dc',
        pick: () => this.setState({ clip: id }),
      })),
    };
  }
}
</script>
</body>
</html>
'''
(OUT / 'Main.dc.html').write_text(main)
parts = HEAD % 'Teile des Werwolf-Kochs' + f'''<div style="width: 1200px; height: 960px; box-sizing: border-box; padding: 40px 44px 36px; background: #57406b; color: #fff3dc; {FONT}; display: flex; flex-direction: column; justify-content: space-between">
<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 32px">
<h1 style="margin: 0; font-size: 44px; line-height: 1.1; font-weight: 800">Die Einzelteile</h1>
<p style="margin: 0; font-size: 24px; line-height: 1.3; font-weight: 600">Vier Gesichter, zwei Hände und alles, was sich einzeln bewegt</p>
</div>
<img src="{TEILE}" alt="Gemalte Einzelteile: vier Köpfe, Kochmütze, Körper, Schwanz, Löffel, Oberarm, Faust, offene Pfote und Bein" style="width: 1112px; height: 738px; object-fit: contain; display: block">
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1200,"height":960}}}}'>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
(OUT / 'Teile.dc.html').write_text(parts)
(OUT / 'canvas.json').write_text(json.dumps({
    'v': 3, 'createdOnFiles': {'v': 1, 'at': '2026-12-22T22:30:00Z'}, 'title': 'Spukhotel Figuren', 'launch': {'view': 'canvas'}, 'pages': [],
    'boards': {'Main.dc.html': {'x': 0, 'y': 0, 'w': 1200, 'h': 960, 'title': 'Werwolf-Koch', 'is_interactive': True},
               'Teile.dc.html': {'x': 1280, 'y': 0, 'w': 1200, 'h': 960, 'title': 'Einzelteile'}},
    'order': ['Main.dc.html', 'Teile.dc.html'], 'notes': {}, 'designSystems': []}, ensure_ascii=False))
