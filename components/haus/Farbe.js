/** The coloured parts that already came back, painted over the grey house. */

import { memo, useEffect } from 'react';
import { Image, StyleSheet } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { STEINE } from '../../assets/haus/raetsel';
import { SCHRITTE } from '../../assets/haus/schritte';
import { AREA_IDS, stepsOf } from '../../game/haus/herrichten';
import useHotel from '../../game/store';
import useUi from '../../game/ui';
import Txt from '../hud/Txt';

const FLY = 750;

export const Farbe = memo(function Farbe({ s }) {
  const renov = useHotel(st => st.haus.renov);
  const fresh = useUi(st => st.fresh);
  return AREA_IDS.flatMap(area => Array.from({ length: stepsOf(renov, area) }, (_, step) => {
    const key = `${area}-${step}`, { src, box: [x0, y0, x1, y1] } = SCHRITTE[key];
    return (
      <Animated.View key={key} pointerEvents="none" entering={fresh?.key === key ? FadeIn.delay(FLY).duration(1100) : undefined} style={{ position: 'absolute', left: x0 * s, top: y0 * s }}>
        <Image source={src} style={{ width: (x1 - x0) * s, height: (y1 - y0) * s }} fadeDuration={0} />
      </Animated.View>
    );
  }));
});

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
    const t = setTimeout(() => useUi.setState({ fresh: null }), FLY + 1900);
    return () => clearTimeout(t);
  }, [k, glow]);
  const wisp = useAnimatedStyle(() => ({
    opacity: glow.value > 0.05 ? 0 : 1,
    transform: [{ translateX: 160 * s + (tx - 160 * s) * k.value - 32 }, { translateY: 1880 * s + (ty - 1880 * s) * k.value - 32 - Math.sin(k.value * Math.PI) * 40 }, { scale: 1 + 0.5 * k.value }],
  }));
  const ring = useAnimatedStyle(() => ({ opacity: glow.value ? 0.85 * (1 - glow.value) : 0, transform: [{ translateX: tx - 150 }, { translateY: ty - 150 }, { scale: 0.15 + glow.value }] }));
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.ring, ring]} />
      <Animated.View pointerEvents="none" style={[styles.wisp, wisp]}><Image source={STEINE.irrlicht} style={styles.img} /></Animated.View>
      <Animated.View pointerEvents="none" entering={FadeIn.delay(FLY + 200)} exiting={FadeOut} style={[styles.word, { top: Math.min(1700 * s, y1 * s + 6), left: tx - 130 }]}>
        <Txt size={22} color="#a8ffe9">{job.name}</Txt>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  ring: { position: 'absolute', left: 0, top: 0, width: 300, height: 300, borderRadius: 150, backgroundColor: '#8dffe4', zIndex: 71 },
  wisp: { position: 'absolute', left: 0, top: 0, zIndex: 72 },
  img: { width: 64, height: 64 },
  word: { position: 'absolute', width: 260, alignItems: 'center', zIndex: 73 },
});
