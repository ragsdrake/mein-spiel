/**
 * The opening film: rendered pictures, a moving camera, rain, lightning and
 * a narrator. A tap jumps to the next shot, "Überspringen" starts the game.
 * The first tap on the title card is also what lets a browser play sound.
 */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing, FadeIn, FadeInDown, FadeOut, SlideInRight, ZoomIn, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { BESETZUNG } from '../../game/haus/besetzung';
import { HAUS } from '../../game/haus/data';
import { FilmBild } from './Akteure';
import { FIGURES, FILM, HOUSE, MORGENHIMMEL } from './bilder';
import { bereit, schleife, stimme, ton, musik, wecken } from '../../game/ton';
import GameButton from '../hud/GameButton';
import Txt from '../hud/Txt';
import { FONT } from '../hud/theme';
import { Blitz, Regen } from './Wetter';

/** Camera: s = zoom, x/y = the point of the picture (0 to 1) in the middle of the screen. */
const NACHTRUH = [
  { bild: 'glanz', wer: 'auftakt', ms: 6200, ton: 'e1', von: { s: 1.02, x: 0.5, y: 0.5 }, nach: { s: 1.35, x: 0.5, y: 0.75 }, text: 'Es gab eine Zeit … da war dieses Haus die beste Adresse der Nachtwelt.' },
  { bild: 'glanz', wer: 'fest', ms: 9500, ton: 'e2', von: { s: 2.3, x: 0.36, y: 0.86 }, nach: { s: 1.9, x: 0.5, y: 0.42 }, text: 'Gespenster heulten im Treppenhaus. Der Graf spukte an der Bar. Und vor Sonnenaufgang … ging hier niemand ins Bett.', laute: [[1300, 'buh', 0.35], [5200, 'glocke', 0.3]] },
  { bild: 'tag', wer: 'menschen', ms: 9500, ton: 'e3', von: { s: 2.1, x: 0.5, y: 0.12 }, nach: { s: 1.05, x: 0.5, y: 0.5 }, figur: 'sonnenschein', text: 'Dann kam Herr Sonnenschein. Mit grellen Lampen. Mit Wellness. Und mit seinem Hotel … genau gegenüber.' },
  { gegen: 'sonne', ms: 10400, ton: 'e8', text: 'Zwei Hotels. Eine Straße. Und wo würdest du schlafen?' },
  { bild: 'grau', wer: 'abschied', ms: 5200, ton: 'e4', von: { s: 1.7, x: 0.45, y: 0.86 }, nach: { s: 1.2, x: 0.5, y: 0.62 }, regen: true, text: 'Ein Gast nach dem anderen blieb fort. Die Irrlichter erloschen.', laute: [[900, 'donner_fern', 0.6]] },
  { bild: 'ruine', wer: 'sturm', ms: 5000, von: { s: 1.0, x: 0.5, y: 0.4 }, nach: { s: 1.3, x: 0.5, y: 0.28 }, regen: true, sturm: true, text: 'Und in einer einzigen Sturmnacht … brach das halbe Haus zusammen.', laute: [[0, 'donner', 0.9], [350, 'krach', 0.8], [2600, 'donner', 0.6]] },
  { bild: 'licht', wer: 'zimmer', ms: 6800, ton: 'e5', von: { s: 1.0, x: 0.5, y: 0.5 }, nach: { s: 1.45, x: 0.5, y: 0.5 }, kerze: true, text: 'Ein Zimmer ist noch ganz. Ein einziges. Und dort … brennt noch Licht.', laute: [[3900, 'streichholz', 0.7]] },
  { bild: 'ruine', wer: 'neuanfang', ton: 'e6', von: { s: 1.8, x: 0.36, y: 0.9 }, nach: { s: 1.0, x: 0.5, y: 0.5 }, ms: 4600, regen: true, sturm: true, ende: true, text: 'Jetzt gehört das Haus dir. Bring den Spuk zurück!' },
];
const DRACULA = [
  { bild: 'licht', wer: 'bote', ms: 7600, ton: 'b1', von: { s: 1.5, x: 0.5, y: 0.5 }, nach: { s: 1.2, x: 0.5, y: 0.5 }, kerze: true, brief: true, text: 'Eines Nachts kam ein Brief. Schwarz wie die Nacht … mit rotem Siegel.', laute: [[300, 'tuer', 0.4], [500, 'fledermaeuse', 0.25]] },
  { bild: 'burgGlanz', wer: 'burgfest', ms: 9000, ton: 'b2', von: { s: 2.0, x: 0.6, y: 0.27 }, nach: { s: 1.05, x: 0.5, y: 0.5 }, text: 'Burg Dracula! 99 Zimmer. 100 Särge. Und Frühstück … ab Mitternacht.', laute: [[200, 'donner_fern', 0.4], [5000, 'wolf', 0.35]] },
  { bild: 'burgGlanz', wer: 'erwacht', ms: 8300, ton: 'b3', von: { s: 1.9, x: 0.5, y: 0.48 }, nach: { s: 1.15, x: 0.5, y: 0.5 }, morgen: true, figur: 'hering', text: 'Dann kam Van Hering, der Vampirjäger. Er riss die Vorhänge auf. Alle! Bei Sonnenaufgang.', laute: [[3300, 'vorhang', 0.9], [3900, 'vorhang', 0.8], [5700, 'hahn', 0.5]] },
  { bild: 'burgRuine', wer: 'burgflucht', ms: 8800, ton: 'b4', von: { s: 1.5, x: 0.5, y: 0.85 }, nach: { s: 1.15, x: 0.45, y: 0.35 }, regen: true, sturm: true, text: 'Die Gäste flohen. Die Burg verfiel. Seit hundert Jahren … hat hier niemand mehr geschlafen.', laute: [[0, 'donner', 0.8], [500, 'fledermaeuse', 0.5]] },
  { gegen: 'burg', ms: 10900, ton: 'b6', text: 'Zwei Häuser. Ein Geheimnis: Auch Monster brauchen mal Schlaf.' },
  { bild: 'burgRuine', wer: 'burgneu', ton: 'b5', von: { s: 1.8, x: 0.5, y: 0.9 }, nach: { s: 1.0, x: 0.5, y: 0.5 }, ms: 5200, regen: true, sturm: true, ende: true, text: 'Weck die Burg auf! Und vergiss nie: Vorhang zu … bevor der Hahn kräht.' },
];
/** Two houses side by side: the narrator talks about the left one first, from `wende` on about the right one. */
const GEGEN = {
  sonne: { wende: 5.3, zeichen: 'GEGEN', seiten: [
    { bild: 'glanz', wer: 'fest', name: 'Spukhotel', farbe: ['#5a34b0', '#1c0f3e'], rand: '#9d74ff', punkte: [[0.8, 'candle', 'Kerzenschein'], [2.1, 'ghost', 'Grusel'], [3.4, 'stairs', 'Knarrende Dielen']] },
    { bild: 'tag', wer: 'menschen', name: 'Sonnenschein', farbe: ['#ffb54a', '#c85a18'], rand: '#ffe08a', punkte: [[6.4, 'spotlight-beam', 'Flutlicht'], [7.4, 'dumbbell', 'Frühsport'], [8.5, 'cup', 'Grüne Smoothies']] },
  ] },
  burg: { wende: 3, zeichen: 'UND', seiten: [
    { bild: 'glanz', wer: 'fest', name: 'Spukhotel', farbe: ['#5a34b0', '#1c0f3e'], rand: '#9d74ff', punkte: [[0.6, 'home-city', 'Unten im Tal'], [1.5, 'ghost', 'Geister'], [2.3, 'tea', 'Nebeltee']] },
    { bild: 'burgGlanz', wer: 'burgfest', name: 'Burg Dracula', farbe: ['#8a1a34', '#260610'], rand: '#f0b45a', punkte: [[3.4, 'castle', 'Oben am Berg'], [4.5, 'bat', 'Vampire'], [5.3, 'glass-wine', 'Blutwein']] },
  ] },
};
const FILME = {
  nachtruh: { szenen: NACHTRUH, titel: ['SPUKHOTEL', 'NACHTRUH'], musik: 'musik_haus', stimmen: ['e1', 'e2', 'e3', 'e8', 'e4', 'e5', 'e6'] },
  dracula: { szenen: DRACULA, titel: ['BURG', 'DRACULA'], musik: 'musik_burg', stimmen: ['b1', 'b2', 'b3', 'b4', 'b6', 'b5', 'hahn', 'vorhang'] },
};

/** Height of a picture that is 1080 wide; only our two houses have the fifth storey. */
const HIMMEL = '#86b4d4';
const HOCH = { tag: 1920, licht: 1920 };
const quelle = (bild) => (bild === 'grau' ? HOUSE : FILM[bild]);
/** Seconds since the shot began, for everything that lives in it. */
function useUhr(ms) {
  const t = useSharedValue(0);
  useEffect(() => { const s = ms / 1000 + 60; t.value = 0; t.value = withTiming(s, { duration: s * 1000, easing: Easing.linear }); return () => cancelAnimation(t); }, [t, ms]);
  return t;
}

function Kamera({ szene, width, height, children }) {
  const k = useSharedValue(0), wackel = useSharedValue(0), t = useUhr(szene.ms);
  useEffect(() => {
    k.value = withTiming(1, { duration: szene.ms + 700, easing: Easing.inOut(Easing.sin) });
    if (szene.sturm && !szene.ende) wackel.value = withDelay(250, withSequence(...Array.from({ length: 14 }, (_, i) => withTiming((i % 2 ? -1 : 1) * 9 * (1 - i / 14), { duration: 45 })), withTiming(0, { duration: 40 })));
  }, [k, wackel, szene]);
  const hoch = HOCH[szene.bild] ?? 2224, W = Math.max(width, height * 1080 / hoch), H = W * hoch / 1080, { von: a, nach: b } = szene;
  const style = useAnimatedStyle(() => {
    const p = k.value, s = a.s + (b.s - a.s) * p, mx = (W * s - width) / 2, my = (H * s - height) / 2;
    const tx = (0.5 - a.x - (b.x - a.x) * p) * W * s, ty = (0.5 - a.y - (b.y - a.y) * p) * H * s;
    return { transform: [{ translateX: Math.max(-mx, Math.min(mx, tx)) + wackel.value }, { translateY: Math.max(-my, Math.min(my, ty)) + wackel.value * 0.5 }, { scale: s }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: (width - W) / 2, top: (height - H) / 2, width: W, height: H }, style]}>
      {szene.morgen
        ? <><Image source={quelle(szene.bild)} style={{ width: W, height: H }} fadeDuration={0} /><Morgenrot width={W} height={H} /><FilmBild hoch={0} breit={W} t={t} wer={BESETZUNG[szene.wer]} /></>
        : <FilmBild src={quelle(szene.bild)} hoch={hoch} breit={W} t={t} wer={BESETZUNG[szene.wer]} />}
      {children}
    </Animated.View>
  );
}

function Punkt({ t, ab, icon, text, farbe }) {
  const style = useAnimatedStyle(() => { const d = Math.max(0, Math.min(1, (t.value - ab) / 0.35)); return { opacity: d, transform: [{ scale: d < 1 ? 0.6 + 0.5 * Math.sin(d * Math.PI * 0.72) / 0.77 * d : 1 }] }; });
  return <Animated.View style={[styles.punkt, style]}><Icon name={icon} size={23} color={farbe} /><Txt size={15}>{text}</Txt></Animated.View>;
}
/** Size of the two frames and how far down they start, so that everything stands between the skip button and the subtitle. */
function masse(width, height, safe) {
  const rahmen = Math.min(width * 0.455, height * 0.44 / 2.06), hoehe = rahmen * 2.06;
  return { rahmen, hoehe, oben: Math.max(safe.top + 60, (height - 130 - hoehe - 180) / 2) };
}
function Haelfte({ d, t, n, wende, width, height, safe }) {
  const hoch = HOCH[d.bild] ?? 2224, { rahmen, hoehe, oben } = masse(width, height, safe), links = n === 0;
  const auf = useAnimatedStyle(() => {
    const d0 = Math.min(1, t.value / 0.7), e = 1 - (1 - d0) ** 3, dran = Math.max(0, Math.min(1, (t.value - wende) / 0.5)), wach = links ? 1 - dran : dran;
    return { opacity: 0.55 + 0.45 * wach, transform: [{ translateX: (links ? -1 : 1) * width * 0.6 * (1 - e) }, { rotate: `${(links ? -2.2 : 2.2) + 0.5 * Math.sin(t.value * 1.2 + n)}deg` }, { scale: 0.95 + 0.07 * wach }] };
  });
  const fahrt = useAnimatedStyle(() => { const s = 1 + 0.018 * Math.min(12, t.value); return { transform: [{ translateY: -hoehe * (s - 1) * 0.4 }, { scale: s }] }; });
  return (
    <View style={{ position: 'absolute', left: links ? 0 : width / 2, top: 0, width: width / 2, height }}>
      <LinearGradient colors={d.farbe} style={StyleSheet.absoluteFill} />
      <View style={[styles.spalte, { paddingTop: oben }]}>
        <Txt size={width < 380 ? 19 : 21} style={styles.center}>{d.name}</Txt>
        <Animated.View style={[styles.rahmen, { width: rahmen, height: hoehe, borderColor: d.rand, backgroundColor: HIMMEL }, auf]}>
          <Animated.View style={[{ position: 'absolute', left: -4, bottom: -4, width: rahmen, height: rahmen * hoch / 1080 }, fahrt]}><FilmBild src={quelle(d.bild)} hoch={hoch} breit={rahmen} t={t} wer={BESETZUNG[d.wer]} /></Animated.View>
        </Animated.View>
        <View style={styles.liste}>{d.punkte.map(([ab, icon, text]) => <Punkt key={text} t={t} ab={ab} icon={icon} text={text} farbe={d.rand} />)}</View>
      </View>
    </View>
  );
}
/** The shot with two houses side by side. */
function Gegen({ szene, width, height, safe }) {
  const g = GEGEN[szene.gegen], t = useUhr(szene.ms), { hoehe, oben } = masse(width, height, safe), mitte = oben + 38 + hoehe / 2;
  return (
    <View style={StyleSheet.absoluteFill}>
      {g.seiten.map((d, n) => <Haelfte key={n} d={d} n={n} t={t} wende={g.wende} width={width} height={height} safe={safe} />)}
      <View style={[styles.naht, { left: width / 2 - 2 }]} />
      <Animated.View entering={ZoomIn.delay(700).springify().damping(9)} style={[styles.siegelMitte, { left: width / 2 - 38, top: mitte - 38 }]}>
        <Icon name="lightning-bolt" size={68} color="#ffc94a" style={styles.blitz} /><Txt size={15}>{g.zeichen}</Txt>
      </Animated.View>
    </View>
  );
}

function Kerzenlicht() {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withRepeat(withSequence(withTiming(1, { duration: 320 }), withTiming(0.55, { duration: 180 }), withTiming(0.9, { duration: 420 }), withTiming(0.4, { duration: 260 })), -1); }, [k]);
  const style = useAnimatedStyle(() => ({ opacity: 0.25 + 0.4 * k.value }));
  return <Animated.Image source={FILM.schein} style={[styles.kerze, style]} />;
}

/** The sun comes up behind the castle, faster than anybody can run. */
function Morgenrot({ width, height }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withDelay(3000, withTiming(1, { duration: 2400 })); }, [k]);
  const style = useAnimatedStyle(() => ({ opacity: k.value }));
  return <Animated.Image source={MORGENHIMMEL.src} style={[{ position: 'absolute', left: 0, top: 0, width, height: height * MORGENHIMMEL.box[3] / 2224 }, style]} fadeDuration={0} />;
}
/** The villain walks in from the right and cannot stand still. */
function Auftritt({ figur }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.linear }), -1); }, [k]);
  const style = useAnimatedStyle(() => { const w = k.value * Math.PI * 2; return { transform: [{ translateY: -9 * Math.abs(Math.sin(w)) }, { rotate: `${3.2 * Math.sin(w)}deg` }, { scaleY: 1 + 0.02 * Math.sin(w * 2) }] }; });
  return <Animated.View entering={SlideInRight.delay(1200).duration(700)} style={styles.figur}><Animated.Image source={FIGURES[figur]} style={[styles.figurBild, style]} resizeMode="contain" /></Animated.View>;
}
function Brief() {
  return (
    <Animated.View entering={ZoomIn.delay(500).springify().damping(13)} style={styles.brief}>
      <Text style={styles.tinte}>Verehrte Direktion!</Text>
      <Text style={styles.tinte}>Meine Burg hat 99 Zimmer und keinen einzigen Gast. Man sagt, ihr bringt müde Monster wieder zum Spuken.</Text>
      <Text style={styles.tinte}>Kommt. Sofort. Bitte.</Text>
      <Text style={[styles.tinte, styles.gez]}>Graf Dracula</Text>
      <View style={styles.siegel}><Icon name="bat" size={30} color="#ffd0c8" /></View>
    </Animated.View>
  );
}

function Titel({ klein }) {
  const [a, b] = FILME[HAUS].titel;
  return (
    <Animated.View entering={ZoomIn.duration(500)} style={styles.titel}>
      <Txt size={klein ? 26 : 30} color="#ffb347" style={styles.center}>{a}</Txt>
      <Txt size={klein ? 46 : 54} style={styles.center}>{b}</Txt>
    </Animated.View>
  );
}

export default function Film({ width, height, safe, onEnd, nochmal = false }) {
  // the title card is only for the very first start: its button wakes the sound
  const [i, setI] = useState(nochmal || HAUS !== 'nachtruh' ? 0 : -1);
  const { szenen, musik: lied, stimmen } = FILME[HAUS];
  const [blitz, setBlitz] = useState(0);
  const szene = szenen[i];
  const ende = useCallback(() => { stimme(null); schleife('wind', 0); schleife('regen', 0); onEnd(); }, [onEnd]);

  useEffect(() => () => stimme(null), []);
  useEffect(() => {
    if (!szene) return undefined;
    const timers = [];
    if (i === 0) { musik(lied); bereit([...stimmen, 'donner', 'krach']); }
    if (szene.ton) stimme(szene.ton);
    (szene.laute ?? []).forEach(([ms, name, volume]) => timers.push(setTimeout(() => ton(name, { volume }), ms)));
    schleife('regen', szene.regen ? 0.3 : 0);
    schleife('wind', szene.regen ? 0.35 : szene.kerze ? 0.18 : 0);
    if (szene.sturm) [0, 2500, 5200].forEach(ms => timers.push(setTimeout(() => setBlitz(n => n + 1), ms)));
    if (!szene.ende) timers.push(setTimeout(() => setI(x => (x === i ? x + 1 : x)), szene.ms));
    return () => timers.forEach(clearTimeout);
  }, [i, szene, lied, stimmen]);

  const tap = () => { if (i >= 0 && !szene.ende) { if (szenen[i + 1].ton) stimme(null); setI(i + 1); } };
  const skip = <Pressable onPress={ende} hitSlop={10} accessibilityRole="button" style={[styles.skip, { top: safe.top + 10 }]}><Txt size={15}>Überspringen</Txt></Pressable>;

  if (i < 0) {
    return (
      <View style={styles.screen}>
        <Kamera szene={{ ...szenen[szenen.length - 1], ms: 14000 }} width={width} height={height} />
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
        {szene.gegen ? <Gegen szene={szene} width={width} height={height} safe={safe} /> : <Kamera szene={szene} width={width} height={height}>{szene.kerze && <Kerzenlicht />}</Kamera>}
        {szene.brief && <Brief />}
        {szene.figur && <Auftritt figur={szene.figur} />}
        {szene.regen && <Regen width={width} height={height} opacity={0.6} />}
      </Animated.View>
      <Blitz n={blitz} strong={0.85} />
      <LinearGradient pointerEvents="none" colors={[szene.gegen ? 'rgba(10,6,26,0)' : 'rgba(10,6,26,0.55)', 'rgba(10,6,26,0)', 'rgba(10,6,26,0)', 'rgba(10,6,26,0.9)']} locations={[0, 0.18, 0.62, 1]} style={StyleSheet.absoluteFill} />
      {szene.ende && <View pointerEvents="none" style={[styles.oben, { top: safe.top + 80 }]}><Titel klein /></View>}
      <View style={[styles.text, { bottom: safe.bottom + 34 }]} pointerEvents="box-none">
        <Animated.View key={i} entering={FadeInDown.delay(250).duration(500)} exiting={FadeOut.duration(200)}><Txt size={20} style={styles.center}>{szene.text}</Txt></Animated.View>
        {szene.ende
          ? <GameButton grad="green" onPress={ende} style={styles.btn}><Txt size={22}>{nochmal ? 'Zurück' : 'Los geht’s!'}</Txt></GameButton>
          : <View style={styles.dots}>{szenen.slice(0, -1).map((_, k) => <View key={k} style={[styles.dot, k <= i && styles.dotOn]} />)}</View>}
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
  brief: { position: 'absolute', alignSelf: 'center', top: '20%', width: '80%', maxWidth: 330, paddingHorizontal: 26, paddingTop: 28, paddingBottom: 30, gap: 14, backgroundColor: '#17101f', borderWidth: 3, borderColor: '#6a1a2a', borderRadius: 6 },
  tinte: { fontFamily: FONT, fontSize: 18, lineHeight: 24, color: '#f0e2cc' },
  gez: { textAlign: 'right', color: '#ff6a5a', fontSize: 23, marginTop: 14 },
  siegel: { position: 'absolute', left: 24, bottom: 18, width: 52, height: 52, borderRadius: 26, backgroundColor: '#a01c22', borderWidth: 4, borderColor: '#7a1018', alignItems: 'center', justifyContent: 'center' },
  figur: { position: 'absolute', right: -14, bottom: 150 },
  spalte: { flex: 1, alignItems: 'center', gap: 10 },
  rahmen: { borderWidth: 4, borderRadius: 14, overflow: 'hidden', backgroundColor: '#0a061a' },
  liste: { gap: 5, alignSelf: 'stretch', paddingHorizontal: 7 },
  punkt: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(10, 6, 26, 0.6)', borderRadius: 12, paddingHorizontal: 9, minHeight: 40 },
  naht: { position: 'absolute', top: 0, bottom: 0, width: 4, backgroundColor: '#ffc94a' },
  siegelMitte: { position: 'absolute', width: 76, height: 76, borderRadius: 38, backgroundColor: '#1c0f3e', borderWidth: 4, borderColor: '#ffc94a', alignItems: 'center', justifyContent: 'center' },
  blitz: { position: 'absolute', opacity: 0.45 },
  figurBild: { width: 230, height: 288 },
  kerze: { position: 'absolute', left: '48%', top: '36%', width: '46%', height: '26%', tintColor: '#ff9a3c' },
});
