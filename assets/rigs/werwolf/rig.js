// Werwolf-Koch: Schnittfiguren-Rig (gemalte Teile + Knochen, Arme per IK).
// Reines JS ohne Abhaengigkeiten. draw() braucht nur einen 2D-Context;
// Koordinaten: Ursprung am Boden zwischen den Fuessen, y zeigt nach unten.
const WolfRig = (() => {
  // r = Ausschnitt im Teilebogen, p = Gelenk, e = Ende des Knochens (relativ zu r), s = Massstab
  const P = {
    neutral: { r: [38, 55, 457, 410], p: [248, 330], s: 0.94 },
    blink: { r: [551, 55, 457, 410], p: [248, 330], s: 0.94 },
    lachen: { r: [1070, 55, 457, 413], p: [248, 330], s: 0.94 },
    lecken: { r: [1575, 55, 456, 410], p: [248, 330], s: 0.94 },
    hut: { r: [86, 599, 370, 289], p: [167, 262], s: 0.8 },
    torso: { r: [564, 518, 494, 400], p: [235, 352], s: 0.9 },
    schwanz: { r: [1191, 590, 341, 323], p: [48, 222], s: 0.95 },
    loeffel: { r: [1758, 485, 159, 451], p: [46, 340], e: [98, 60], s: 0.78 },
    oberarm: { r: [132, 956, 225, 352], p: [150, 58], e: [126, 270], s: 0.7 },
    faust: { r: [685, 961, 219, 329], p: [128, 56], e: [88, 250], s: 0.74 },
    pfote: { r: [1201, 957, 234, 349], p: [92, 285], e: [118, 125], s: 0.74 },
    bein: { r: [1646, 960, 310, 337], p: [172, 62], e: [150, 325], s: 0.66 },
  };
  const len = (q) => Math.hypot(q.e[0] - q.p[0], q.e[1] - q.p[1]) * q.s;
  const L1 = len(P.oberarm);
  const L2 = len(P.faust);
  const SPOON = Math.atan2(P.loeffel.e[0] - P.loeffel.p[0], P.loeffel.p[1] - P.loeffel.e[1]); // Eigenneigung im Bild
  const sin = Math.sin, PI = Math.PI, abs = Math.abs;
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // Handziele relativ zur Schulter; l = zum Kessel (links im Bild), r = andere Hand
  const base = (t) => ({
    x: 0, hy: 0, lean: 0, sq: 0.012 * sin(t * 2.4), head: 0.02 * sin(t * 1.2), headY: 2 * sin(t * 2.4 - 0.5),
    hat: 0.02 * sin(t * 1.2 - 0.7), tail: 0.12 * sin(t * 2.2),
    bl: 1, br: -1, lx: -34, ly: 246 + 3 * sin(t * 2.4), rx: 40, ry: 246 + 3 * sin(t * 2.4),
    flx: 0, fly: 0, frx: 0, fry: 0, sh: 0, bx: -272, by: 196, turn: 0, free: 0, face: 'neutral', open: false, hold: false, flip: 1,
  });
  const blinkAt = (t) => (t % 3.7) < 0.13 || ((t % 7.4) > 1.9 && (t % 7.4) < 2.02);

  const CLIPS = {
    ruhe(t) { const p = base(t); if (blinkAt(t)) p.face = 'blink'; return p; },
    kochen(t) {
      const p = base(t), a = t * 3.1, c = Math.cos(a), z = sin(a);
      p.hold = true; p.bl = -1;
      // Hand kreist flach ueber dem Topf, der Loeffelkopf (bx, by) zieht groessere Kreise im Eintopf
      p.lx = -246 + 24 * Math.cos(a + 0.35); p.ly = -30 + 12 * sin(a + 0.35);
      p.bx = -272 + 62 * c; p.by = 196 + 13 * z;
      // Oberkoerper und Schulter arbeiten mit, der Kopf schaut dem Loeffel nach
      p.lean = -0.07 - 0.03 * Math.cos(a + 0.6); p.x = 6 * Math.cos(a + 0.6); p.sh = 5 * z;
      p.head = 0.01 - 0.03 * Math.cos(a - 0.3); p.hat = 0.035 * Math.cos(a - 1);
      p.tail = 0.14 * sin(a - 0.8); p.hy = 2 * z;
      p.rx = 26; p.ry = 196 + 3 * z; p.br = -0.72;
      if (blinkAt(t)) p.face = 'blink';
      return p;
    },
    probieren(t) {
      const u = t % 4.6, p = CLIPS.kochen(t), q = base(t);
      const lift = smooth(0.5, 1.0, u) * (1 - smooth(3.9, 4.4, u)); // erst senkrecht aus dem Topf
      const turn = smooth(0.9, 1.55, u) * (1 - smooth(3.35, 3.95, u)); // dann zum Mund drehen
      const yum = smooth(1.95, 2.2, u) * (1 - smooth(3.1, 3.35, u));
      for (const k of ['lean', 'x', 'head', 'hat', 'hy', 'sh', 'tail']) p[k] = mix(p[k], q[k], lift);
      p.lx = mix(mix(p.lx, -236, lift), -176, turn); p.ly = mix(mix(p.ly, -118, lift), 44, turn);
      // Loeffelrichtung: im Topf durch den Loeffelkopf bestimmt, danach frei gedreht
      p.turn = turn; p.free = lift;
      p.lx -= 34 * yum; p.ly += 52 * yum;
      p.head += 0.05 * yum * sin(t * 12) - 0.05 * turn; p.tail += 0.3 * yum * sin(t * 15);
      p.hy += -7 * yum * abs(sin(t * 7.5));
      p.face = yum > 0.3 ? 'lecken' : turn > 0.5 && u < 2.1 ? 'lachen' : p.face === 'blink' ? 'blink' : 'neutral';
      return p;
    },
    winken(t) {
      const p = base(t), w = sin(t * 9);
      p.open = true; p.face = 'lachen';
      p.rx = 150 + 34 * w; p.ry = -168 + 12 * abs(w); p.br = 1;
      p.lean = 0.03 * sin(t * 2.2); p.head = 0.06 + 0.04 * sin(t * 4.5); p.hat = 0.05 * sin(t * 4.5 - 0.8);
      p.tail = 0.3 * sin(t * 9 - 0.5);
      return p;
    },
    jubeln(t) {
      const p = base(t), T = 0.86, u = (t % T) / T;
      const air = u > 0.22 && u < 0.8 ? sin(((u - 0.22) / 0.58) * PI) : 0;
      const crouch = u <= 0.22 ? sin((u / 0.22) * PI) : u >= 0.8 ? sin(((u - 0.8) / 0.2) * PI) : 0;
      p.open = true; p.face = 'lachen';
      p.hy = 26 * crouch; p.jump = 92 * air; p.sq = 0.05 * air - 0.1 * crouch;
      p.bl = -1; p.br = 1; p.lx = -mix(150, 180, air); p.ly = mix(-70, -205, air); p.rx = mix(150, 180, air); p.ry = mix(-60, -200, air);
      p.flx = -10 * air; p.frx = 12 * air; p.fly = -10 * air; p.fry = -14 * air;
      p.head = 0.08 * sin(t * 7.3); p.hatY = -30 * smooth(0.45, 0.62, u) * (1 - smooth(0.74, 0.9, u));
      p.tail = 0.45 * sin(t * 14);
      return p;
    },
    gehen(t) {
      const p = base(t), a = t * 7.2, S = 34;
      p.flx = -S * Math.cos(a); p.fly = -34 * Math.max(0, sin(a));
      p.frx = S * Math.cos(a); p.fry = -34 * Math.max(0, -sin(a));
      p.hy = 5 - 11 * abs(sin(a)); p.lean = -0.05 + 0.04 * sin(a);
      p.lx = -60 + 62 * Math.cos(a); p.ly = 178; p.rx = 40 - 62 * Math.cos(a); p.ry = 182;
      p.head = -0.03 * sin(a - 0.6); p.hat = 0.06 * sin(a * 2 - 0.8) * 0.6; p.headY = 4 * abs(sin(a - 0.5));
      p.tail = 0.28 * sin(a - 0.7);
      if (blinkAt(t)) p.face = 'blink';
      return p;
    },
  };

  const lerpPose = (a, b, k) => {
    const o = { ...b };
    for (const key in b) if (typeof b[key] === 'number') o[key] = mix(a[key] ?? 0, b[key], k);
    for (const key in a) if (typeof a[key] === 'number' && !(key in b)) o[key] = mix(a[key], 0, k);
    o.flip = b.flip;
    return o;
  };

  // Zwei-Knochen-IK: liefert Ellbogen und (erreichbare) Hand
  function ik(sx, sy, hx, hy, bend) {
    let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || 1;
    const c = Math.min(L1 + L2 - 2, Math.max(abs(L1 - L2) + 14, d));
    dx *= c / d; dy *= c / d;
    const base = Math.atan2(dy, dx);
    // bend -1..1: Ellbogen wandert um die Achse Schulter-Hand
    const along = (L1 * L1 + c * c - L2 * L2) / (2 * c);
    const side = Math.sqrt(Math.max(0, L1 * L1 - along * along)) * bend;
    return { ex: sx + Math.cos(base) * along - sin(base) * side, ey: sy + sin(base) * along + Math.cos(base) * side, hx: sx + dx, hy: sy + dy };
  }

  function draw(ctx, img, pose, opt = {}) {
    const bones = [];
    const part = (n, x, y, rot = 0, sx = 1, sy = 1) => {
      const q = P[n];
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(q.s * sx, q.s * sy);
      ctx.drawImage(img, q.r[0], q.r[1], q.r[2], q.r[3], -q.p[0], -q.p[1], q.r[2], q.r[3]);
      ctx.restore();
    };
    const bone = (n, ax, ay, bx, by, mirror, L) => {
      const q = P[n], m = mirror ? -1 : 1;
      const own = Math.atan2(q.e[1] - q.p[1], (q.e[0] - q.p[0]) * m);
      // Schwingt der Arm nach vorn, wird er perspektivisch kuerzer
      const f = Math.min(1, Math.max(0.55, Math.hypot(bx - ax, by - ay) / L));
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(by - ay, bx - ax)); ctx.scale(f, 1); ctx.rotate(-own);
      part(n, 0, 0, 0, m, 1);
      ctx.restore();
      bones.push([ax, ay, bx, by]);
    };
    const jump = pose.jump || 0;
    ctx.save();
    ctx.scale(pose.flip, 1);
    // Bodenschatten
    ctx.save(); ctx.globalAlpha = 0.34 - jump * 0.0018; ctx.fillStyle = '#1b0d22';
    ctx.beginPath(); ctx.ellipse(0, 0, 215 - jump * 0.6, 30 - jump * 0.09, 0, 0, 7); ctx.fill(); ctx.restore();
    ctx.translate(pose.x, -jump);

    const hipY = -148 + pose.hy, lean = pose.lean;
    const sy = 1 + pose.sq, sx = 1 - pose.sq * 0.8, ts = P.torso.s;
    const co = Math.cos(lean), si = sin(lean);
    const T = (x, y) => { // Punkt im Torso-Ausschnitt -> Figur
      const u = (x - P.torso.p[0]) * ts * sx, v = (y - P.torso.p[1]) * ts * sy;
      return [u * co - v * si, hipY + u * si + v * co];
    };
    const tail = T(375, 300), sl = T(78, 136), sr = T(400, 134), neck = T(222, 62);

    part('schwanz', tail[0], tail[1], lean + pose.tail + 0.1);
    bones.push([tail[0], tail[1], tail[0] + 200 * Math.cos(pose.tail - 0.6), tail[1] + 200 * sin(pose.tail - 0.6)]);
    const legs = [[78, pose.frx, pose.fry], [-72, pose.flx, pose.fly]];
    for (const [hx, fx, fy] of legs) {
      // Fuss folgt dem Ziel, Bein kippt leicht mit
      const rot = -fx * 0.0045;
      part('bein', hx + fx * 0.45, hipY - 6 + fy - pose.hy * 0.8 + 6, rot);
      bones.push([hx + fx * 0.45, hipY + fy, hx + fx, hipY + fy + 146]);
    }
    part('torso', 0, hipY, lean, sx, sy);
    bones.push([0, hipY, neck[0], neck[1]]);

    sl[0] += pose.sh || 0;
    const lh = ik(sl[0], sl[1], sl[0] + pose.lx, sl[1] + pose.ly, pose.bl);
    const rh = ik(sr[0], sr[1], sr[0] + pose.rx, sr[1] + pose.ry, pose.br);
    const armR = () => {
      bone('oberarm', sr[0], sr[1], rh.ex, rh.ey, true, L1);
      bone(pose.open ? 'pfote' : 'faust', rh.ex, rh.ey, rh.hx, rh.hy, true, L2);
    };
    const upperL = () => bone('oberarm', sl[0], sl[1], lh.ex, lh.ey, false, L1);
    const lowerL = () => {
      if (pose.hold) {
        // Loeffel zeigt von der Hand zum Kopf im Eintopf; beim Probieren dreht er aussen herum zum Mund
        const stir = Math.atan2(sl[0] + pose.bx - lh.hx, -(sl[1] + pose.by - lh.hy));
        const down = stir < 0 ? stir + 2 * PI : stir;
        const rot = mix(mix(down, PI, pose.free), 0.92, pose.turn) - SPOON;
        const drawSpoon = () => part('loeffel', lh.hx, lh.hy, rot);
        if (opt.spoon) opt.spoon(drawSpoon, pose.free < 0.05); else drawSpoon();
      }
      bone(pose.open && pose.ly < 0 ? 'pfote' : 'faust', lh.ex, lh.ey, lh.hx, lh.hy, false, L2);
    };
    if (pose.hold && opt.beforeFrontArm) opt.beforeFrontArm();
    upperL();
    if (!pose.hold) lowerL();
    armR();
    const hr = lean * 0.4 + pose.head, hx = neck[0], hy = neck[1] + pose.headY;
    part(pose.face, hx, hy, hr);
    const hs = P[pose.face].s, ox = (-12) * hs, oy = -248 * hs + (pose.hatY || 0);
    const hatX = hx + ox * Math.cos(hr) - oy * sin(hr), hatY = hy + ox * sin(hr) + oy * Math.cos(hr);
    part('hut', hatX, hatY, hr + pose.hat + 0.02);
    bones.push([hx, hy, hatX, hatY], [hatX, hatY, hatX + 170 * sin(hr + pose.hat), hatY - 170]);
    if (pose.hold) lowerL();
    if (opt.probe) opt.probe({ sl, sr, lh, rh, head: [hx, hy - 120], neck });

    if (opt.bones) {
      ctx.lineCap = 'round';
      for (const pass of [['#1b0d22', 15], ['#ffd45e', 7]]) {
        ctx.strokeStyle = pass[0]; ctx.lineWidth = pass[1];
        for (const b of bones) { ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[2], b[3]); ctx.stroke(); }
      }
      for (const b of bones) {
        ctx.beginPath(); ctx.arc(b[0], b[1], 12, 0, 7); ctx.fillStyle = '#fff6dc'; ctx.fill();
        ctx.lineWidth = 5; ctx.strokeStyle = '#1b0d22'; ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Spielt Clips ab und blendet beim Wechsel weich ueber
  class Player {
    constructor(clip = 'ruhe') { this.clip = clip; this.t = 0; this.from = null; this.k = 1; }
    play(clip) { if (clip === this.clip) return; this.from = this.pose(); this.k = 0; this.clip = clip; this.t = 0; }
    step(dt) { this.t += dt; this.k = Math.min(1, this.k + dt / 0.28); }
    pose() {
      const p = CLIPS[this.clip](this.t);
      return this.from && this.k < 1 ? lerpPose(this.from, p, smooth(0, 1, this.k)) : p;
    }
  }
  return { PARTS: P, CLIPS, draw, Player };
})();
if (typeof module !== 'undefined') module.exports = WolfRig;
