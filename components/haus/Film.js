/**
 * The opening film: rendered pictures, a moving camera, rain, lightning and
 * a narrator. A tap jumps to the next shot, "Überspringen" starts the game.
 * The first tap on the title card is also what lets a browser play sound.
 */

import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing, FadeIn, FadeInDown, FadeOut, SlideInRight, ZoomIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { FIGURES, FILM, HOUSE } from '../../assets/haus';
import { bereit, schleife, stimme, ton, musik, wecken } from '../../game/ton';
import GameButton from '../hud/GameButton';
import Txt from '../hud/Txt';
import { Blitz, Regen } from './Wetter';

/** Camera: s = zoom, x/y = the point of the picture (0 to 1) in the middle of the screen. */
const SZENEN = [
  { bild: 'glanz', ms: 6200, ton: 'e1', von: { s: 1.02, x: 0.5, y: 0.5 }, nach: { s: 1.3, x: 0.5, y: 0.62 }, text: 'Es gab eine Zeit … da war dieses Haus die beste Adresse der Nachtwelt.' },
  { bild: 'glanz', ms: 9500, ton: 'e2', von: { s: 2.3, x: 0.34, y: 0.82 }, nach: { s: 2.0, x: 0.42, y: 0.36 }, text: 'Gespenster heulten im Treppenhaus. Der Graf spukte an der Bar. Und vor Sonnenaufgang … ging hier niemand ins Bett.', laute: [[1300, 'buh', 0.35], [5200, 'glocke', 0.3]] },
  { bild: 'tag', ms: 9500, ton: 'e3', von: { s: 2.1, x: 0.5, y: 0.12 }, nach: { s: 1.05, x: 0.5, y: 0.5 }, hell: true, figur: 'sonnenschein', text: 'Dann kam Herr Sonnenschein. Mit grellen Lampen. Mit Wellness. Und mit seinem Hotel … genau gegenüber.' },
  { bild: 'grau', ms: 5200, ton: 'e4', von: { s: 1.5, x: 0.5, y: 0.6 }, nach: { s: 1.15, x: 0.5, y: 0.45 }, regen: true, text: 'Ein Gast nach dem anderen blieb fort. Die Irrlichter erloschen.', laute: [[900, 'donner_fern', 0.6]] },
  { bild: 'ruine', ms: 5000, von: { s: 1.0, x: 0.5, y: 0.4 }, nach: { s: 1.35, x: 0.5, y: 0.3 }, regen: true, sturm: true, text: 'Und in einer einzigen Sturmnacht … brach das halbe Haus zusammen.', laute: [[0, 'donner', 0.9], [350, 'krach', 0.8], [2600, 'donner', 0.6]] },
  { bild: 'licht', ms: 6800, ton: 'e5', von: { s: 1.0, x: 0.5, y: 0.5 }, nach: { s: 1.45, x: 0.5, y: 0.5 }, kerze: true, text: 'Ein Zimmer ist noch ganz. Ein einziges. Und dort … brennt noch Licht.', laute: [[3900, 'streichholz', 0.7]] },
  { bild: 'ruine', ton: 'e6', von: { s: 1.5, x: 0.3, y: 0.62 }, nach: { s: 1.0, x: 0.5, y: 0.5 }, ms: 4600, regen: true, sturm: true, ende: true, text: 'Jetzt gehört das Haus dir. Bring den Spuk zurück!' },
];
const BILD = { ...FILM, grau: HOUSE };

function Kamera({ szene, width, height, children }) {
  const k = useSharedValue(0), wackel = useSharedValue(0);
  useEffect(() => {
    k.value = withTiming(1, { duration: szene.ms + 700, easing: Easing.inOut(Easing.sin) });
    if (szene.sturm && !szene.ende) wackel.value = withDelay(250, withSequence(...Array.from({ length: 14 }, (_, i) => withTiming((i % 2 ? -1 : 1) * 9 * (1 - i / 14), { duration: 45 })), withTiming(0, { duration: 40 })));
  }, [k, wackel, szene]);
  const W = Math.max(width, height * 9 / 16), H = W * 16 / 9, { von: a, nach: b } = szene;
  const style = useAnimatedStyle(() => {
    const t = k.value, s = a.s + (b.s - a.s) * t, mx = (W * s - width) / 2, my = (H * s - height) / 2;
    const tx = (0.5 - a.x - (b.x - a.x) * t) * W * s, ty = (0.5 - a.y - (b.y - a.y) * t) * H * s;
    return { transform: [{ translateX: Math.max(-mx, Math.min(mx, tx)) + wackel.value }, { translateY: Math.max(-my, Math.min(my, ty)) + wackel.value * 0.5 }, { scale: s }] };
  });
  return <Animated.View style={[{ position: 'absolute', left: (width - W) / 2, top: (height - H) / 2, width: W, height: H }, style]}><Image source={BILD[szene.bild]} style={{ width: W, height: H }} fadeDuration={0} />{children}</Animated.View>;
}

function Kerzenlicht() {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withRepeat(withSequence(withTiming(1, { duration: 320 }), withTiming(0.55, { duration: 180 }), withTiming(0.9, { duration: 420 }), withTiming(0.4, { duration: 260 })), -1); }, [k]);
  const style = useAnimatedStyle(() => ({ opacity: 0.25 + 0.4 * k.value }));
  return <Animated.Image source={FILM.schein} style={[styles.kerze, style]} />;
}

function Titel({ klein }) {
  return (
    <Animated.View entering={ZoomIn.duration(500)} style={styles.titel}>
      <Txt size={klein ? 26 : 30} color="#ffb347" style={styles.center}>SPUKHOTEL</Txt>
      <Txt size={klein ? 46 : 54} style={styles.center}>NACHTRUH</Txt>
    </Animated.View>
  );
}

export default function Film({ width, height, safe, onEnd, nochmal = false }) {
  const [i, setI] = useState(nochmal ? 0 : -1);
  const [blitz, setBlitz] = useState(0);
  const szene = SZENEN[i];
  const ende = useCallback(() => { stimme(null); schleife('wind', 0); schleife('regen', 0); onEnd(); }, [onEnd]);

  useEffect(() => () => stimme(null), []);
  useEffect(() => {
    if (!szene) return undefined;
    const timers = [];
    if (i === 0) { musik('musik_haus'); bereit(['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'donner', 'krach']); }
    if (szene.ton) stimme(szene.ton);
    (szene.laute ?? []).forEach(([ms, name, volume]) => timers.push(setTimeout(() => ton(name, { volume }), ms)));
    schleife('regen', szene.regen ? 0.3 : 0);
    schleife('wind', szene.regen ? 0.35 : szene.kerze ? 0.18 : 0);
    if (szene.sturm) [0, 2500, 5200].forEach(ms => timers.push(setTimeout(() => setBlitz(n => n + 1), ms)));
    if (!szene.ende) timers.push(setTimeout(() => setI(x => (x === i ? x + 1 : x)), szene.ms));
    return () => timers.forEach(clearTimeout);
  }, [i, szene]);

  const tap = () => { if (i >= 0 && !szene.ende) { if (i !== 3) stimme(null); setI(i + 1); } };
  const skip = <Pressable onPress={ende} hitSlop={10} accessibilityRole="button" style={[styles.skip, { top: safe.top + 10 }]}><Txt size={15}>Überspringen</Txt></Pressable>;

  if (i < 0) {
    return (
      <View style={styles.screen}>
        <Kamera szene={{ ...SZENEN[6], ms: 14000 }} width={width} height={height} />
        <Regen width={width} height={height} opacity={0.55} />
        <LinearGradient colors={['rgba(10,6,26,0.75)', 'rgba(10,6,26,0)', 'rgba(10,6,26,0.92)']} style={StyleSheet.absoluteFill} />
        <View style={[styles.start, { paddingTop: safe.top + 70, paddingBottom: safe.bottom + 46 }]}>
          <Titel />
          <View style={styles.unten}>
            <GameButton grad="orange" onPress={() => { wecken(); setI(0); }} style={styles.btn}><Txt size={22}>Geschichte starten</Txt></GameButton>
            <Pressable onPress={() => { wecken(); ende(); }} accessibilityRole="button" style={styles.quiet}><Txt size={16} color="#d8ccf8">Ohne Film spielen</Txt></Pressable>
          </View>
        </View>
      </View>
    );
  }
  return (
    <Pressable style={styles.screen} onPress={tap} accessibilityLabel="Film, tippen für die nächste Szene">
      <Animated.View key={i} entering={FadeIn.duration(szene.sturm && !szene.ende ? 60 : 700)} exiting={FadeOut.duration(700)} style={StyleSheet.absoluteFill}>
        <Kamera szene={szene} width={width} height={height}>{szene.kerze && <Kerzenlicht />}</Kamera>
        {szene.figur && <Animated.View entering={SlideInRight.delay(1200).duration(600)} style={styles.figur}><Image source={FIGURES[szene.figur]} style={styles.figurBild} resizeMode="contain" /></Animated.View>}
        {szene.regen && <Regen width={width} height={height} opacity={0.6} />}
      </Animated.View>
      <Blitz n={blitz} strong={0.85} />
      <LinearGradient pointerEvents="none" colors={['rgba(10,6,26,0.55)', 'rgba(10,6,26,0)', 'rgba(10,6,26,0)', 'rgba(10,6,26,0.9)']} locations={[0, 0.18, 0.62, 1]} style={StyleSheet.absoluteFill} />
      {szene.ende && <View pointerEvents="none" style={[styles.oben, { top: safe.top + 80 }]}><Titel klein /></View>}
      <View style={[styles.text, { bottom: safe.bottom + 34 }]} pointerEvents="box-none">
        <Animated.View key={i} entering={FadeInDown.delay(250).duration(500)} exiting={FadeOut.duration(200)}><Txt size={20} style={styles.center}>{szene.text}</Txt></Animated.View>
        {szene.ende
          ? <GameButton grad="green" onPress={ende} style={styles.btn}><Txt size={22}>{nochmal ? 'Zurück' : 'Los geht’s!'}</Txt></GameButton>
          : <View style={styles.dots}>{SZENEN.slice(0, -1).map((_, k) => <View key={k} style={[styles.dot, k <= i && styles.dotOn]} />)}</View>}
      </View>
      {!szene.ende && skip}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFillObject, backgroundColor: '#0a061a', overflow: 'hidden', zIndex: 200 },
  center: { textAlign: 'center' },
  start: { flex: 1, justifyContent: 'space-between', alignItems: 'center' },
  titel: { alignItems: 'center', backgroundColor: 'rgba(10, 6, 26, 0.45)', paddingHorizontal: 26, paddingVertical: 10, borderRadius: 26 },
  unten: { alignItems: 'center', gap: 6 },
  btn: { minWidth: 240, minHeight: 58, justifyContent: 'center' },
  quiet: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 24 },
  skip: { position: 'absolute', right: 12, minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 22, backgroundColor: 'rgba(10, 6, 26, 0.6)' },
  oben: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  text: { position: 'absolute', left: 22, right: 22, alignItems: 'center', gap: 16, minHeight: 96, justifyContent: 'flex-end' },
  dots: { flexDirection: 'row', gap: 7 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.3)' },
  dotOn: { backgroundColor: '#ffb347' },
  figur: { position: 'absolute', right: -14, bottom: 150 },
  figurBild: { width: 230, height: 288 },
  kerze: { position: 'absolute', left: '48%', top: '36%', width: '46%', height: '26%', tintColor: '#ff9a3c' },
});
