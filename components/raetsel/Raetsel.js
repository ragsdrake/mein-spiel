/**
 * The puzzle over the dollhouse: win it, catch a wisp, colour the house.
 * The hotel waits meanwhile (HausScene stops), the coins for winning make up
 * for the time. Losing costs nothing.
 */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn, FadeOut, SlideInDown, SlideOutDown, ZoomIn, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { FIGURES, PERSONAL } from '../haus/bilder';
import { STEINE } from '../../assets/haus/raetsel';
import { fmt } from '../../game/format';
import { showRewardedAd } from '../../game/ads';
import { HAUS } from '../../game/haus/data';
import { MORE_MOVES, SERIE, wispsFor } from '../../game/haus/herrichten';
import { learn, unfallGeloest } from '../../game/haus/sim';
import { bonusVon, naechstes } from '../../game/haus/sonnenhotel';
import { musik, ton } from '../../game/ton';
import { boost, finale, gift, moves, newBoard, play, snapshot, solved } from '../../game/raetsel/brett';
import { KNOBLAUCH_LEVEL, getLevel } from '../../game/raetsel/level';
import useHotel from '../../game/store';
import useUi from '../../game/ui';
import GameButton from '../hud/GameButton';
import Txt from '../hud/Txt';
import { FONT } from '../hud/theme';
import Brett, { Irrlicht, T } from './Brett';
import { FLUG, Hintergrund, Jubel, Konfetti, Sammelflug } from './Effekte';

const sleep = (ms) => new Promise(r => { setTimeout(r, ms); });
const buzz = (kind) => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle[kind]).catch(() => {}); };
const CHEER = { 2: 'Buh!', 3: 'Gruselig!', 4: 'Schaurig schön!', 5: 'Zum Fürchten gut!', 6: 'LEGENDÄR GRUSELIG!' };
const BOOM = { reihe: 'besen', spalte: 'besen', knall: 'kessel', kugel: 'kugel', alles: 'kugel' };
/** Level of a takeover or of the poltergeist: tuned like the others, only the look differs. */
const levelFor = (art, nr) => {
  if (art === 'sonne') return getLevel(naechstes(useHotel.getState().haus)?.level ?? 6, 'nachtruh');
  if (art === 'polter') return { ...getLevel(4, 'nachtruh'), tipp: 'Der Poltergeist wirft mit Kisten! Räum sie weg, dann gibt er Ruhe.' };
  if (art === 'knoblauch') return { ...getLevel(KNOBLAUCH_LEVEL, 'dracula'), tipp: 'Van Hering hat Knoblauch versteckt! Er wächst, wenn du ihn in Ruhe lässt.' };
  return getLevel(nr);
};
const TITEL = { sonne: 'Übernahme', polter: 'Poltergeist!', knoblauch: 'Knoblauch!' };
/** The card after a special puzzle. */
const SIEG = {
  sonne: { titel: 'BUUUH!', text: 'Dieses Zimmer gehört jetzt den Geistern.', knopf: 'Ansehen' },
  polter: { bild: 'poltergeist-froh', titel: 'Endlich Ruhe!', text: 'Der Poltergeist ist müde und räumt sogar auf.', knopf: 'Zum Hotel' },
  knoblauch: { bild: 'graefin-froh', titel: 'Frische Luft!', text: 'Kein Knoblauch mehr. Die Gräfin atmet auf. Obwohl sie gar nicht atmet.', knopf: 'Zur Burg' },
};
const NAME = { netz: 'Spinnweben', kiste: 'Kisten', knoblauch: 'Knoblauch' };
const pictureOf = (goal) => STEINE[goal];

function Goal({ goal, n, place }) {
  const box = useRef(null), k = useSharedValue(1), first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    k.value = withSequence(withTiming(1.28, { duration: 90 }), withTiming(0.94, { duration: 90 }), withTiming(1, { duration: 90 }));
  }, [n, k]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }));
  return (
    <Animated.View ref={box} onLayout={() => place && box.current?.measureInWindow?.((x, y) => place(goal, x + 25, y + 24))} style={[styles.goal, pop]} accessibilityLabel={`${NAME[goal] ?? goal}: noch ${Math.max(0, n)}`}>
      <Image source={pictureOf(goal)} style={styles.goalImg} />
      {n > 0 ? <Txt size={19}>{n}</Txt> : <Animated.View entering={ZoomIn.springify().damping(8)}><Icon name="check-bold" size={22} color="#6dff9e" /></Animated.View>}
    </Animated.View>
  );
}

function Booster({ kind, on, onPress }) {
  const n = useHotel(s => s.haus.booster[kind]);
  return (
    <Pressable onPress={onPress} disabled={!n} accessibilityRole="button" accessibilityLabel={`${kind === 'mopp' ? 'Mopp' : 'Fegewind'}, ${n} übrig`} style={[styles.booster, on && styles.boosterOn, !n && styles.off]}>
      <Image source={STEINE[kind]} style={styles.boosterImg} />
      <View style={styles.count}><Txt size={13}>{n}</Txt></View>
    </Pressable>
  );
}

/** The barkeeper watches from the edge of the board and hops when something big happens. */
function Zuschauer({ cheer }) {
  const k = useSharedValue(0);
  useEffect(() => { if (cheer) k.value = withRepeat(withSequence(withTiming(1, { duration: 130 }), withTiming(0, { duration: 150 })), 3); }, [cheer, k]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -20 * k.value }, { rotate: `${5 * k.value}deg` }] }));
  return <Animated.View style={style}><Image source={FIGURES[PERSONAL.bar[0]]} style={styles.wirt} resizeMode="contain" /></Animated.View>;
}

function Card({ children }) {
  return (
    <Animated.View entering={FadeIn} style={styles.back}>
      <Animated.View entering={ZoomIn.springify().damping(12)} style={styles.card}>{children}</Animated.View>
    </Animated.View>
  );
}

/** Winning streak: what the next puzzle starts with. */
function Serie() {
  const serie = useHotel(s => s.haus.serie ?? 0);
  return (
    <View style={styles.serieBox}>
      <View style={styles.row}><Icon name="fire" size={18} color="#ff8a1e" /><Txt size={15}>Siegesserie {serie} von {SERIE.length - 1}</Txt></View>
      <View style={styles.row}>{SERIE[serie].map((k, i) => <Animated.View key={i} entering={ZoomIn.delay(350 + i * 160).springify().damping(9)}><Image source={STEINE[k.replace(/[HV]$/, '')]} style={styles.gabe} /></Animated.View>)}</View>
      <Txt size={12} color="#cbb8ff">liegt beim nächsten Rätsel schon auf dem Brett</Txt>
    </View>
  );
}

export default function Raetsel(props) {
  const on = useUi(s => s.raetsel);
  const [round, setRound] = useState(0);
  if (!on) return null;
  return (
    <Animated.View entering={SlideInDown.duration(260)} exiting={SlideOutDown.duration(200)} style={styles.screen}>
      <Game key={round} mode={on === true ? null : on} again={() => setRound(r => r + 1)} {...props} />
    </Animated.View>
  );
}

function Game({ width, height, safe, again, mode }) {
  const nr = useRef(useHotel.getState().haus.level).current;
  const art = mode?.art ?? 'normal';
  const [level] = useState(() => levelFor(art, nr));
  const [gaben] = useState(() => (art === 'sonne' ? bonusVon(naechstes(useHotel.getState().haus), mode.monster) : art === 'normal' ? SERIE[useHotel.getState().haus.serie ?? 0] : []));
  const board = useRef(null);
  if (!board.current) { board.current = newBoard(level); gift(board.current, gaben); }
  const b = board.current;
  const [view, setView] = useState(() => ({ snap: snapshot(b), from: null }));
  const [effects, setEffects] = useState([]);
  const [cheer, setCheer] = useState(null);
  const [state, setState] = useState('spiel');       // 'spiel' | 'finale' | 'sieg' | 'aus'
  const [picked, setPicked] = useState(null);
  const [aim, setAim] = useState(null);              // booster waiting for a cell
  const [hint, setHint] = useState(null);
  const [tipp, setTipp] = useState(level.tipp);
  const [coins, setCoins] = useState(0);
  const [punkte, setPunkte] = useState(0);
  const [flug, setFlug] = useState([]);
  const [blitz, setBlitz] = useState(0);
  const [ziele, setZiele] = useState(() => ({ ...b.ziele }));   // what the counters show: stones count when they arrive
  const [werbung, setWerbung] = useState({ zuege: false, doppelt: false });
  const orte = useRef({}), rahmen = useRef(null), ecke = useRef({ x: 0, y: 0 });
  const beben = useSharedValue(0);
  const wackeln = useHotel(s => s.settings.wackeln !== false);
  const layout = useRef({ cell: 40 }), rand = useRef(0), schirm = useRef(null);
  const busy = useRef(false), alive = useRef(true), fx = useRef(0), told = useRef(false);
  const gems = useHotel(s => s.gems);
  const reserve = Object.values(useHotel(s => s.haus.booster)).some(Boolean);

  useEffect(() => { if (globalThis.__haus) globalThis.__haus.raetsel = { b, moves, busy, w: level.w, h: level.h }; }, [b, level]);   // only with #test
  useEffect(() => { alive.current = true; learn('raetsel'); musik('musik_raetsel'); return () => { alive.current = false; musik(HAUS === 'dracula' ? 'musik_burg' : 'musik_haus'); }; }, []);
  // leaving or losing still counts the stones for the requests, once
  const report = useCallback((won) => {
    if (told.current) return 0;
    told.current = true;
    return useHotel.getState().raetselEnde({ won, movesLeft: b.left ?? 0, count: b.count, used: b.used, tried: b.zuege < level.zuege || won, sonder: art !== 'normal' });
  }, [b, level, art]);

  // a nudge for everybody who has not found a move for a while
  useEffect(() => {
    setHint(null);
    if (state !== 'spiel') return undefined;
    const t = setTimeout(() => {
      if (busy.current) return;
      const all = moves(b);
      const best = all.find(([i, j]) => i !== j && (b.steine[i].kind || b.steine[j].kind)) ?? all[Math.floor(all.length / 2)];
      if (best) setHint(best);
    }, nr === 0 ? 2500 : 5500);
    return () => clearTimeout(t);
  }, [view, state, picked, b, nr]);

  const shake = useCallback((power) => {
    if (!wackeln) return;
    cancelAnimation(beben);
    beben.value = withSequence(...Array.from({ length: 6 }, (_, i) => withTiming((i % 2 ? -1 : 1) * power * (1 - i / 6), { duration: 38 })), withTiming(0, { duration: 38 }));
  }, [beben, wackeln]);
  const bebt = useAnimatedStyle(() => ({ transform: [{ translateX: beben.value }, { translateY: -beben.value * 0.6 }, { rotate: `${beben.value * 0.05}deg` }] }));

  /** Sparks, sounds, points and flying stones of one burst. `before`: what lay on the board. */
  const show = useCallback((p, before) => {
    const big = p.effects.filter(e => BOOM[e.kind]), round = p.round, was = Object.fromEntries(before.steine.map(s => [s.i, s]));
    const spots = p.cells.flatMap(i => (was[i] ? [{ i, art: was[i].kind ? was[i].kind.replace(/[HV]$/, '') : was[i].art }] : []));
    before.kiste.forEach((n, i) => { if (n > p.snap.kiste[i]) spots.push({ i, art: before.knob[i] ? 'knoblauch' : 'kiste' }); });
    before.netz.forEach((n, i) => { if (n > p.snap.netz[i]) spots.push({ i, art: 'netz' }); });
    const crates = spots.some(x => x.art === 'kiste' || x.art === 'knoblauch');
    const points = p.cells.length * 10 * round + big.length * 50;
    const fresh = [...big.slice(0, 10), { kind: 'splitter', spots, strong: big.length ? 1.4 : 1 }];
    if (p.cells.length) fresh.push({ kind: 'punkte', i: p.cells[Math.floor(p.cells.length / 2)], n: points, round });
    fresh.forEach(e => { e.key = fx.current++; });
    setEffects(e => [...e.slice(-12), ...fresh]);
    setTimeout(() => { if (alive.current) setEffects(e => e.filter(x => !fresh.includes(x))); }, 900);
    setPunkte(n => n + points);
    // stones that count for a goal fly to their counter
    const { cell: size } = layout.current, stones = [];
    for (const [goal, n] of Object.entries(before.ziele)) {
      const hit = spots.filter(x => x.art === goal && ((goal !== 'kiste' && goal !== 'knoblauch') || p.snap.kiste[x.i] === 0) && (goal !== 'netz' || p.snap.netz[x.i] === 0)).slice(0, Math.min(6, Math.max(0, n - p.snap.ziele[goal])));
      const to = orte.current[goal];
      if (to) hit.forEach(x => stones.push({ goal, x: ecke.current.x + (x.i % level.w + 0.5) * size, y: ecke.current.y + (Math.floor(x.i / level.w) + 0.5) * size, tx: to.x, ty: to.y }));
    }
    if (stones.length) {
      const batch = { key: fx.current++, stones };
      setFlug(f => [...f.slice(-4), batch]);
      setTimeout(() => { if (alive.current) setFlug(f => f.filter(x => x !== batch)); }, FLUG + stones.length * 45 + 60);
    }
    setTimeout(() => { if (alive.current) setZiele(z => Object.fromEntries(Object.entries(z).map(([g, n]) => [g, Math.min(n, p.snap.ziele[g])]))); }, stones.length ? FLUG : 0);
    ton('plopp', { rate: Math.min(2, 0.9 + round * 0.13), volume: 0.75 });
    if (crates) ton('kiste', { rate: 0.95 + Math.random() * 0.2 });
    big.slice(0, 2).forEach(e => ton(BOOM[e.kind], { volume: 0.7 }));
    if (big.length || round >= 3) { shake(Math.min(11, 4 + big.length * 2 + round)); buzz('Medium'); } else buzz('Light');
    if (round >= 4 || big.length >= 3 || big.some(e => e.kind === 'alles')) { setBlitz(x => x + 1); ton('donner', { volume: 0.45, rate: 1.2 }); }
    const word = big.length > 1 && round < 3 ? 'Doppelt gruselig!' : CHEER[Math.min(6, round)];
    if (word) { setCheer({ word, round, key: fx.current++ }); setTimeout(() => { if (alive.current) setCheer(null); }, 850); }
  }, [level, shake]);

  const last = useRef(null);
  if (!last.current) last.current = view.snap;
  const run = useCallback(async (phases) => {
    busy.current = true;
    for (const p of phases) {
      if (!alive.current) return;
      const before = last.current;
      last.current = p.snap;
      setView({ snap: p.snap, from: p.from ?? null });
      if (p.type === 'burst') show(p, before);
      if (p.type === 'swap') ton('tausch', { volume: 0.5 });
      if (p.type === 'fall') setTimeout(() => ton('landen', { volume: 0.25, rate: 1.3 }), T.fall - 40);
      // untouched garlic grows: one more to clear away
      if (p.type === 'stink') { ton('schleim', { volume: 0.6, rate: 0.8 }); setZiele(z => ('knoblauch' in z ? { ...z, knoblauch: p.snap.ziele.knoblauch } : z)); }
      if (p.type === 'turn') ton('irrlicht', { volume: 0.7 });
      // the big ones get a short moment to be seen
      await sleep(T[p.type] + (p.type === 'burst' && p.effects.length ? 130 : 0));
    }
    busy.current = false;
  }, [show]);

  const after = useCallback(async () => {
    if (!alive.current) return;
    if (solved(b)) {
      busy.current = true;
      setState('finale');
      b.left = b.zuege;
      // the prize is safe from here on, even if the player leaves during the fireworks
      const won = report(true);
      await sleep(350);
      await run(finale(b));
      if (!alive.current) return;
      setCoins(won);
      if (art === 'polter' || art === 'knoblauch') unfallGeloest();
      setState('sieg');
      ton('sieg');
      buzz('Heavy');
    } else if (b.zuege <= 0) { setState('aus'); ton('pech', { volume: 0.6 }); }
  }, [b, report, run, art]);

  const act = useCallback(async (phases) => { setPicked(null); setTipp(null); await run(phases); await after(); }, [run, after]);

  const aimAt = (i) => {
    const kind = aim, phases = boost(b, kind, i);
    setAim(null);
    if (phases) { useHotel.getState().useBooster(kind); act(phases); }
  };
  const onSwap = (i, j) => {
    if (busy.current || state !== 'spiel') return;
    if (aim) { aimAt(i); return; }
    setHint(null);
    const before = view.snap, phases = play(b, i, j);
    if (phases) { act(phases); return; }
    // nothing would happen: show the swap and take it back
    if (!b.steine[i] || !b.steine[j]) return;
    busy.current = true;
    setPicked(null);
    setView({ snap: { ...before, steine: before.steine.map(s => (s.i === i ? { ...s, i: j } : s.i === j ? { ...s, i } : s)) }, from: null });
    setTimeout(() => { if (alive.current) { setView({ snap: before, from: null }); busy.current = false; } }, T.swap);
  };
  const onTap = (i) => {
    if (busy.current || state !== 'spiel') return;
    if (aim) { aimAt(i); return; }
    if (picked !== null && picked !== i) {
      const d = Math.abs(picked - i), side = d === 1 && Math.floor(picked / level.w) === Math.floor(i / level.w);
      if (side || d === level.w) { onSwap(picked, i); return; }
    }
    if (b.steine[i]?.kind) { act(play(b, i)); return; }
    setPicked(picked === i || !b.steine[i] ? null : i);
  };

  const leave = (sheet) => {
    const won = state === 'sieg' || state === 'finale';
    report(false);
    useUi.setState({ raetsel: false });
    if (art === 'sonne') mode.fertig?.(won);
    if (sheet) useUi.getState().openSheet(sheet);
  };
  const more = async (ad) => {
    if (ad) { if (!(await showRewardedAd('zuege'))) return; setWerbung(w => ({ ...w, zuege: true })); } else if (!useHotel.getState().spendGems(MORE_MOVES.gems)) return;
    b.zuege += MORE_MOVES.moves;
    setView({ snap: snapshot(b), from: null });
    setState('spiel');
  };

  // the barkeeper stands on the board where the screen is tall enough
  const tall = height - safe.top - safe.bottom > 730;
  const double = async () => { if (await showRewardedAd('doppelt')) { useHotel.getState().earn(coins / (useHotel.getState().isBoosted() ? 2 : 1), HAUS); setCoins(c => c * 2); setWerbung(w => ({ ...w, doppelt: true })); ton('muenzen'); } };
  const cell = Math.floor(Math.min((width - 20) / level.w, (height - safe.top - safe.bottom - (tall ? 330 : 286)) / level.h));
  const says = aim === 'mopp' ? 'Tippe ein Feld an, das der Mopp wegwischen soll.' : aim ? 'Tippe ein Feld an. Der Wind fegt Reihe und Spalte leer.' : tipp;
  layout.current = { cell };
  const { snap } = view;
  const messen = () => rahmen.current?.measureInWindow?.((x, y) => { ecke.current = { x: x + 8 - rand.current, y: y + 8 }; });
  const ziel = (goal, x, y) => { orte.current[goal] = { x: x - rand.current, y }; };
  return (
    <View ref={schirm} onLayout={() => schirm.current?.measureInWindow?.((x) => { rand.current = x; })} style={styles.fill}>
      <LinearGradient colors={art === 'sonne' ? ['#123a5e', '#2f6d8f', '#c98a4a'] : HAUS === 'dracula' ? ['#1c0a22', '#4a1434', '#8a3a4a'] : ['#1b1040', '#3a1f6e', '#7a3a78']} style={StyleSheet.absoluteFill} />
      <Hintergrund width={width} height={height} blitz={blitz} />
      <View style={{ height: safe.top }} />
      <View style={styles.head}>
        <Pressable onPress={() => leave()} accessibilityLabel="Zurück ins Hotel" style={styles.exit} hitSlop={8}><Icon name="arrow-left-bold" size={24} color="#fff" /></Pressable>
        <View style={styles.title}>
          <Txt size={19}>{TITEL[art] ?? `Rätsel ${level.nr}`}</Txt>
          <View style={styles.row}><Txt size={13} color="#ffe08a" accessibilityLabel={`${punkte} Punkte`}>{fmt(punkte)} Punkte</Txt>{gaben.length > 0 && art === 'normal' && <View style={styles.serie}><Icon name="fire" size={13} color="#fff" /><Txt size={12}>Serie {gaben.length}</Txt></View>}</View>
          {level.schwer && <View style={styles.hard}><Icon name="skull" size={13} color="#fff" /><Txt size={12}>Knifflig</Txt></View>}
        </View>
        <View style={[styles.moves, snap.zuege <= 4 && state === 'spiel' && styles.movesLow]} accessibilityLabel={`${snap.zuege} Züge übrig`}><Txt size={26}>{snap.zuege}</Txt><Txt size={11}>Züge</Txt></View>
      </View>
      <View style={styles.goals}>{Object.entries(ziele).map(([goal, n]) => <Goal key={goal} goal={goal} n={n} place={ziel} />)}</View>

      <View style={styles.stage}>
        {tall && <Zuschauer cheer={cheer || state === 'finale'} />}
        {says && (
          <Animated.View entering={ZoomIn.springify().damping(12)} exiting={FadeOut.duration(120)} style={styles.bubble}>
            <Text style={styles.says}>{says}</Text>
          </Animated.View>
        )}
      </View>
      <View style={styles.middle}>
        <Animated.View ref={rahmen} onLayout={() => { messen(); setTimeout(messen, 330); }} style={[styles.frame, bebt]}>
          <Brett level={level} snap={snap} from={view.from} effects={effects} cell={cell} onSwap={onSwap} onTap={onTap} hint={hint} picked={picked} aim={aim} />
          {cheer && state === 'spiel' && <Jubel key={cheer.key} word={cheer.word} size={Math.min(42, 24 + cheer.round * 4)} color={['#fff', '#fff', '#ffe08a', '#ffb347', '#ff7ad9', '#8dffe4'][Math.min(5, cheer.round - 1)]} />}
          {state === 'finale' && <Jubel word="Geschafft!" size={44} />}
        </Animated.View>
      </View>

      <View style={[styles.foot, { paddingBottom: safe.bottom + 8 }]}>
        <View style={styles.boosters}>
          {['mopp', 'besen'].map(kind => <Booster key={kind} kind={kind} on={aim === kind} onPress={() => !busy.current && state === 'spiel' && setAim(aim === kind ? null : kind)} />)}
        </View>
        {!reserve && <Txt size={13} color="#e6dcff" style={styles.center}>Neue Helfer bekommst du für Aufträge.</Txt>}
      </View>

      {flug.map(f => <View key={f.key} pointerEvents="none" style={[StyleSheet.absoluteFill, styles.flug]}><Sammelflug stones={f.stones} cell={cell} /></View>)}
      {(state === 'finale' || state === 'sieg') && <Konfetti key={state} width={width} height={height} coins={state === 'sieg'} />}

      {state === 'sieg' && art !== 'normal' && (
        <Card>
          <Image source={FIGURES[SIEG[art].bild ?? `${mode.monster}-buh`]} style={styles.sad} resizeMode="contain" />
          <Txt size={27} style={styles.center}>{SIEG[art].titel}</Txt>
          <Txt size={16} color="#e6dcff" style={styles.center}>{SIEG[art].text}</Txt>
          <View style={styles.prize}><Icon name="circle-multiple" size={22} color="#ffc94a" /><Txt size={20} color="#ffd24a">+{fmt(coins)}</Txt></View>
          <GameButton grad="green" onPress={() => leave()} style={styles.btn}><Txt size={20}>{SIEG[art].knopf}</Txt></GameButton>
        </Card>
      )}
      {state === 'sieg' && art === 'normal' && (
        <Card>
          <View style={styles.row}>{Array.from({ length: wispsFor(nr) }, (_, i) => <Irrlicht key={i} size={wispsFor(nr) > 1 ? 104 : 130} delay={i * 300} />)}</View>
          <Txt size={27} style={styles.center}>{wispsFor(nr) > 1 ? 'Zwei Irrlichter gefangen!' : 'Irrlicht gefangen!'}</Txt>
          <Txt size={16} color="#e6dcff" style={styles.center}>Bring damit ein Stück Hotel zurück.</Txt>
          <Serie />
          <View style={styles.prize}><Icon name="circle-multiple" size={22} color="#ffc94a" /><Txt size={20} color="#ffd24a">+{fmt(coins)}</Txt>
            {!werbung.doppelt && <GameButton grad="blue" onPress={double} style={styles.ad}><Icon name="movie-open-play" size={17} color="#fff" /><Txt size={15}>×2</Txt></GameButton>}</View>
          <GameButton grad="green" onPress={() => leave('herrichten')} style={styles.btn}><Txt size={20}>Herrichten</Txt></GameButton>
          <GameButton grad="purple" onPress={again} style={styles.btn}><Txt size={17}>Nächstes Rätsel</Txt></GameButton>
        </Card>
      )}
      {state === 'aus' && (
        <Card>
          <Image source={FIGURES[PERSONAL.traurig]} style={styles.sad} resizeMode="contain" />
          <Txt size={25} style={styles.center}>Keine Züge mehr!</Txt>
          <View style={styles.goals}>{Object.entries(snap.ziele).filter(([, n]) => n > 0).map(([goal, n]) => <Goal key={goal} goal={goal} n={n} />)}</View>
          <GameButton grad="green" onPress={() => { report(false); again(); }} style={styles.btn}><Txt size={20}>Noch mal</Txt></GameButton>
          {!werbung.zuege && <GameButton grad="blue" onPress={() => more(true)} style={styles.btn}><View style={styles.prize}><Icon name="movie-open-play" size={19} color="#fff" /><Txt size={17}>+{MORE_MOVES.moves} Züge gratis</Txt></View></GameButton>}
          <GameButton grad="purple" disabled={gems < MORE_MOVES.gems} onPress={() => more(false)} style={styles.btn}>
            <View style={styles.prize}><Txt size={17}>+{MORE_MOVES.moves} Züge</Txt><Icon name="diamond-stone" size={17} color="#e8d4ff" /><Txt size={17}>{MORE_MOVES.gems}</Txt></View>
          </GameButton>
          <Pressable onPress={() => leave()} style={styles.quiet}><Txt size={16} color="#cbb8ff">Zum Hotel</Txt></Pressable>
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFillObject, zIndex: 90, backgroundColor: '#1b1040' },
  fill: { flex: 1 },
  center: { textAlign: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingTop: 8, height: 66 },
  exit: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.3)', alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, alignItems: 'center', gap: 2 },
  hard: { flexDirection: 'row', gap: 4, alignItems: 'center', backgroundColor: '#c0264a', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 1 },
  moves: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#5a3aa0', borderWidth: 3, borderColor: '#b79bff', alignItems: 'center', justifyContent: 'center' },
  movesLow: { backgroundColor: '#c0264a', borderColor: '#ffb0a6' },
  goals: { flexDirection: 'row', justifyContent: 'center', gap: 10, minHeight: 52, alignItems: 'center' },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(12, 6, 34, 0.55)', borderRadius: 16, paddingLeft: 5, paddingRight: 12, height: 48 },
  goalImg: { width: 40, height: 40 },
  stage: { flex: 1, minHeight: 58, flexDirection: 'row', alignItems: 'flex-end', gap: 6, paddingHorizontal: 14, zIndex: 2 },
  middle: { alignItems: 'center' },
  frame: { borderRadius: 14, padding: 5, backgroundColor: '#170c38', borderWidth: 3, borderColor: '#8a66d8', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  flug: { zIndex: 60 },
  serie: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#d9560f', borderRadius: 9, paddingHorizontal: 7, paddingVertical: 1 },
  serieBox: { alignSelf: 'stretch', alignItems: 'center', gap: 4, backgroundColor: 'rgba(12, 6, 34, 0.45)', borderRadius: 16, padding: 9 },
  gabe: { width: 42, height: 42 },
  ad: { flexDirection: 'row', gap: 4, alignItems: 'center', minHeight: 44, paddingHorizontal: 12 },
  foot: { minHeight: 96, flex: 0.7, justifyContent: 'center', gap: 6, paddingHorizontal: 12 },
  boosters: { flexDirection: 'row', justifyContent: 'center', gap: 22 },
  booster: { width: 72, height: 72, borderRadius: 20, backgroundColor: '#4d358c', borderWidth: 3, borderColor: '#8a66d8', alignItems: 'center', justifyContent: 'center' },
  boosterOn: { borderColor: '#ffc94a' },
  boosterImg: { width: 56, height: 56 },
  off: { opacity: 0.4 },
  count: { position: 'absolute', right: -7, top: -7, minWidth: 24, height: 24, borderRadius: 12, backgroundColor: '#1f9a4c', borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  wirt: { width: 84, height: 105, marginBottom: -5 },
  says: { fontFamily: FONT, fontSize: 16, lineHeight: 20, color: '#3a2570' },
  bubble: { flex: 1, backgroundColor: '#fff8e6', borderRadius: 16, borderWidth: 3, borderColor: '#ffc94a', padding: 9, marginBottom: 8 },
  back: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(18, 10, 40, 0.72)', alignItems: 'center', justifyContent: 'center', padding: 22, zIndex: 100 },
  card: { width: '100%', maxWidth: 340, backgroundColor: '#3a2570', borderRadius: 26, borderWidth: 3, borderColor: '#8a66d8', padding: 20, alignItems: 'center', gap: 10 },
  prize: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  btn: { minWidth: 220, minHeight: 50, justifyContent: 'center' },
  sad: { width: 110, height: 137, marginTop: -30 },
  quiet: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 20 },
});
