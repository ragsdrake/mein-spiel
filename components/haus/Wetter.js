/** Rain, lightning and the noises of an old house at night. */

import { memo, useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { FILM } from '../../assets/haus';
import { IMG } from '../../game/haus/data';
import { stepsOf } from '../../game/haus/herrichten';
import useHotel from '../../game/store';
import { schleife, ton } from '../../game/ton';
import useUi from '../../game/ui';

/** Endless rain in a box; the picture repeats every `tile` pixels. */
export const Regen = memo(function Regen({ left = 0, top = 0, width, height, tile = 640, opacity = 0.6, ms = 620 }) {
  const y = useSharedValue(0);
  useEffect(() => { y.value = withRepeat(withTiming(1, { duration: ms, easing: Easing.linear }), -1); }, [y, ms]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: (y.value - 1) * tile }, { translateX: -y.value * tile * 0.16 }] }));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left, top, width, height, overflow: 'hidden', opacity }}>
      <Animated.View style={style}><Image source={FILM.regen} resizeMode="repeat" style={{ width: width + tile * 0.2, height: height + tile }} fadeDuration={0} /></Animated.View>
    </View>
  );
});

/** Flash over everything; `n` counts up with every strike. */
export function Blitz({ n, strong = 0.7 }) {
  const f = useSharedValue(0);
  useEffect(() => { if (n) f.value = withSequence(withTiming(strong, { duration: 40 }), withTiming(0.08, { duration: 80 }), withTiming(strong * 0.8, { duration: 40 }), withTiming(0, { duration: 500 })); }, [n, f, strong]);
  const style = useAnimatedStyle(() => ({ opacity: f.value }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.flash, style]} />;
}

const LAUTE = [['diele1', 0.55], ['tuer', 0.4], ['donner_fern', 0.5], ['diele2', 0.55], ['wolf', 0.35], ['glocke', 0.25], ['diele1', 0.45], ['donner_fern', 0.4]];
const between = (a, b) => a + Math.random() * (b - a);

/** Weather over the house: a constant storm until the moon is back, later a shower now and then. */
export const Wetter = memo(function Wetter({ s }) {
  const wild = useHotel(st => stepsOf(st.haus.renov, 'haus') === 0);
  const away = useUi(st => Boolean(st.raetsel || st.buehne));
  const [shower, setShower] = useState(false);
  const [n, setN] = useState(0);
  const rain = wild || shower;

  useEffect(() => {
    schleife('wind', away ? 0.05 : rain ? 0.28 : 0.13);
    schleife('regen', rain ? (away ? 0.05 : 0.2) : 0);
  }, [rain, away]);
  useEffect(() => () => { schleife('wind', 0); schleife('regen', 0); }, []);

  useEffect(() => {
    if (wild) return undefined;
    const t = setTimeout(() => setShower(x => !x), shower ? 45000 : between(90000, 170000));
    return () => clearTimeout(t);
  }, [wild, shower]);
  // lightning first, thunder a moment later
  useEffect(() => {
    if (!rain || away) return undefined;
    let t, u;
    const strike = () => { setN(x => x + 1); u = setTimeout(() => ton('donner', { volume: 0.6, rate: between(0.85, 1.1) }), between(150, 700)); t = setTimeout(strike, between(11000, 24000)); };
    t = setTimeout(strike, between(4000, 9000));
    return () => { clearTimeout(t); clearTimeout(u); };
  }, [rain, away]);
  useEffect(() => {
    if (away) return undefined;
    let t, i = Math.floor(Math.random() * LAUTE.length);
    const next = () => { t = setTimeout(() => { const [name, volume] = LAUTE[i++ % LAUTE.length]; ton(name, { volume, rate: between(0.9, 1.1) }); next(); }, between(9000, 19000)); };
    next();
    return () => clearTimeout(t);
  }, [away]);

  if (!rain) return <Blitz n={0} />;
  // it rains outside: sky, both sides and the garden
  const box = (x0, y0, x1, y1) => ({ left: x0 * s, top: y0 * s, width: (x1 - x0) * s, height: (y1 - y0) * s });
  return (
    <>
      <Regen {...box(0, 0, IMG.w, 470)} tile={640 * 0.7} />
      <Regen {...box(0, 470, 76, 1740)} tile={640 * 0.7} />
      <Regen {...box(1010, 470, IMG.w, 1740)} tile={640 * 0.7} />
      <Regen {...box(0, 1740, IMG.w, IMG.h)} tile={640 * 0.7} />
      <Blitz n={n} strong={0.45} />
    </>
  );
});

const styles = StyleSheet.create({ flash: { backgroundColor: '#dfe6ff', zIndex: 40 } });
