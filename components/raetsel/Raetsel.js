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
  FadeIn, FadeOut, SlideInDown, SlideOutDown, ZoomIn, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { FIGURES } from '../../assets/haus';
import { STEINE } from '../../assets/haus/raetsel';
import { fmt } from '../../game/format';
import { MORE_MOVES } from '../../game/haus/herrichten';
import { learn } from '../../game/haus/sim';
import { boost, finale, moves, newBoard, play, snapshot, solved } from '../../game/raetsel/brett';
import { getLevel } from '../../game/raetsel/level';
import useHotel from '../../game/store';
import useUi from '../../game/ui';
import GameButton from '../hud/GameButton';
import Txt from '../hud/Txt';
import { FONT } from '../hud/theme';
import Brett, { Irrlicht, T } from './Brett';

const sleep = (ms) => new Promise(r => { setTimeout(r, ms); });
const buzz = (kind) => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle[kind]).catch(() => {}); };
const CHEER = { 3: 'Gruselig!', 4: 'Schaurig schön!', 5: 'Zum Fürchten gut!' };
const NAME = { netz: 'Spinnweben', kiste: 'Kisten' };
const pictureOf = (goal) => STEINE[goal];

function Goal({ goal, n }) {
  return (
    <View style={styles.goal} accessibilityLabel={`${NAME[goal] ?? goal}: noch ${Math.max(0, n)}`}>
      <Image source={pictureOf(goal)} style={styles.goalImg} />
      {n > 0 ? <Txt size={19}>{n}</Txt> : <Animated.View entering={ZoomIn.springify().damping(8)}><Icon name="check-bold" size={22} color="#6dff9e" /></Animated.View>}
    </View>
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

/** Kathi watches from the edge of the board and hops when something big happens. */
function Kathi({ cheer }) {
  const k = useSharedValue(0);
  useEffect(() => { if (cheer) k.value = withRepeat(withSequence(withTiming(1, { duration: 130 }), withTiming(0, { duration: 150 })), 3); }, [cheer, k]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -20 * k.value }, { rotate: `${5 * k.value}deg` }] }));
  return <Animated.View style={style}><Image source={FIGURES.kathi} style={styles.kathi} resizeMode="contain" /></Animated.View>;
}

function Card({ children }) {
  return (
    <Animated.View entering={FadeIn} style={styles.back}>
      <Animated.View entering={ZoomIn.springify().damping(12)} style={styles.card}>{children}</Animated.View>
    </Animated.View>
  );
}

export default function Raetsel(props) {
  const on = useUi(s => s.raetsel);
  const [round, setRound] = useState(0);
  if (!on) return null;
  return (
    <Animated.View entering={SlideInDown.duration(260)} exiting={SlideOutDown.duration(200)} style={styles.screen}>
      <Game key={round} again={() => setRound(r => r + 1)} {...props} />
    </Animated.View>
  );
}

function Game({ width, height, safe, again }) {
  const nr = useRef(useHotel.getState().haus.level).current;
  const [level] = useState(() => getLevel(nr));
  const board = useRef(null);
  if (!board.current) board.current = newBoard(level);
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
  const busy = useRef(false), alive = useRef(true), fx = useRef(0), told = useRef(false);
  const gems = useHotel(s => s.gems);
  const reserve = Object.values(useHotel(s => s.haus.booster)).some(Boolean);

  useEffect(() => { if (globalThis.__haus) globalThis.__haus.raetsel = { b, moves, busy, w: level.w, h: level.h }; }, [b, level]);   // only with #test
  useEffect(() => { alive.current = true; learn('raetsel'); return () => { alive.current = false; }; }, []);
  // leaving or losing still counts the stones for the requests, once
  const report = useCallback((won) => {
    if (told.current) return 0;
    told.current = true;
    return useHotel.getState().raetselEnde({ won, movesLeft: b.left ?? 0, count: b.count, used: b.used });
  }, [b]);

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

  const run = useCallback(async (phases) => {
    busy.current = true;
    for (const p of phases) {
      if (!alive.current) return;
      setView({ snap: p.snap, from: p.from ?? null });
      if (p.type === 'burst') {
        const fresh = p.effects.slice(0, 14).map(e => ({ ...e, key: fx.current++ }));
        if (fresh.length) {
          buzz('Medium');
          setEffects(e => [...e, ...fresh]);
          setTimeout(() => { if (alive.current) setEffects(e => e.filter(x => !fresh.includes(x))); }, 380);
        } else buzz('Light');
        const word = CHEER[Math.min(5, p.round)];
        if (word) { setCheer(word); setTimeout(() => { if (alive.current) setCheer(null); }, 900); }
      }
      await sleep(T[p.type] + (p.type === 'burst' && p.effects.length ? 70 : 0));
    }
    busy.current = false;
  }, []);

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
      setState('sieg');
      buzz('Heavy');
    } else if (b.zuege <= 0) setState('aus');
  }, [b, report, run]);

  const act = useCallback(async (phases) => { setPicked(null); setTipp(null); await run(phases); await after(); }, [run, after]);

  const aimAt = (i) => {
    const kind = aim, phases = boost(b, kind, i);
    setAim(null);
    if (phases) { useHotel.getState().useBooster(kind); act(phases); }
  };
  const onSwap = (i, j) => {
    if (busy.current || state !== 'spiel') return;
    if (aim) { aimAt(i); return; }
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
    report(false);
    useUi.setState({ raetsel: false });
    if (sheet) useUi.getState().openSheet(sheet);
  };
  const more = () => {
    if (!useHotel.getState().spendGems(MORE_MOVES.gems)) return;
    b.zuege += MORE_MOVES.moves;
    setView({ snap: snapshot(b), from: null });
    setState('spiel');
  };

  // Kathi stands on the board where the screen is tall enough
  const tall = height - safe.top - safe.bottom > 730;
  const cell = Math.floor(Math.min((width - 20) / level.w, (height - safe.top - safe.bottom - (tall ? 330 : 286)) / level.h));
  const says = aim === 'mopp' ? 'Tippe ein Feld an, das der Mopp wegwischen soll.' : aim ? 'Tippe ein Feld an. Der Wind fegt Reihe und Spalte leer.' : tipp;
  const { snap } = view;
  return (
    <View style={styles.fill}>
      <LinearGradient colors={['#1b1040', '#3a1f6e', '#7a3a78']} style={StyleSheet.absoluteFill} />
      <View style={{ height: safe.top }} />
      <View style={styles.head}>
        <Pressable onPress={() => leave()} accessibilityLabel="Zurück ins Hotel" style={styles.exit} hitSlop={8}><Icon name="arrow-left-bold" size={24} color="#fff" /></Pressable>
        <View style={styles.title}>
          <Txt size={19}>Rätsel {level.nr}</Txt>
          {level.schwer && <View style={styles.hard}><Icon name="skull" size={13} color="#fff" /><Txt size={12}>Knifflig</Txt></View>}
        </View>
        <View style={[styles.moves, snap.zuege <= 4 && state === 'spiel' && styles.movesLow]} accessibilityLabel={`${snap.zuege} Züge übrig`}><Txt size={26}>{snap.zuege}</Txt><Txt size={11}>Züge</Txt></View>
      </View>
      <View style={styles.goals}>{Object.entries(snap.ziele).map(([goal, n]) => <Goal key={goal} goal={goal} n={n} />)}</View>

      <View style={styles.stage}>
        {tall && <Kathi cheer={cheer || state === 'finale'} />}
        {says && (
          <Animated.View entering={ZoomIn.springify().damping(12)} exiting={FadeOut.duration(120)} style={styles.bubble}>
            <Text style={styles.says}>{says}</Text>
          </Animated.View>
        )}
      </View>
      <View style={styles.middle}>
        <View style={styles.frame}>
          <Brett level={level} snap={snap} from={view.from} effects={effects} cell={cell} onSwap={onSwap} onTap={onTap} hint={hint} picked={picked} aim={aim} />
          {cheer && <Animated.View key={cheer} entering={ZoomIn.springify().damping(8)} exiting={FadeOut.duration(200)} pointerEvents="none" style={styles.cheer}><Txt size={36} color="#ffe08a">{cheer}</Txt></Animated.View>}
          {state === 'finale' && <Animated.View entering={ZoomIn.springify().damping(8)} pointerEvents="none" style={styles.cheer}><Txt size={40} color="#ffe08a">Geschafft!</Txt></Animated.View>}
        </View>
      </View>

      <View style={[styles.foot, { paddingBottom: safe.bottom + 8 }]}>
        <View style={styles.boosters}>
          {['mopp', 'besen'].map(kind => <Booster key={kind} kind={kind} on={aim === kind} onPress={() => !busy.current && state === 'spiel' && setAim(aim === kind ? null : kind)} />)}
        </View>
        {!reserve && <Txt size={13} color="#e6dcff" style={styles.center}>Neue Helfer bekommst du für Aufträge.</Txt>}
      </View>

      {state === 'sieg' && (
        <Card>
          <Irrlicht size={130} />
          <Txt size={27} style={styles.center}>Irrlicht gefangen!</Txt>
          <Txt size={16} color="#e6dcff" style={styles.center}>Bring damit ein Stück Farbe zurück ins Hotel.</Txt>
          <View style={styles.prize}><Icon name="circle-multiple" size={22} color="#ffc94a" /><Txt size={20} color="#ffd24a">+{fmt(coins)}</Txt></View>
          <GameButton grad="green" onPress={() => leave('herrichten')} style={styles.btn}><Txt size={20}>Herrichten</Txt></GameButton>
          <GameButton grad="purple" onPress={again} style={styles.btn}><Txt size={17}>Nächstes Rätsel</Txt></GameButton>
        </Card>
      )}
      {state === 'aus' && (
        <Card>
          <Image source={FIGURES['gespenst-muede']} style={styles.sad} resizeMode="contain" />
          <Txt size={25} style={styles.center}>Keine Züge mehr!</Txt>
          <View style={styles.goals}>{Object.entries(snap.ziele).filter(([, n]) => n > 0).map(([goal, n]) => <Goal key={goal} goal={goal} n={n} />)}</View>
          <GameButton grad="green" onPress={() => { report(false); again(); }} style={styles.btn}><Txt size={20}>Noch mal</Txt></GameButton>
          <GameButton grad="purple" disabled={gems < MORE_MOVES.gems} onPress={more} style={styles.btn}>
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
  cheer: { position: 'absolute', alignSelf: 'center' },
  foot: { minHeight: 96, flex: 0.7, justifyContent: 'center', gap: 6, paddingHorizontal: 12 },
  boosters: { flexDirection: 'row', justifyContent: 'center', gap: 22 },
  booster: { width: 72, height: 72, borderRadius: 20, backgroundColor: '#4d358c', borderWidth: 3, borderColor: '#8a66d8', alignItems: 'center', justifyContent: 'center' },
  boosterOn: { borderColor: '#ffc94a' },
  boosterImg: { width: 56, height: 56 },
  off: { opacity: 0.4 },
  count: { position: 'absolute', right: -7, top: -7, minWidth: 24, height: 24, borderRadius: 12, backgroundColor: '#1f9a4c', borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  kathi: { width: 84, height: 105, marginBottom: -5 },
  says: { fontFamily: FONT, fontSize: 16, lineHeight: 20, color: '#3a2570' },
  bubble: { flex: 1, backgroundColor: '#fff8e6', borderRadius: 16, borderWidth: 3, borderColor: '#ffc94a', padding: 9, marginBottom: 8 },
  back: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(18, 10, 40, 0.72)', alignItems: 'center', justifyContent: 'center', padding: 22, zIndex: 100 },
  card: { width: '100%', maxWidth: 340, backgroundColor: '#3a2570', borderRadius: 26, borderWidth: 3, borderColor: '#8a66d8', padding: 20, alignItems: 'center', gap: 10 },
  prize: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  btn: { minWidth: 220, minHeight: 50, justifyContent: 'center' },
  sad: { width: 110, height: 137, marginTop: -30 },
  quiet: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 20 },
});
