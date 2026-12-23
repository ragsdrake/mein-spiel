/**
 * Everything that flies, flashes and shakes around the puzzle board. Each
 * effect is one component with one clock (0 → 1); its pieces only read it, so
 * a big chain costs few animations. Pieces are capped (MAX) for older phones.
 */

import { memo, useEffect, useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  Easing, FadeOut, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { FILM } from '../haus/bilder';
import { STEINE } from '../../assets/haus/raetsel';
import Txt from '../hud/Txt';

export const FARBE = {
  kuerbis: '#ff8a1e', geist: '#7db8ff', trank: '#4be35a', mond: '#ffd23c', fledermaus: '#a45bff', pilz: '#ff4a5a',
  kiste: '#b06a2c', netz: '#e8e8ff', knoblauch: '#e6f0a0', besen: '#ffe08a', kessel: '#ff7a1e', kugel: '#e6a6ff',
};
const MAX = 42;
const rnd = (a, b) => a + Math.random() * (b - a);
const useClock = (ms, easing = Easing.out(Easing.quad), delay = 0) => {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withDelay(delay, withTiming(1, { duration: ms, easing })); }, [k, ms, easing, delay]);
  return k;
};

const Piece = memo(function Piece({ p, k }) {
  const style = useAnimatedStyle(() => {
    const t = k.value;
    return {
      opacity: t <= 0 ? 0 : t > 0.6 ? (1 - t) / 0.4 : 1,
      transform: [{ translateX: p.x + p.vx * t }, { translateY: p.y + p.vy * t + p.g * t * t }, { rotate: `${p.r * t}deg` }, { scale: p.s * (1 - t * 0.5) }],
    };
  });
  return <Animated.View style={[styles.piece, { width: p.w, height: p.h, borderRadius: p.round, backgroundColor: p.color }, style]} />;
});

/** Shards of burst stones. spots: [{ x, y, color }] in pixels. */
export const Splitter = memo(function Splitter({ spots, cell, strong = 1 }) {
  const k = useClock(620, Easing.out(Easing.cubic));
  const pieces = useMemo(() => {
    const each = Math.max(1, Math.min(6, Math.floor(MAX / Math.max(1, spots.length))));
    return spots.slice(0, MAX).flatMap(({ x, y, color }) => Array.from({ length: each }, (_, i) => {
      const a = (i / each) * Math.PI * 2 + rnd(-0.5, 0.5), v = cell * rnd(0.7, 1.7) * strong, sharp = i % 2 === 0;
      return { x: x - 4, y: y - 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - cell * 0.6, g: cell * 1.5, r: rnd(-420, 420), s: rnd(0.8, 1.5), w: sharp ? 11 : 7, h: 7, round: sharp ? 2 : 6, color: i % 3 === 2 ? '#fff' : color };
    }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- thrown once
  return pieces.map((p, i) => <Piece key={i} p={p} k={k} />);
});

/** Broom sweep: a beam with the broom racing along. */
export function Strahl({ reihe, at, from, w, h, cell }) {
  const k = useClock(420, Easing.out(Easing.cubic));
  const long = (reihe ? w : h) * cell, mid = (from + 0.5) * cell;
  const beam = useAnimatedStyle(() => ({ opacity: 1 - k.value * k.value, transform: reihe ? [{ scaleX: 0.1 + k.value * 0.9 }, { scaleY: 1.3 - k.value }] : [{ scaleY: 0.1 + k.value * 0.9 }, { scaleX: 1.3 - k.value }] }));
  const box = reihe ? { left: 0, top: at * cell + cell * 0.12, width: long, height: cell * 0.76 } : { top: 0, left: at * cell + cell * 0.12, height: long, width: cell * 0.76 };
  const core = reihe ? { left: 0, right: 0, top: '32%', height: '36%' } : { top: 0, bottom: 0, left: '32%', width: '36%' };
  const run = useAnimatedStyle(() => ({ opacity: 1 - k.value * 0.6, transform: reihe ? [{ translateX: (long - mid) * k.value }] : [{ translateY: (long - mid) * k.value }, { rotate: '90deg' }] }));
  const back = useAnimatedStyle(() => ({ opacity: 1 - k.value * 0.6, transform: reihe ? [{ translateX: -mid * k.value }, { scaleX: -1 }] : [{ translateY: -mid * k.value }, { rotate: '-90deg' }] }));
  const start = reihe ? { left: mid - cell / 2, top: at * cell } : { left: at * cell, top: mid - cell / 2 };
  return (
    <>
      <Animated.View style={[styles.fx, styles.beam, box, beam]}><View style={[styles.core, core]} /></Animated.View>
      {[run, back].map((st, i) => <Animated.View key={i} style={[styles.fx, start, st]}><Image source={STEINE.besen} style={{ width: cell, height: cell }} fadeDuration={0} /></Animated.View>)}
    </>
  );
}

/** Cauldron blast: flash, two rings. */
export function Knall({ x, y, r }) {
  const k = useClock(520, Easing.out(Easing.cubic));
  const ring = useAnimatedStyle(() => ({ opacity: 1 - k.value, transform: [{ scale: 0.15 + k.value }] }));
  const slow = useAnimatedStyle(() => { const t = Math.max(0, k.value * 1.3 - 0.3); return { opacity: t ? 0.8 * (1 - t) : 0, transform: [{ scale: 0.1 + t * 1.25 }] }; });
  const flash = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - k.value * 2), transform: [{ scale: 0.6 + k.value * 1.4 }] }));
  const box = { left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: r };
  return (
    <>
      <Animated.Image source={FILM.schein} style={[styles.fx, { left: x - r * 1.5, top: y - r * 1.5, width: 3 * r, height: 3 * r }, flash]} />
      <Animated.View style={[styles.fx, styles.ring, box, ring]} />
      <Animated.View style={[styles.fx, styles.ring2, box, slow]} />
    </>
  );
}

function Bolt({ a, b, k, i }) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), rot = Math.atan2(dy, dx);
  const style = useAnimatedStyle(() => ({ opacity: k.value > 0.05 && k.value < 0.95 ? (Math.floor(k.value * 14 + i) % 3 ? 1 : 0.35) : 0, transform: [{ translateX: (a.x + b.x) / 2 - len / 2 }, { translateY: (a.y + b.y) / 2 - 3 }, { rotate: `${rot}rad` }, { scaleX: Math.min(1, k.value * 4) }] }));
  return <Animated.View style={[styles.fx, styles.bolt, { left: 0, top: 0, width: len }, style]} />;
}
/** Crystal ball: lightning to every stone it takes. */
export function Blitze({ from, to, cell }) {
  const k = useClock(430, Easing.linear);
  const glow = useAnimatedStyle(() => ({ opacity: 1 - k.value, transform: [{ scale: 0.6 + k.value }] }));
  return (
    <>
      {to.slice(0, 14).map((b, i) => <Bolt key={i} i={i} a={from} b={b} k={k} />)}
      <Animated.Image source={FILM.schein} style={[styles.fx, { left: from.x - cell * 1.5, top: from.y - cell * 1.5, width: cell * 3, height: cell * 3, tintColor: '#e6a6ff' }, glow]} />
    </>
  );
}

/** "+240" that rises from the stones; grows with the chain. */
export function Punkte({ x, y, n, round }) {
  const k = useClock(850);
  const style = useAnimatedStyle(() => ({ opacity: k.value > 0.65 ? (1 - k.value) / 0.35 : 1, transform: [{ translateY: -44 * k.value }, { scale: Math.min(1, 0.4 + k.value * 5) }] }));
  return <Animated.View style={[styles.points, { left: x - 60, top: y - 18 }, style]}><Txt size={Math.min(34, 18 + round * 4)} color={['#fff', '#ffe08a', '#ffb347', '#ff7ad9', '#8dffe4'][Math.min(4, round - 1)]}>+{n}</Txt></Animated.View>;
}

/** Collected stones fly in a curve to their counter above the board. */
export const Sammelflug = memo(function Sammelflug({ stones, cell }) {
  return stones.map((s, i) => <Flieger key={i} s={s} i={i} cell={cell} />);
});
export const FLUG = 560;
function Flieger({ s, i, cell }) {
  const k = useClock(FLUG, Easing.in(Easing.quad), i * 45);
  const bend = useMemo(() => rnd(-70, 70), []);
  const style = useAnimatedStyle(() => {
    const t = k.value, u = Math.sin(t * Math.PI);
    return { opacity: t >= 1 || t <= 0 ? 0 : 1, transform: [{ translateX: s.x + (s.tx - s.x) * t + bend * u - cell / 2 }, { translateY: s.y + (s.ty - s.y) * t - 24 * u - cell / 2 }, { rotate: `${bend * 3 * t}deg` }, { scale: 1.15 - 0.55 * t }] };
  });
  return <Animated.Image source={STEINE[s.goal]} style={[styles.fx, { width: cell, height: cell, left: 0, top: 0 }, style]} />;
}

/** Paper and coins over the whole screen for a win. */
export const Konfetti = memo(function Konfetti({ width, height, coins = false }) {
  const k = useClock(2600, Easing.linear);
  const pieces = useMemo(() => Array.from({ length: 38 }, (_, i) => {
    const left = i % 2, gold = coins && i % 3 === 0;
    return { x: left ? -10 : width + 10, y: height * 0.62, vx: (left ? 1 : -1) * rnd(0.1, 1) * width, vy: -rnd(0.75, 1.5) * height, g: height * 1.7, r: rnd(-1400, 1400), s: rnd(0.8, 1.4), w: gold ? 15 : 9, h: 15, round: gold ? 8 : 2, color: gold ? '#ffc94a' : ['#ff8a1e', '#a45bff', '#4be35a', '#ff4a8a', '#8dffe4'][i % 5] };
  }), []); // eslint-disable-line react-hooks/exhaustive-deps -- thrown once
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.top]}>{pieces.map((p, i) => <Piece key={i} p={p} k={k} />)}</View>;
});

/** Behind the board: slow embers, and lightning when a chain gets long. */
export const Hintergrund = memo(function Hintergrund({ width, height, blitz }) {
  const flash = useSharedValue(0);
  useEffect(() => { if (blitz) flash.value = withSequence(withTiming(0.75, { duration: 45 }), withTiming(0.15, { duration: 70 }), withTiming(0.6, { duration: 45 }), withTiming(0, { duration: 420 })); }, [blitz, flash]);
  const style = useAnimatedStyle(() => ({ opacity: flash.value }));
  const embers = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ x: rnd(0, width), s: rnd(8, 20), ms: rnd(7000, 13000), delay: i * 900, color: ['#8dffe4', '#ffb347', '#c79bff'][i % 3] })), []); // eslint-disable-line react-hooks/exhaustive-deps -- fixed set
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {embers.map((e, i) => <Glut key={i} e={e} height={height} />)}
      <Animated.View style={[StyleSheet.absoluteFill, styles.flash, style]} />
    </View>
  );
});
function Glut({ e, height }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withDelay(e.delay, withRepeat(withTiming(1, { duration: e.ms, easing: Easing.linear }), -1)); }, [k, e]);
  const style = useAnimatedStyle(() => ({ opacity: Math.sin(k.value * Math.PI) * 0.8, transform: [{ translateY: height * (1 - k.value) }, { translateX: e.x + Math.sin(k.value * 9 + e.x) * 22 }] }));
  return <Animated.Image source={FILM.schein} style={[styles.fx, { left: 0, top: 0, width: e.s * 2, height: e.s * 2, tintColor: e.color }, style]} />;
}

/** The word of praise over the board. */
export function Jubel({ word, size, color = '#ffe08a' }) {
  const k = useSharedValue(0), spin = useClock(900, Easing.linear);
  useEffect(() => { k.value = withSequence(withTiming(1.25, { duration: 150, easing: Easing.out(Easing.quad) }), withTiming(0.95, { duration: 90 }), withTiming(1, { duration: 90 })); }, [k]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: k.value }, { rotate: `${-5 + 3 * k.value}deg` }] }));
  const rays = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - spin.value), transform: [{ scale: 0.5 + spin.value * 1.2 }] }));
  return (
    <Animated.View exiting={FadeOut.duration(180)} pointerEvents="none" style={styles.word}>
      <Animated.Image source={FILM.schein} style={[styles.rays, { tintColor: color }, rays]} />
      <Animated.View style={style}><Txt size={size} color={color} style={styles.center}>{word}</Txt></Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  piece: { position: 'absolute', left: 0, top: 0 },
  fx: { position: 'absolute' },
  top: { zIndex: 120 },
  beam: { backgroundColor: 'rgba(255, 190, 70, 0.75)', borderRadius: 40, overflow: 'hidden' },
  core: { position: 'absolute', backgroundColor: '#fffbe6', borderRadius: 20 },
  ring: { borderWidth: 9, borderColor: '#fff3c0', backgroundColor: 'rgba(255, 140, 40, 0.45)' },
  ring2: { borderWidth: 5, borderColor: '#ff8a1e' },
  bolt: { height: 6, borderRadius: 3, backgroundColor: '#f6e0ff', borderWidth: 1, borderColor: '#c77dff' },
  points: { position: 'absolute', width: 120, alignItems: 'center' },
  flash: { backgroundColor: '#d8ccff' },
  word: { position: 'absolute', alignSelf: 'center', alignItems: 'center', justifyContent: 'center', width: 330, height: 120 },
  rays: { position: 'absolute', width: 420, height: 260 },
  center: { textAlign: 'center' },
});
