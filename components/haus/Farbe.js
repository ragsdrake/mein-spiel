/** The parts that already came back, painted over the wrecked house, and the debris where nothing is done yet. */

import { memo, useEffect } from 'react';
import { Image, StyleSheet } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { STEINE } from '../../assets/haus/raetsel';
import { SCHRITTE } from '../../assets/haus/schritte';
import { STILE } from '../../assets/haus/stile';
import { TRUEMMER } from '../../assets/haus/truemmer';
import { AREA_IDS, stepsOf } from '../../game/haus/herrichten';
import useHotel from '../../game/store';
import { ton } from '../../game/ton';
import useUi from '../../game/ui';
import Txt from '../hud/Txt';

const FLY = 750;

export const Farbe = memo(function Farbe({ s }) {
  const renov = useHotel(st => st.haus.renov);
  const stil = useHotel(st => st.haus.stil) ?? {};
  const fresh = useUi(st => st.fresh);
  const vorschau = useUi(st => st.vorschau);
  return AREA_IDS.flatMap(area => Array.from({ length: stepsOf(renov, area) }, (_, step) => {
    const key = `${area}-${step}`, { box: [x0, y0, x1, y1] } = SCHRITTE[key];
    const id = vorschau?.key === key ? vorschau.id : stil[key], src = STILE[key]?.[id] ?? SCHRITTE[key].src;
    return (
      <Animated.View key={key} pointerEvents="none" entering={fresh?.key === key ? FadeIn.delay(FLY).duration(1100) : undefined} style={{ position: 'absolute', left: x0 * s, top: y0 * s }}>
        <Image source={src} style={{ width: (x1 - x0) * s, height: (y1 - y0) * s }} fadeDuration={0} />
      </Animated.View>
    );
  }));
});

/** Which step clears the debris of an area: the roof waits for its tiles, the garden for its fence. */
const WEG = { dach: ['haus', 3], garten: ['haus', 4] };
export const Truemmer = memo(function Truemmer({ s }) {
  const renov = useHotel(st => st.haus.renov);
  const bar = useHotel(st => st.hotels.nachtruh.barLevel > 0);
  return Object.entries(TRUEMMER).map(([id, { src, box: [x0, y0, x1, y1] }]) => {
    const [area, n] = WEG[id] ?? [id, 1];
    return stepsOf(renov, area) < n && !(id === 'bar' && bar) && (
      <Animated.View key={id} pointerEvents="none" exiting={FadeOut.delay(FLY).duration(500)} style={{ position: 'absolute', left: x0 * s, top: y0 * s, zIndex: 2 }}>
        <Image source={src} style={{ width: (x1 - x0) * s, height: (y1 - y0) * s }} fadeDuration={0} />
      </Animated.View>
    );
  });
});

/** Dust and planks when an area is cleared. */
function Staub({ x, y, w, h, s }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withDelay(FLY - 80, withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) })); }, [k]);
  return Array.from({ length: 12 }, (_, i) => <Wolke key={i} i={i} k={k} x={x} y={y} w={w} h={h} s={s} />);
}
function Wolke({ i, k, x, y, w, h, s }) {
  const px = x + ((i * 37) % 100 / 100 - 0.5) * w * 0.9, py = y + ((i * 61) % 100 / 100 - 0.2) * h * 0.6, plank = i % 4 === 0;
  const style = useAnimatedStyle(() => ({ opacity: k.value === 0 ? 0 : 0.9 * (1 - k.value), transform: [{ translateX: px + (i % 2 ? 1 : -1) * 60 * s * k.value }, { translateY: py - 70 * s * k.value + (plank ? 260 * s * k.value * k.value : 0) }, { rotate: `${(plank ? 400 : 60) * k.value}deg` }, { scale: plank ? 1 : 0.4 + 1.5 * k.value }] }));
  return <Animated.View pointerEvents="none" style={[plank ? styles.brett : styles.wolke, style]} />;
}

/** The wisp flies to its place and bursts into light. */
export function Flug({ s }) {
  const fresh = useUi(st => st.fresh);
  if (!fresh) return null;
  return <Wisp key={fresh.key} job={fresh} s={s} />;
}
function Wisp({ job, s }) {
  const [x0, y0, x1, y1] = SCHRITTE[job.key].box;
  // the sky and the garden are as wide as the house: aim at a good spot
  const [cx, cy] = job.area === 'haus' ? [[690, 300], [540, 1090], [380, 380], [560, 1800]][job.step] : [(x0 + x1) / 2, (y0 + y1) / 2];
  const tx = cx * s, ty = cy * s;
  const k = useSharedValue(0), glow = useSharedValue(0);
  useEffect(() => {
    k.value = withTiming(1, { duration: FLY, easing: Easing.inOut(Easing.quad) });
    glow.value = withSequence(withTiming(0, { duration: FLY }), withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
    ton('irrlicht');
    const b = setTimeout(() => { ton('bauen', { volume: 0.7 }); if (job.step === 0) ton('krach', { volume: 0.35 }); }, FLY - 60);
    const t = setTimeout(() => useUi.setState({ fresh: null, stilwahl: STILE[job.key] ? job.key : null }), FLY + 1900);
    return () => { clearTimeout(b); clearTimeout(t); };
  }, [k, glow, job]);
  const wisp = useAnimatedStyle(() => ({
    opacity: glow.value > 0.05 ? 0 : 1,
    transform: [{ translateX: 160 * s + (tx - 160 * s) * k.value - 32 }, { translateY: 1880 * s + (ty - 1880 * s) * k.value - 32 - Math.sin(k.value * Math.PI) * 40 }, { scale: 1 + 0.5 * k.value }],
  }));
  const ring = useAnimatedStyle(() => ({ opacity: glow.value ? 0.85 * (1 - glow.value) : 0, transform: [{ translateX: tx - 150 }, { translateY: ty - 150 }, { scale: 0.15 + glow.value }] }));
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.ring, ring]} />
      {(job.step === 0 || job.area === 'haus') && <Staub x={tx} y={ty} w={Math.min(520, x1 - x0) * s} h={Math.min(320, y1 - y0) * s} s={s} />}
      <Animated.View pointerEvents="none" style={[styles.wisp, wisp]}><Image source={STEINE.irrlicht} style={styles.img} /></Animated.View>
      <Animated.View pointerEvents="none" entering={FadeIn.delay(FLY + 200)} exiting={FadeOut} style={[styles.word, { top: Math.min(1700 * s, y1 * s + 6), left: tx - 130 }]}>
        <Txt size={22} color="#a8ffe9">{job.name}</Txt>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  wolke: { position: 'absolute', left: -22, top: -22, width: 44, height: 44, borderRadius: 22, backgroundColor: '#b9b0c8', zIndex: 71 },
  brett: { position: 'absolute', left: -20, top: -4, width: 40, height: 9, borderRadius: 2, backgroundColor: '#8a6a4a', zIndex: 71 },
  ring: { position: 'absolute', left: 0, top: 0, width: 300, height: 300, borderRadius: 150, backgroundColor: '#8dffe4', zIndex: 71 },
  wisp: { position: 'absolute', left: 0, top: 0, zIndex: 72 },
  img: { width: 64, height: 64 },
  word: { position: 'absolute', width: 260, alignItems: 'center', zIndex: 73 },
});
