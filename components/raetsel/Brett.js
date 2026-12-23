/**
 * The puzzle board: draws one snapshot of game/raetsel/brett.js and moves the
 * stones to it. Swiping swaps, tapping a special stone sets it off.
 */

import { memo, useEffect, useMemo, useRef } from 'react';
import { Image, PanResponder, Platform, StyleSheet, View } from 'react-native';
import Animated, {
  Easing, ZoomIn, ZoomOut, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { STEINE } from '../../assets/haus/raetsel';

export const T = { swap: 150, burst: 230, fall: 300, turn: 420, shuffle: 420 };

const Stone = memo(function Stone({ art, kind, x, y, from, cell, hint, picked }) {
  const px = useSharedValue(x * cell), py = useSharedValue((from ?? y) * cell), k = useSharedValue(1);
  const old = useRef({ x, y: from ?? y });
  useEffect(() => {
    const o = old.current;
    const drop = y - o.y > 0 && x === o.x && !(y - o.y === 1 && from === undefined && o.swap);
    px.value = withTiming(x * cell, { duration: T.swap });
    py.value = withTiming(y * cell, { duration: drop ? T.fall : T.swap, easing: drop ? Easing.bezier(0.5, 0, 0.75, 1.15) : Easing.out(Easing.quad) });
    old.current = { x, y };
  }, [x, y, cell, from, px, py]);
  useEffect(() => {
    k.value = hint || picked ? withRepeat(withSequence(withTiming(1.14, { duration: 260 }), withTiming(0.94, { duration: 260 })), -1) : withTiming(1, { duration: 80 });
  }, [hint, picked, k]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: px.value }, { translateY: py.value }] }));
  const pop = useAnimatedStyle(() => ({ transform: [{ rotate: kind === 'besenV' ? '-90deg' : '0deg' }, { scale: k.value }] }));
  const name = kind ? (kind.startsWith('besen') ? 'besen' : kind) : art;
  const size = cell * (kind ? 0.98 : 0.9);
  return (
    <Animated.View pointerEvents="none" style={[styles.stone, { width: cell, height: cell }, style]}>
      <Animated.View key={name} entering={kind ? ZoomIn.duration(200) : undefined} exiting={ZoomOut.duration(150)}>
        <Animated.View style={pop}><Image source={STEINE[name]} style={{ width: size, height: size }} fadeDuration={0} /></Animated.View>
      </Animated.View>
    </Animated.View>
  );
});

/** Sweep, blast or sparkle on top of the board. */
function Effect({ e, cell, w, h }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withTiming(1, { duration: 340, easing: Easing.out(Easing.cubic) }); }, [k]);
  const line = useAnimatedStyle(() => ({ opacity: 1 - k.value, transform: e.kind === 'reihe' ? [{ scaleX: 0.15 + k.value }, { scaleY: 1 - k.value * 0.5 }] : [{ scaleY: 0.15 + k.value }, { scaleX: 1 - k.value * 0.5 }] }));
  const ring = useAnimatedStyle(() => ({ opacity: 1 - k.value, transform: [{ scale: 0.2 + k.value }] }));
  const x = (e.i % w) * cell, y = Math.floor(e.i / w) * cell;
  if (e.kind === 'reihe') return <Animated.View style={[styles.fx, styles.line, { left: 0, top: e.y * cell + cell * 0.2, width: w * cell, height: cell * 0.6 }, line]} />;
  if (e.kind === 'spalte') return <Animated.View style={[styles.fx, styles.line, { top: 0, left: e.x * cell + cell * 0.2, height: h * cell, width: cell * 0.6 }, line]} />;
  if (e.kind === 'knall' || e.kind === 'alles') {
    const r = (e.kind === 'alles' ? 7 : e.r + 0.7) * cell;
    return <Animated.View style={[styles.fx, styles.ring, { left: x + cell / 2 - r, top: y + cell / 2 - r, width: 2 * r, height: 2 * r, borderRadius: r }, ring]} />;
  }
  return e.cells.slice(0, 24).map(c => <Spark key={c} x={(c % w) * cell} y={Math.floor(c / w) * cell} cell={cell} />);
}
function Spark({ x, y, cell }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withTiming(1, { duration: 340 }); }, [k]);
  const style = useAnimatedStyle(() => ({ opacity: 1 - k.value, transform: [{ scale: 0.4 + k.value * 0.8 }] }));
  return <Animated.View style={[styles.fx, styles.spark, { left: x, top: y, width: cell, height: cell, borderRadius: cell / 2 }, style]} />;
}

function Crate({ n, x, y, cell }) {
  const k = useSharedValue(0), first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    k.value = withSequence(withTiming(1, { duration: 50 }), withTiming(-1, { duration: 60 }), withTiming(0, { duration: 60 }));
  }, [n, k]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${k.value * 7}deg` }] }));
  return (
    <Animated.View exiting={ZoomOut.duration(220)} style={[styles.stone, { left: x * cell, top: y * cell, width: cell, height: cell }]}>
      <Animated.View style={style}><Image source={STEINE[n > 1 ? 'kiste' : 'kiste-bruch']} style={{ width: cell * 0.98, height: cell * 0.98 }} fadeDuration={0} /></Animated.View>
    </Animated.View>
  );
}

export default function Brett({ level, snap, from, effects, cell, onSwap, onTap, hint, picked, aim }) {
  const { w, h, loch } = level;
  const box = useRef(null), origin = useRef({ x: 0, y: 0 }), start = useRef(null);
  const call = useRef({ onSwap, onTap, cell });
  useEffect(() => { call.current = { onSwap, onTap, cell }; });

  // as in HausScene: no second, synthetic click after a touch
  useEffect(() => {
    const el = box.current;
    if (Platform.OS !== 'web' || !el?.addEventListener) return undefined;
    const stop = (e) => { if (e.cancelable) e.preventDefault(); };
    el.addEventListener('touchend', stop, { passive: false });
    return () => el.removeEventListener('touchend', stop);
  }, []);

  const measure = () => box.current?.measureInWindow?.((x, y) => { origin.current = { x, y }; });
  useEffect(() => { const t = setTimeout(measure, 320); return () => clearTimeout(t); }, [cell]);
  const pan = useMemo(() => {
    const cellOf = ({ px, py }) => {
      const c = call.current.cell, x = Math.floor((px - origin.current.x) / c), y = Math.floor((py - origin.current.y) / c);
      return x >= 0 && y >= 0 && x < w && y < h ? { x, y } : null;
    };
    return PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      // the board may still have been sliding in when it was last measured
      measure();
      start.current = { px: e.nativeEvent.pageX, py: e.nativeEvent.pageY };
    },
    onPanResponderMove: (e, g) => {
      if (!start.current || Math.max(Math.abs(g.dx), Math.abs(g.dy)) < call.current.cell * 0.32) return;
      const s = cellOf(start.current);
      start.current = null;
      if (!s) return;
      const dx = Math.abs(g.dx) > Math.abs(g.dy) ? Math.sign(g.dx) : 0, dy = dx ? 0 : Math.sign(g.dy);
      const X = s.x + dx, Y = s.y + dy;
      if (X >= 0 && Y >= 0 && X < w && Y < h) call.current.onSwap(s.y * w + s.x, Y * w + X);
    },
    onPanResponderRelease: () => { const s = start.current && cellOf(start.current); start.current = null; if (s) call.current.onTap(s.y * w + s.x); },
  });
  }, [w, h]);

  return (
    <View ref={box} onLayout={measure} style={[styles.board, { width: w * cell, height: h * cell }]} {...pan.panHandlers} accessibilityLabel="Rätselbrett">
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {loch.map((off, i) => !off && (
          <View key={i} style={[styles.cell, (i + Math.floor(i / w)) % 2 && styles.cellB, aim && styles.cellAim, { left: (i % w) * cell, top: Math.floor(i / w) * cell, width: cell, height: cell }]} />
        ))}
        <View style={[StyleSheet.absoluteFill, styles.clip]}>
          {snap.steine.map(s => (
            <Stone key={s.id} art={s.art} kind={s.kind} x={s.i % w} y={Math.floor(s.i / w)} from={from?.[s.id]} cell={cell} hint={hint?.includes(s.i)} picked={picked === s.i} />
          ))}
          {snap.netz.map((n, i) => n > 0 && (
            <Animated.View key={`n${i}`} exiting={ZoomOut.duration(200)} style={[styles.stone, { left: (i % w) * cell, top: Math.floor(i / w) * cell, width: cell, height: cell }]}>
              <View style={[styles.web, n > 1 && styles.web2, { width: cell, height: cell }]}><Image source={STEINE.netz} style={{ width: cell, height: cell, opacity: n > 1 ? 1 : 0.8 }} fadeDuration={0} /></View>
            </Animated.View>
          ))}
          {snap.kiste.map((n, i) => n > 0 && <Crate key={`k${i}`} n={n} x={i % w} y={Math.floor(i / w)} cell={cell} />)}
        </View>
        {effects.map(e => <Effect key={e.key} e={e} cell={cell} w={w} h={h} />)}
      </View>
    </View>
  );
}

/** A will-o'-the-wisp that floats gently. */
export function Irrlicht({ size, delay = 0 }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 700 }), withTiming(0, { duration: 700 })), -1)); }, [k, delay]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -size * 0.08 * k.value }, { scale: 1 + 0.06 * k.value }] }));
  return <Animated.View style={style}><Image source={STEINE.irrlicht} style={{ width: size, height: size }} fadeDuration={0} /></Animated.View>;
}

const styles = StyleSheet.create({
  board: { ...(Platform.OS === 'web' ? { touchAction: 'none', userSelect: 'none', cursor: 'pointer' } : null) },
  clip: { overflow: 'hidden' },
  cell: { position: 'absolute', backgroundColor: '#2c1c5c', borderRadius: 7, borderWidth: 1, borderColor: '#3d2a78' },
  cellB: { backgroundColor: '#35236c' },
  cellAim: { borderColor: '#ffc94a' },
  stone: { position: 'absolute', left: 0, top: 0, alignItems: 'center', justifyContent: 'center' },
  web: { borderRadius: 7, backgroundColor: 'rgba(230, 230, 255, 0.10)' },
  web2: { backgroundColor: 'rgba(230, 230, 255, 0.32)' },
  fx: { position: 'absolute' },
  line: { backgroundColor: '#fff3c0', borderRadius: 30 },
  ring: { backgroundColor: 'rgba(255, 170, 60, 0.75)', borderWidth: 6, borderColor: '#fff3c0' },
  spark: { backgroundColor: '#e6d4ff' },
});
