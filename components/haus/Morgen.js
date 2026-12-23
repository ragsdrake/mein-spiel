/**
 * Sunrise in the castle (game/haus/sim.js, updateTag): the sky turns, open
 * windows ask for their curtain, and whoever sleeps in the sun regrets it.
 */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { memo, useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  Easing, FadeIn, FadeOut, SlideInUp, SlideOutUp, ZoomIn, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { HAUS, MORGEN, ROOMS } from '../../game/haus/data';
import { useHaus } from '../../game/haus/sim';
import useHotel from '../../game/store';
import useUi from '../../game/ui';
import Txt from '../hud/Txt';
import { MORGENHIMMEL, STRAHL, VORHANG } from './bilder';

const HELL = { nacht: 0, warnung: 0.5, tag: 1 };

const Himmel = memo(function Himmel({ phase, s }) {
  const k = useSharedValue(HELL[phase]);
  useEffect(() => { k.value = withTiming(HELL[phase], { duration: phase === 'warnung' ? MORGEN.warnung * 900 : 2200, easing: Easing.inOut(Easing.quad) }); }, [phase, k]);
  const himmel = useAnimatedStyle(() => ({ opacity: k.value }));
  const waerme = useAnimatedStyle(() => ({ opacity: 0.16 * k.value }));
  const [x0, y0, x1, y1] = MORGENHIMMEL.box;
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.at, { left: x0 * s, top: y0 * s, zIndex: 2 }, himmel]}>
        <Image source={MORGENHIMMEL.src} style={{ width: (x1 - x0) * s, height: (y1 - y0) * s }} fadeDuration={0} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.waerme, waerme]} />
    </>
  );
});

/** Two halves that slide in from the sides of the window. */
const Vorhang = memo(function Vorhang({ raum, zu, s }) {
  const v = VORHANG[raum], [x0, y0, x1, y1] = v.box, w = (x1 - x0) * s, h = (y1 - y0) * s;
  const stil = useHotel(st => st.haus.stil?.[`${raum}-0`]);
  const vorschau = useUi(st => (st.vorschau?.key === `${raum}-0` ? st.vorschau.id : null));
  const k = useSharedValue(zu ? 1 : 0);
  useEffect(() => { k.value = withTiming(zu ? 1 : 0, { duration: zu ? 420 : 700, easing: zu ? Easing.bezier(0.3, 0, 0.5, 1.15) : Easing.inOut(Easing.quad) }); }, [zu, k]);
  const seite = useAnimatedStyle(() => ({ opacity: Math.min(1, k.value * 5), transform: [{ scaleX: 0.12 + 0.88 * k.value }] }));
  const src = v[vorschau ?? stil] ?? v.src;
  return [0, 1].map(r => (
    <Animated.View key={r} pointerEvents="none" style={[styles.halb, { left: x0 * s + r * w / 2, top: y0 * s, width: w / 2 + 0.5, height: h, transformOrigin: r ? 'right' : 'left' }, seite]}>
      <Image source={src} style={{ position: 'absolute', left: -r * w / 2, top: 0, width: w, height: h }} fadeDuration={0} />
    </Animated.View>
  ));
});

function Ruf({ raum, s }) {
  const [x0, y0, x1, y1] = VORHANG[raum].glas;
  const k = useSharedValue(1);
  useEffect(() => { k.value = withRepeat(withSequence(withTiming(1.22, { duration: 330 }), withTiming(1, { duration: 330 })), -1); return () => cancelAnimation(k); }, [k]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }));
  return (
    <Animated.View pointerEvents="none" entering={ZoomIn} exiting={FadeOut.duration(120)} style={[styles.rufAn, { left: (x0 + x1) / 2 * s - 21, top: (y0 + y1) / 2 * s - 21 }]}>
      <Animated.View style={[styles.ruf, style]}><Icon name="curtains" size={24} color="#fff" /></Animated.View>
    </Animated.View>
  );
}
function Sonne({ raum, s }) {
  const [x0, y0, x1, y1] = VORHANG[raum].glas, w = (x1 - x0) * s, h = (y1 - y0) * s;
  const k = useSharedValue(0);
  useEffect(() => { k.value = withRepeat(withSequence(withTiming(1, { duration: 1100 }), withTiming(0.6, { duration: 1100 })), -1); return () => cancelAnimation(k); }, [k]);
  const style = useAnimatedStyle(() => ({ opacity: 0.9 * k.value }));
  return (
    <Animated.View pointerEvents="none" entering={FadeIn.duration(600)} exiting={FadeOut.duration(500)} style={[styles.at, { left: x0 * s - w / 2, top: y0 * s, zIndex: 11 }]}>
      <Animated.Image source={STRAHL} style={[{ width: w * 3, height: h * 2 }, style]} resizeMode="stretch" fadeDuration={0} />
    </Animated.View>
  );
}

/** Drawn inside the house picture. */
export default function Morgen({ s }) {
  const tag = useHaus(st => st.tag);
  const rooms = useHotel(st => st.hotels[HAUS].rooms);
  if (!tag) return null;
  return (
    <>
      <Himmel phase={tag.phase} s={s} />
      {ROOMS.map(({ id }, i) => rooms[i] > 0 && (
        <View key={id} pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Vorhang raum={id} zu={tag.zu[i]} s={s} />
        </View>
      ))}
      {tag.phase === 'tag' && ROOMS.map(({ id }, i) => rooms[i] > 0 && !tag.zu[i] && <Sonne key={id} raum={id} s={s} />)}
      {tag.phase === 'warnung' && ROOMS.map(({ id }, i) => rooms[i] > 0 && !tag.zu[i] && <Ruf key={id} raum={id} s={s} />)}
    </>
  );
}

/** Lies over the chapter line and lets taps through: on short phones the upper windows are right below. */
export function MorgenBanner({ top }) {
  const tag = useHaus(st => st.tag);
  const mission = useHaus(st => Boolean(st.mission));
  const rooms = useHotel(st => st.hotels[HAUS].rooms);
  if (!tag || tag.phase === 'nacht') return null;
  const alle = rooms.filter(l => l > 0).length, warnt = tag.phase === 'warnung', dunkel = tag.offen === 0;
  const d = warnt
    ? { icon: 'weather-sunset-up', color: dunkel ? '#1f7a4a' : '#c0501a', title: dunkel ? 'Alle Vorhänge sind zu!' : 'Der Hahn kräht!', sub: `Vorhänge zu: ${alle - tag.offen} von ${alle}` }
    : dunkel ? { icon: 'sleep', color: '#3a2f7a', title: 'Alles dunkel!', sub: 'Deine Gäste schlafen jetzt tiefer.' }
      : { icon: 'white-balance-sunny', color: '#b0701a', title: 'Die Sonne scheint herein!', sub: 'Wer Licht abbekommt, erholt sich langsamer.' };
  return (
    <Animated.View key={tag.phase} entering={SlideInUp.springify().damping(14)} exiting={SlideOutUp.duration(200)} pointerEvents="none" accessibilityRole="alert" style={[styles.banner, { top: top + (mission ? 74 : 0), backgroundColor: d.color }]}>
      <Icon name={d.icon} size={32} color="#ffe08a" />
      <View style={styles.flex}>
        <Txt size={17}>{d.title}</Txt>
        <Txt size={13} color="#f2ecff">{d.sub}</Txt>
        <View style={styles.zeit}><View style={[styles.zeitIn, { width: `${Math.max(0, tag.left / (warnt ? MORGEN.warnung : MORGEN.tag)) * 100}%` }]} /></View>
      </View>
      {warnt && <Txt size={26}>{Math.max(0, tag.left)}</Txt>}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  at: { position: 'absolute' },
  waerme: { backgroundColor: '#ff9a4a', zIndex: 2 },
  halb: { position: 'absolute', overflow: 'hidden', zIndex: 2 },
  rufAn: { position: 'absolute', zIndex: 41 },
  ruf: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#c0264a', borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  banner: { position: 'absolute', left: 8, right: 8, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, borderWidth: 3, borderColor: '#fff', paddingHorizontal: 12, paddingVertical: 5, zIndex: 59 },
  zeit: { height: 6, borderRadius: 3, backgroundColor: 'rgba(0,0,0,0.3)', marginTop: 5, overflow: 'hidden' },
  zeitIn: { height: '100%', backgroundColor: '#ffe08a' },
});
