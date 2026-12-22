// Kuechenszene (1200 x 800) um das WolfRig: Kessel, Feuer, Dampf, Blasen, Kerzenlicht.
const KitchenScene = (() => {
  const HOME = 775, FLOOR = 705, K = 0.62;
  const POT = { x: 335, y: 480, d: 330 }; // Kessel-Bild ist quadratisch
  const STEW = { x: POT.x + POT.d * 0.505, y: POT.y + POT.d * 0.3, rx: POT.d * 0.29, ry: POT.d * 0.062 };
  const AUTO = [['kochen', 6.1], ['probieren', 4.6], ['jubeln', 2.58], ['ruhe', 1.6], ['winken', 2.8], ['gehen', 6.5]];
  const { sin, cos, PI } = Math;

  class Scene {
    constructor(img) { this.img = img; this.time = 0; this.player = new WolfRig.Player('kochen'); this.cx = HOME; this.dir = -1; this.auto = true; this.ai = 0; this.at = 0; this.want = 'kochen'; this.bones = false; }
    choose(clip) { this.auto = clip === 'auto'; this.at = 0; if (this.auto) { this.ai = 0; clip = AUTO[0][0]; } this.want = clip; }
    step(dt) {
      this.time += dt;
      if (this.auto) {
        this.at += dt;
        if (this.at > AUTO[this.ai][1] && this.player.clip === this.want) { this.ai = (this.ai + 1) % AUTO.length; this.at = 0; this.want = AUTO[this.ai][0]; }
      }
      const p = this.player;
      if (p.clip === 'gehen') {
        const away = this.want !== 'gehen';
        if (away) this.dir = this.cx > HOME ? -1 : 1;
        this.cx += this.dir * 98 * dt;
        if (!away) { if (this.cx > 1000) this.dir = -1; if (this.cx < 740) this.dir = 1; }
        if (away && Math.abs(this.cx - HOME) < 4) { this.cx = HOME; p.play(this.want); }
      } else if (this.want !== p.clip) { if (this.want === 'gehen') this.dir = 1; p.play(this.want); }
      p.step(dt);
    }
    flame(c, x, y, h, ph) {
      const t = this.time * 7 + ph, H = h * (0.82 + 0.18 * sin(t) + 0.08 * sin(t * 2.3)), sw = 5 * sin(t * 0.8);
      for (const [f, col, out] of [[1, '#f2661b', 1], [0.68, '#ffa62b', 0], [0.38, '#ffe98a', 0]]) {
        const w = h * 0.34 * f, hh = H * f;
        c.beginPath(); c.moveTo(x + sw * f, y - hh);
        c.bezierCurveTo(x + w * 0.3, y - hh * 0.62, x + w, y - hh * 0.45, x + w * 0.8, y - hh * 0.12);
        c.quadraticCurveTo(x, y + h * 0.12, x - w * 0.8, y - hh * 0.12);
        c.bezierCurveTo(x - w, y - hh * 0.45, x - w * 0.15, y - hh * 0.5, x + sw * f, y - hh);
        c.closePath(); if (out) { c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = '#3a1020'; c.stroke(); }
        c.fillStyle = col; c.fill();
      }
    }
    glow(c, x, y, r, a, col = '255,150,50') {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    pot(c) {
      const t = this.time, y = POT.y + POT.d * 0.885;
      c.save(); c.globalAlpha = 0.4; c.fillStyle = '#1b0d22'; c.beginPath(); c.ellipse(STEW.x, y - 8, 150, 20, 0, 0, 7); c.fill(); c.restore();
      [-88, -40, 12, 58, 94].forEach((dx, i) => this.flame(c, STEW.x + dx, y - 14, 74 - Math.abs(dx) * 0.22, i * 1.7));
      c.drawImage(this.img.kessel, POT.x, POT.y, POT.d, POT.d);
      [-62, 2, 66].forEach((dx, i) => this.flame(c, STEW.x + dx, y - 5, 46, 4 + i * 2.1));
      for (let i = 0; i < 6; i++) { // Blasen steigen auf und platzen
        const u = (t * (0.7 + 0.13 * i) + i * 0.37) % 1, n = Math.floor(t * (0.7 + 0.13 * i) + i * 0.37);
        const a = (n * 2.4 + i * 1.9) % 6.28, bx = STEW.x + cos(a) * STEW.rx * 0.72, by = STEW.y + sin(a) * STEW.ry * 0.6;
        const r = (4 + (i % 3) * 3) * Math.min(1, u * 1.6);
        c.globalAlpha = u > 0.85 ? (1 - u) / 0.15 : 1;
        c.beginPath(); c.arc(bx, by, r, PI, 0); c.ellipse(bx, by, r, r * 0.35, 0, 0, PI);
        c.fillStyle = '#ffb02e'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#a63c10'; c.stroke();
        c.beginPath(); c.arc(bx - r * 0.3, by - r * 0.45, r * 0.22, 0, 7); c.fillStyle = '#fff1c0'; c.fill();
      }
      c.globalAlpha = 1;
    }
    steam(c) {
      for (let i = 0; i < 9; i++) {
        const u = (this.time * 0.17 + i / 9) % 1, x = STEW.x - 20 + sin(u * 5 + i * 2.1) * (18 + 40 * u) + ((i * 37) % 80) - 40;
        const r = 26 + 62 * u, y = STEW.y - 10 - u * 330;
        this.glow(c, x, y, r, 0.3 * sin(u * PI), '255,226,205');
      }
    }
    draw(c) {
      const t = this.time, pose = this.player.pose();
      const base = c.getTransform();
      c.drawImage(this.img.kueche, 0, 0, 1200, 800);
      const fl = 0.85 + 0.1 * sin(t * 9) + 0.05 * sin(t * 23);
      c.save(); c.globalCompositeOperation = 'lighter';
      [[58, 215], [403, 247], [822, 247]].forEach(([x, y], i) => this.glow(c, x, y, 120 + 10 * sin(t * 8 + i * 2), 0.2 + 0.05 * sin(t * 11 + i * 3)));
      this.glow(c, STEW.x, FLOOR + 40, 330, 0.3 * fl);
      c.restore();

      let potDone = false;
      const pot = () => { const m = c.getTransform(); c.setTransform(base); this.pot(c); c.setTransform(m); potDone = true; };
      const spoon = (drawSpoon, inStew) => {
        const m = c.getTransform(); c.save(); c.setTransform(base);
        c.beginPath(); c.rect(0, 0, 1200, STEW.y + 5); c.clip(); c.setTransform(m); drawSpoon(); c.restore();
      };
      if (this.player.clip === 'gehen') pose.flip = this.dir > 0 ? -1 : 1;
      c.save(); c.translate(this.cx, FLOOR); c.scale(K, K);
      WolfRig.draw(c, this.img.teile, pose, { bones: this.bones, beforeFrontArm: pot, spoon });
      c.restore();
      if (!potDone) pot();
      this.steam(c);
      c.save(); c.globalCompositeOperation = 'lighter'; this.glow(c, STEW.x, STEW.y + 60, 300, 0.13 * fl); c.restore();
      const v = c.createRadialGradient(600, 430, 380, 600, 430, 780);
      v.addColorStop(0, 'rgba(20,8,34,0)'); v.addColorStop(1, 'rgba(20,8,34,.55)');
      c.fillStyle = v; c.fillRect(0, 0, 1200, 800);
    }
  }
  return { Scene };
})();
