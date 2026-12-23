/** Mishaps on screen: what happens in the house, the banner, and the two small games. */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing, FadeIn, FadeOut, SlideInDown, SlideInUp, SlideOutDown, SlideOutUp, ZoomIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { FIGURES, FILM } from './bilder';
import { STEINE } from '../../assets/haus/raetsel';
import { BAR, IMG, ROOMS } from '../../game/haus/data';
import { N, fluss, neueRohre } from '../../game/haus/rohre';
import { UNFALL, haus, unfallGeloest, useHaus } from '../../game/haus/sim';
import { schleife, ton } from '../../game/ton';
import useUi from '../../game/ui';
import GameButton from '../hud/GameButton';
import Txt from '../hud/Txt';
import { Walker } from './Figures';
import { useMover } from './views';

const INFO = {
  rohr:   { icon: 'pipe-leak', title: 'Wasserrohrbruch!', sub: 'Ein Zimmer läuft voll.', button: 'Reparieren', color: '#1f7fd0' },
  dieb:   { icon: 'robber',    title: 'Haltet den Dieb!', sub: 'Tippe Langfinger dreimal an.', color: '#c0264a' },
  polter: { icon: 'fire-alert', title: 'Poltergeist!', sub: 'Er wirft mit Kisten!', button: 'Beruhigen', color: '#7a3fd0' },
  licht:  { icon: 'flash-off', title: 'Stromausfall!', sub: 'Im ganzen Haus ist es dunkel.', button: 'Kerzen an', color: '#5a4a1a' },
  schwarm: { icon: 'bat', title: 'Fledermäuse los!', sub: 'Bei dem Geflatter schläft keiner. Tippe sie an!', color: '#5a2f8a' },
  knoblauch: { icon: 'food-variant', title: 'Knoblauch in der Küche!', sub: 'Pfui! Die Bar ist zu, bis er weg ist.', button: 'Aufräumen', color: '#6a7a1a' },
};
export function behebe(art) {
  if (art === 'rohr') useUi.setState({ buehne: 'rohr' });
  if (art === 'licht') useUi.setState({ buehne: 'kerzen' });
  if (art === 'polter' || art === 'knoblauch') useUi.setState({ raetsel: { art } });
}

export function UnfallBanner({ top }) {
  const u = useHaus(s => s.unfall);
  if (!u) return null;
  const d = INFO[u.art], total = u.art === 'dieb' ? UNFALL.dieb : UNFALL.dauer;
  return (
    <Animated.View key={u.art} entering={SlideInUp.springify().damping(14)} exiting={SlideOutUp.duration(200)} style={[styles.banner, { top, backgroundColor: d.color }]}>
      <Icon name={d.icon} size={30} color="#fff" />
      <View style={styles.flex}>
        <Txt size={17}>{d.title}</Txt>
        <Txt size={13} color="#f2ecff">{u.art === 'dieb' && u.taps ? `Noch ${UNFALL.tipps - u.taps}-mal!` : u.tiere && u.tiere.length < UNFALL.schwarm ? `Noch ${u.tiere.length} ${u.tiere.length === 1 ? 'Fledermaus' : 'Fledermäuse'}!` : d.sub}</Txt>
        <View style={styles.zeit}><View style={[styles.zeitIn, { width: `${Math.max(0, u.left / total) * 100}%` }]} /></View>
      </View>
      {d.button && <GameButton grad="green" onPress={() => behebe(u.art)} style={styles.fix}><Txt size={16}>{d.button}</Txt></GameButton>}
    </Animated.View>
  );
}

function Tropfen({ x, y, delay, s }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withDelay(delay, withRepeat(withTiming(1, { duration: 620, easing: Easing.linear }), -1)); }, [k, delay]);
  const vx = ((delay * 7) % 100 - 50) * 2.4 * s, up = (90 + (delay * 3) % 90) * s;
  const style = useAnimatedStyle(() => ({ opacity: 1 - k.value * 0.5, transform: [{ translateX: x + vx * k.value }, { translateY: y - up * k.value * 1.4 + 300 * s * k.value * k.value }] }));
  return <Animated.View style={[styles.tropfen, style]} />;
}
function Wasser({ room, s }) {
  const [x0, y0, x1, y1] = ROOMS[room].rect;
  const k = useSharedValue(0), w = useSharedValue(0);
  useEffect(() => { schleife('rohrbruch', 0.3); k.value = withTiming(1, { duration: 40000, easing: Easing.linear }); w.value = withRepeat(withTiming(1, { duration: 1300 }), -1, true); return () => schleife('rohrbruch', 0); }, [k, w]);
  const h = (y1 - y0) * s;
  const level = useAnimatedStyle(() => ({ height: h * (0.12 + 0.55 * k.value), transform: [{ translateY: w.value * 3 }] }));
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} pointerEvents="none" style={[styles.raum, { left: x0 * s, top: y0 * s, width: (x1 - x0) * s, height: h }]}>
      <Animated.View style={[styles.wasser, level]}><View style={styles.welle} /></Animated.View>
      <Image source={STEINE['rohr-l']} style={{ position: 'absolute', left: (x1 - x0) * s / 2 - 22, top: 4, width: 44, height: 44 }} />
      {[0, 90, 180, 270, 360, 450, 540].map(d => <Tropfen key={d} delay={d} x={(x1 - x0) * s / 2} y={36} s={s} />)}
    </Animated.View>
  );
}
const WURF = ['kiste', 'trank', 'mopp', 'kuerbis'];
function Ding({ i, w, h }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withDelay(i * 260, withRepeat(withTiming(1, { duration: 1050, easing: Easing.linear }), -1)); }, [k, i]);
  const dir = i % 2 ? 1 : -1;
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: w / 2 + dir * w * 0.42 * k.value }, { translateY: h * 0.55 - Math.sin(k.value * Math.PI) * h * 0.5 }, { rotate: `${dir * 540 * k.value}deg` }] }));
  return <Animated.Image source={STEINE[WURF[i]]} style={[styles.ding, style]} />;
}
function Tobt({ room, s }) {
  const [x0, y0, x1, y1] = ROOMS[room].rect, w = (x1 - x0) * s, h = (y1 - y0) * s;
  const k = useSharedValue(0);
  useEffect(() => { k.value = withRepeat(withSequence(withTiming(1, { duration: 170 }), withTiming(-1, { duration: 170 })), -1); }, [k]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: k.value * 9 }, { translateY: -Math.abs(k.value) * 12 }, { rotate: `${k.value * 9}deg` }] }));
  useEffect(() => { const t = setInterval(() => { if (!useUi.getState().raetsel) ton('krach', { volume: 0.3, rate: 0.9 + Math.random() * 0.3 }); }, 4200); return () => clearInterval(t); }, []);
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} pointerEvents="none" style={[styles.raum, styles.wild, { left: x0 * s, top: y0 * s, width: w, height: h }]}>
      <Animated.Image source={FIGURES['poltergeist-wild']} style={[{ position: 'absolute', left: w / 2 - 105 * s, bottom: 4, width: 210 * s, height: 262 * s }, style]} resizeMode="contain" />
      {WURF.map((_, i) => <Ding key={i} i={i} w={w - 30} h={h} />)}
    </Animated.View>
  );
}
function Dunkel({ s }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withSequence(withTiming(0.85, { duration: 60 }), withTiming(0.2, { duration: 90 }), withTiming(0.9, { duration: 80 }), withTiming(0.4, { duration: 120 }), withTiming(0.74, { duration: 300 })); }, [k]);
  const style = useAnimatedStyle(() => ({ opacity: k.value }));
  return <Animated.View exiting={FadeOut.duration(700)} pointerEvents="none" style={[styles.dunkel, { width: IMG.w * s, height: IMG.h * s }, style]} />;
}

/** One bat of the swarm; the frame loop of HausScene moves it. */
function Flatter({ id, i, s }) {
  const m = useMover(`tier${id}`);
  const [auf, setAuf] = useState(i % 2);
  useEffect(() => { const t = setInterval(() => setAuf(a => 1 - a), 130 + i * 9); return () => clearInterval(t); }, [i]);
  const w = 150 * s, h = 187 * s;
  const style = useAnimatedStyle(() => ({ opacity: m.a.value, transform: [{ translateX: m.x.value - w / 2 }, { translateY: m.y.value - h / 2 }, { rotate: `${m.r.value}rad` }, { scaleX: m.sx.value }] }));
  return (
    <Animated.View pointerEvents="none" style={[styles.tier, { width: w, height: h }, style]}>
      {[0, 1].map(k => <Image key={k} source={FIGURES[`schwarm-${k}`]} style={{ position: 'absolute', width: w, height: h, opacity: auf === k ? 1 : 0 }} resizeMode="contain" fadeDuration={0} />)}
    </Animated.View>
  );
}
function Wolke({ i, w, h }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withDelay(i * 430, withRepeat(withTiming(1, { duration: 2600, easing: Easing.linear }), -1)); }, [k, i]);
  const x = w * (0.12 + ((i * 37) % 60) / 100), g = 60 + (i % 3) * 22;
  const style = useAnimatedStyle(() => ({ opacity: Math.sin(k.value * Math.PI) * 0.75, transform: [{ translateX: x + Math.sin(k.value * 5 + i) * 12 }, { translateY: h * 0.75 - h * 0.62 * k.value }, { scale: 0.6 + k.value }] }));
  return <Animated.Image source={FILM.schein} style={[{ position: 'absolute', left: -g / 2, top: -g / 2, width: g, height: g, tintColor: '#b8d63a' }, style]} />;
}
function Gestank({ s }) {
  const [x0, y0, x1, y1] = BAR.rect, w = (x1 - x0) * s, h = (y1 - y0) * s;
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} pointerEvents="none" style={[styles.raum, styles.stinkt, { left: x0 * s, top: y0 * s, width: w, height: h }]}>
      {[0.16, 0.42, 0.7].map((x, i) => <Image key={x} source={STEINE.knoblauch} style={{ position: 'absolute', left: w * x, bottom: 6 + (i % 2) * 10, width: 92 * s, height: 92 * s }} fadeDuration={0} />)}
      {[0, 1, 2, 3, 4, 5].map(i => <Wolke key={i} i={i} w={w} h={h} />)}
    </Animated.View>
  );
}

/** Drawn inside the house picture. */
export function UnfallImHaus({ s }) {
  const u = useHaus(st => st.unfall);
  if (!u) return null;
  if (u.art === 'rohr') return <Wasser room={u.room} s={s} />;
  if (u.art === 'polter') return <Tobt room={u.room} s={s} />;
  if (u.art === 'dieb') return <Walker id="dieb" figure="dieb" s={s} zIndex={36} />;
  if (u.art === 'schwarm') return u.tiere.map((id, i) => <Flatter key={id} id={id} i={i} s={s} />);
  if (u.art === 'knoblauch') return <Gestank s={s} />;
  return <Dunkel s={s} />;
}

// ─── the two small games ─────────────────────────────────────────────────────
function Buehne({ titel, text, children, safe }) {
  return (
    <Animated.View entering={SlideInDown.duration(260)} exiting={SlideOutDown.duration(200)} style={styles.buehne}>
      <LinearGradient colors={['#12243f', '#1d2f5c', '#0f1730']} style={StyleSheet.absoluteFill} />
      <View style={[styles.kopf, { paddingTop: safe.top + 10 }]}>
        <Pressable onPress={() => useUi.setState({ buehne: null })} accessibilityLabel="Zurück ins Hotel" style={styles.zurueck} hitSlop={8}><Icon name="arrow-left-bold" size={24} color="#fff" /></Pressable>
        <View style={styles.flex}><Txt size={23}>{titel}</Txt><Txt size={14} color="#cfe0ff">{text}</Txt></View>
      </View>
      {children}
    </Animated.View>
  );
}
function Geschafft({ text, onEnd }) {
  useEffect(() => { const t = setTimeout(onEnd, 1500); return () => clearTimeout(t); }, [onEnd]);
  return <Animated.View entering={ZoomIn.springify().damping(9)} pointerEvents="none" style={styles.fertig}><Txt size={44} color="#8dffb0">{text}</Txt></Animated.View>;
}
const ende = () => { unfallGeloest(); useUi.setState({ buehne: null }); };

function Rohr({ z, nass, cell, onPress, name }) {
  const r = useSharedValue(z.dreh);
  // dreh keeps counting up, so a piece never spins backwards
  useEffect(() => { r.value = withTiming(z.dreh, { duration: 150 }); }, [z.dreh, r]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value * 90}deg` }] }));
  return (
    <Pressable onPress={onPress} accessibilityLabel={name} style={[styles.feld, { width: cell, height: cell }, nass && styles.nass]}>
      <Animated.View style={style}><Image source={STEINE[`rohr-${z.form}`]} style={{ width: cell, height: cell }} fadeDuration={0} /></Animated.View>
    </Pressable>
  );
}
export function RohrSpiel({ width, safe }) {
  const [b, setB] = useState(neueRohre);
  const [fertig, setFertig] = useState(false);
  const { nass, dicht } = useMemo(() => fluss({ ...b, zellen: b.zellen.map(z => ({ ...z, dreh: z.dreh % 4 })) }), [b]);
  const cell = Math.floor((width - 90) / N);
  useEffect(() => { if (globalThis.__haus) globalThis.__haus.rohre = b; }, [b]);   // only with #test
  const dreh = (i) => {
    if (fertig) return;
    ton('rohr', { volume: 0.6, rate: 0.9 + Math.random() * 0.25 });
    const next = { ...b, zellen: b.zellen.map((z, k) => (k === i ? { ...z, dreh: z.dreh + 1 } : z)) };
    setB(next);
    if (fluss({ ...next, zellen: next.zellen.map(z => ({ ...z, dreh: z.dreh % 4 })) }).dicht) { setFertig(true); ton('irrlicht'); }
  };
  return (
    <Buehne titel="Wasserrohrbruch" text="Dreh die Rohre, bis das Wasser vom linken zum rechten Rad fließt." safe={safe}>
      <View style={styles.mitte}>
        <View style={styles.rohre}>
          <View style={{ width: 40 }}><Image source={STEINE.hahn} style={[styles.hahn, { top: b.von * cell + cell / 2 - 22 }]} /></View>
          <View style={[styles.platte, { width: N * cell + 8 }]}>{b.zellen.map((z, i) => <Rohr key={i} z={z} nass={nass.has(i)} cell={cell} name={`Rohr ${i + 1}`} onPress={() => dreh(i)} />)}</View>
          <View style={{ width: 40 }}><Image source={STEINE.hahn} style={[styles.hahn, styles.um, { top: b.nach * cell + cell / 2 - 22 }]} />{dicht && <Icon name="water-check" size={30} color="#7fd0ff" style={{ position: 'absolute', left: 8, top: b.nach * cell + cell / 2 + 24 }} />}</View>
        </View>
        {fertig && <Geschafft text="Dicht!" onEnd={ende} />}
      </View>
    </Buehne>
  );
}

const KERZEN = 9;
export function KerzenSpiel({ width, safe }) {
  const [an, setAn] = useState(() => Array(KERZEN).fill(false));
  const [boe, setBoe] = useState(0);
  const fertig = an.every(Boolean);
  useEffect(() => {
    if (fertig) { ton('streichholz'); return undefined; }
    // every gust blows out one candle; the pause leaves time for about four matches
    const t = setInterval(() => {
      setBoe(x => x + 1);
      ton('wind', { volume: 0.12, rate: 1.6 });
      setAn(a => { const lit = a.flatMap((x, i) => (x ? [i] : [])); if (lit.length < 2) return a; const out = lit[Math.floor(Math.random() * lit.length)]; return a.map((x, i) => (i === out ? false : x)); });
    }, 1800);
    return () => clearInterval(t);
  }, [fertig]);
  const size = Math.min(112, (width - 60) / 3), n = an.filter(Boolean).length;
  const zuend = (i) => { if (!an[i] && !fertig) { ton('streichholz', { volume: 0.6, rate: 1 + n * 0.05 }); setAn(a => a.map((x, k) => (k === i ? true : x))); } };
  return (
    <Buehne titel="Stromausfall" text="Zünde alle neun Kerzen an. Aber der Wind pustet mit!" safe={safe}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#05030f', opacity: 0.75 - n * 0.075 }]} pointerEvents="none" />
      <View style={styles.mitte}>
        <Boe n={boe} width={width} />
        <View style={[styles.kerzen, { width: size * 3 }]}>
          {an.map((x, i) => (
            <Pressable key={i} onPressIn={() => zuend(i)} onPress={() => zuend(i)} accessibilityLabel={`Kerze ${i + 1}${x ? ', brennt' : ''}`} style={{ width: size, height: size * 1.12, alignItems: 'center', justifyContent: 'center' }}>
              {x && <Animated.Image entering={FadeIn.duration(120)} source={FILM.schein} style={{ position: 'absolute', width: size * 1.7, height: size * 1.7, tintColor: '#ffa53c', opacity: 0.8 }} />}
              <Image source={STEINE[x ? 'kerze' : 'kerze-aus']} style={{ width: size * 0.82, height: size * 0.82 }} fadeDuration={0} />
            </Pressable>
          ))}
        </View>
        <Txt size={22} color="#ffd9a8">{n} von {KERZEN}</Txt>
        {fertig && <Geschafft text="Es werde Licht!" onEnd={ende} />}
      </View>
    </Buehne>
  );
}
function Boe({ n, width }) {
  const k = useSharedValue(1);
  useEffect(() => { if (n) { k.value = 0; k.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }); } }, [n, k]);
  const style = useAnimatedStyle(() => ({ opacity: k.value < 1 ? 0.5 * (1 - k.value) : 0, transform: [{ translateX: -width + 2 * width * k.value }] }));
  return <Animated.View pointerEvents="none" style={[styles.boe, style]}><Icon name="weather-windy" size={190} color="#cfe0ff" /></Animated.View>;
}

/** The thief moves in the frame loop of HausScene. */
export const diebOrt = () => (haus.unfall?.art === 'dieb' ? haus.unfall : null);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  banner: { position: 'absolute', left: 8, right: 8, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, borderWidth: 3, borderColor: '#fff', paddingHorizontal: 12, paddingVertical: 8, zIndex: 60 },
  zeit: { height: 6, borderRadius: 3, backgroundColor: 'rgba(0,0,0,0.3)', marginTop: 5, overflow: 'hidden' },
  zeitIn: { height: '100%', backgroundColor: '#fff' },
  fix: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
  raum: { position: 'absolute', overflow: 'hidden', zIndex: 32 },
  tier: { position: 'absolute', left: 0, top: 0, zIndex: 37 },
  stinkt: { backgroundColor: 'rgba(110, 130, 20, 0.28)' },
  wild: { backgroundColor: 'rgba(80, 20, 120, 0.3)' },
  wasser: { position: 'absolute', left: 0, right: 0, bottom: -4, backgroundColor: 'rgba(50, 150, 235, 0.55)' },
  welle: { height: 4, backgroundColor: 'rgba(220, 245, 255, 0.9)' },
  tropfen: { position: 'absolute', left: 0, top: 0, width: 7, height: 10, borderRadius: 5, backgroundColor: '#9adcff' },
  ding: { position: 'absolute', left: 0, top: 0, width: 28, height: 28 },
  dunkel: { position: 'absolute', left: 0, top: 0, backgroundColor: '#04030c', zIndex: 34 },
  buehne: { ...StyleSheet.absoluteFillObject, zIndex: 90 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, zIndex: 3 },
  zurueck: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  mitte: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  rohre: { flexDirection: 'row' },
  platte: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 4, borderColor: '#5e7fb0', borderRadius: 12, backgroundColor: '#0b1428', overflow: 'hidden' },
  feld: { backgroundColor: '#1a2947', borderWidth: 1, borderColor: '#2c4270' },
  nass: { backgroundColor: '#1f86dc', borderColor: '#5cc0ff' },
  hahn: { position: 'absolute', left: -2, width: 44, height: 44 },
  um: { transform: [{ scaleX: -1 }] },
  kerzen: { flexDirection: 'row', flexWrap: 'wrap' },
  fertig: { position: 'absolute', backgroundColor: 'rgba(8, 12, 30, 0.85)', borderRadius: 24, paddingHorizontal: 26, paddingVertical: 14 },
  boe: { position: 'absolute', zIndex: 5 },
});
