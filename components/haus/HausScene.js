/**
 * The dollhouse on screen: one picture, figures on top, one layer that takes
 * every touch. Dragging a waiting guest into a room is the main action;
 * tapping the guest and then the room does the same.
 */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef } from 'react';
import { Image, PanResponder, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn, FadeOut, ZoomIn, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { FLUGZIEL, HOUSE, PERSONAL, SCHRITTE } from './bilder';
import { STAFF_HIRE_COST, attractionCost, barUpgradeCost } from '../../game/config';
import { fmt } from '../../game/format';
import { currentEvent } from '../../game/events';
import { ATTRACTIONS, BAR, HAUS, IMG, LOBBY, PM, ROOMS, TRAITS, VILLAIN, traitsOf } from '../../game/haus/data';
import { drag, drop, haus, learn, press, starteUnfall, step, tap, useHaus } from '../../game/haus/sim';
import { SONNE } from '../../game/haus/sonnenhotel';
import { SCHURKE } from '../../game/haus/stories';
import useHotel from '../../game/store';
import { testStand } from '../../game/ton';
import useUi from '../../game/ui';
import Txt from '../hud/Txt';
import { FONT } from '../hud/theme';
import { Behind, Guest, Walker } from './Figures';
import { Farbe, Flug, Truemmer } from './Farbe';
import HintHand from './HintHand';
import { Room } from './Rooms';
import Morgen from './Morgen';
import { place, schirmY, sicht, views } from './views';
import { Wetter } from './Wetter';
import { UnfallImHaus, behebe, diebOrt } from './Zwischenfall';

// browser tests (tools/haus/spieltest.js) look inside through this hook
if (globalThis.location?.hash === '#test') globalThis.__haus = { haus, useHotel, useHaus, useUi, starteUnfall, SONNE, testStand, sicht };

const buzz = (kind = 'Light') => {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle[kind]).catch(() => {});
};

/** One pass over everything that moves (called every frame). */
function draw(s) {
  const t = haus.time;
  for (const g of haus.guests.values()) {
    const held = haus.drag?.id === g.id && haus.drag.moved;
    let y = g.y, r = 0, sx = 1, sy = 1;
    const wave = Math.sin(t * 2.6 + g.phase);
    if (held) { r = Math.sin(t * 9) * 0.10; sx = sy = 1.12; }
    else if (g.state === 'ruht') {
      const k = Math.min(1, (t - g.landed) / 0.45);
      const squash = Math.sin(k * Math.PI * 2) * (1 - k) * 0.28;
      sx = 1 + squash; sy = 1 - squash + wave * 0.018 * k;
    } else if (g.state === 'buh') { const k = Math.min(1, (0.9 - g.timer) / 0.18); sx = sy = 1 + 0.32 * Math.sin(Math.min(1, k) * Math.PI * 0.5); r = Math.sin(t * 40) * 0.05; }
    else if (g.state === 'bereit') { y -= Math.abs(Math.sin(t * 5)) * 16; }
    else { y -= 7 + wave * 7; if (g.path.length) r = (g.dir ?? 0) * 0.10; }
    if (haus.spook > 0) { r = Math.sin(t * 38 + g.phase) * 0.08; sx = sy = 1.15; }
    place(g.id, s, { x: g.x, y, a: g.alpha, r, sx, sy, p: g.progress });
  }
  const c = haus.cleaner;
  place('modrine', s, { x: c.x, y: c.y, a: c.alpha, r: c.working ? Math.sin(t * 8) * 0.06 : c.path.length ? Math.sin(t * 8) * 0.04 : 0 });
  const v = haus.villain;
  if (v) place('sonne', s, { x: v.x, y: v.y - (v.path.length ? Math.abs(Math.sin(t * (v.state === 'flieht' ? 18 : 8))) * 12 : 0), a: v.alpha, r: v.path.length ? Math.sin(t * 10) * 0.05 : 0 });
}

/** The thief tiptoes and the bats flutter; called with the rest. */
function drawUnfall(s) {
  for (const b of haus.unfall?.tiere ?? []) place(`tier${b.id}`, s, { x: b.x, y: b.y - 30 + Math.sin(haus.time * 7 + b.phase) * 14, a: 1, r: Math.sin(haus.time * 5 + b.phase) * 0.15, sx: b.dir });
  const d = diebOrt();
  if (d) place('dieb', s, { x: d.x, y: d.y - Math.abs(Math.sin(haus.time * 9)) * 8, a: d.alpha, r: Math.sin(haus.time * 9) * 0.07, sx: d.dir < 0 ? -1 : 1 });
}

function Float({ f, s }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withTiming(1, { duration: f.kind === 'jackpot' ? 2300 : 1200 }); }, [k, f.kind]);
  const style = useAnimatedStyle(() => ({ opacity: k.value < 0.7 ? 1 : (1 - k.value) / 0.3, transform: [{ translateY: -46 * k.value }, { scale: Math.min(1, 0.5 + k.value * 5) }] }));
  const color = { perfekt: '#8dffb0', gut: '#ffe08a', naja: '#ffb0a6', coin: '#ffd24a', jackpot: '#ffd24a', info: '#fff', kalt: '#9fd4ff' }[f.kind];
  const money = f.kind === 'coin' || f.kind === 'jackpot';
  return (
    <Animated.View pointerEvents="none" style={[styles.float, { left: f.x * s - 90, top: f.y * s - 14 }, style]}>
      {money && <Icon name="circle-multiple" size={f.kind === 'jackpot' ? 34 : 18} color="#ffd24a" />}
      <Txt size={f.kind === 'jackpot' ? 38 : money ? 20 : 18} color={color}>{money ? `+${fmt(f.text)}` : f.text}</Txt>
    </Animated.View>
  );
}

function Item({ item, s }) {
  const up = useSharedValue(0);
  useEffect(() => { up.value = withRepeat(withSequence(withTiming(-7, { duration: 420 }), withTiming(0, { duration: 420 })), -1); }, [up]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: up.value }] }));
  const ev = currentEvent();
  const tip = item.kind === 'tip';
  return (
    <Animated.View pointerEvents="none" entering={ZoomIn} exiting={FadeOut.duration(150)} style={[styles.item, { left: item.x * s - 17, top: (item.y - 24) * s - 17 }]}>
      <Animated.View style={[styles.coin, { backgroundColor: tip ? '#f0b429' : ev.dark }, style]}>
        <Icon name={item.icon ?? (tip ? 'hand-coin' : ev.icon)} size={21} color="#fff" />
      </Animated.View>
    </Animated.View>
  );
}

/** Small round "you could build this" badges for staff and attractions. */
function Offer({ x, y, s, icon, cost }) {
  const can = useHotel(st => st.coins >= cost);
  return (
    <View pointerEvents="none" style={[styles.offer, { left: x * s - 60, top: y * s - 15 }]}>
      <View style={[styles.offerIn, can && styles.offerOn]}><Icon name={icon} size={15} color="#fff" /><Txt size={13}>{fmt(cost)}</Txt></View>
    </View>
  );
}

/** How far above the picture one may pull it down: the edge stays behind the plank. */
const LUFT = 48, RAND = 175;

export default function HausScene({ s, left, top, hoehe, oben }) {
  const { guests, rooms, items, floats, drag: dragId, selected, villain, spook, cleaner, hint } = useHaus();
  const fresh = useUi(st => Boolean(st.fresh || st.stilwahl || st.sheet));   // no hints while a colour returns or a menu is open
  const hs = useHotel(st => st.hotels[HAUS]);
  const box = useRef(null);
  const origin = useRef({ x: 0, y: 0 });
  const scale = useRef(s);
  // pushing the house: 0 shows the garden, `weit` the top of the roof
  const weit = Math.max(0, LUFT + oben - top);
  const roll = useRef({ v: 0, ziel: null, von: 0, finger: null, vorher: null });
  const hoch = useSharedValue(0);
  const rolle = useRef(() => {});
  useEffect(() => {
    scale.current = s;
    rolle.current = (y) => { sicht.y = Math.max(0, Math.min(weit, y)); hoch.value = sicht.y; };
    Object.assign(sicht, { s, left, top, hoehe, rolle: rolle.current });
    rolle.current(sicht.y);
  }, [s, left, top, hoehe, weit, hoch]);
  useEffect(() => { sicht.y = 0; hoch.value = 0; }, [hoch]);
  const rollStyle = useAnimatedStyle(() => ({ transform: [{ translateY: hoch.value }] }));

  useEffect(() => {
    let raf, last = null;
    const frame = (ts) => {
      raf = requestAnimationFrame(frame);
      const dt = last == null ? 0.016 : Math.min(0.25, (ts - last) / 1000);
      last = ts;
      const r = roll.current;
      if (haus.drag?.moved && r.finger) {   // a guest held near the edge takes the house along
        const [px, py] = r.finger, auf = RAND + oben - py, ab = py - (hoehe - 70);
        if (auf > 0 || ab > 0) {
          rolle.current(sicht.y + (auf > 0 ? Math.min(1, auf / 70) : -Math.min(1, ab / 70)) * 460 * dt);
          drag((px - origin.current.x) / scale.current, (py - origin.current.y - sicht.y) / scale.current);
        }
      } else if (r.ziel != null) {
        const d = r.ziel - sicht.y; rolle.current(sicht.y + d * Math.min(1, dt * 7));
        if (Math.abs(d) < 1) r.ziel = null;
      } else if (r.v) {
        rolle.current(sicht.y + r.v * dt); r.v *= Math.exp(-4.5 * dt);
        if (Math.abs(r.v) < 12) r.v = 0;
      }
      const ui = useUi.getState();
      // the hotel waits during the film, a puzzle and every full screen
      if (ui.raetsel || ui.buehne || !useHotel.getState().haus.intro) return;
      haus.halt = Boolean(useUi.getState().sheet);
      step(dt);
      draw(scale.current);
      drawUnfall(scale.current);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); views.clear(); };
  }, [hoehe, oben]);

  // Browsers send a mouse click after every touch; it would close the card
  // that the same tap has just opened.
  useEffect(() => {
    const el = box.current;
    if (Platform.OS !== 'web' || !el?.addEventListener) return undefined;
    const stop = (e) => { if (e.cancelable) e.preventDefault(); };
    el.addEventListener('touchend', stop, { passive: false });
    return () => el.removeEventListener('touchend', stop);
  }, []);

  const measure = () => box.current?.measureInWindow?.((x, y) => { origin.current = { x, y }; });

  const pan = useMemo(() => {
    const at = (e, g) => {
      const n = e.nativeEvent;
      const px = g && g.moveX ? g.moveX : n.pageX, py = g && g.moveY ? g.moveY : n.pageY;
      roll.current.finger = [px, py];
      return [(px - origin.current.x) / scale.current, (py - origin.current.y - sicht.y) / scale.current];
    };
    const moved = (g) => Math.abs(g.dx) + Math.abs(g.dy) > 9;
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => { measure(); Object.assign(roll.current, { v: 0, ziel: null, von: sicht.y }); if (press(...at(e))) buzz(); },
      onPanResponderMove: (e, g) => {
        if (haus.drag) { if (haus.drag.moved || moved(g)) drag(...at(e, g)); } else if (moved(g)) { roll.current.vorher = null; rolle.current(roll.current.von + g.dy); }
      },
      onPanResponderRelease: (e, g) => {
        if (haus.drag?.moved) { if (drop(...at(e, g)) === 'ok') buzz('Medium'); return; }
        if (moved(g)) { haus.drag = null; roll.current.v = Math.max(-1800, Math.min(1800, g.vy * 1000)); return; }
        const res = tap(...at(e));
        if (res.done) buzz(res.done === 'spuk' ? 'Heavy' : 'Light');
        if (res.unfall) behebe(res.unfall);
        if (res.sheet) useUi.getState().openSheet(res.sheet);
        if (res.open) {
          const { index } = res;
          useUi.getState().openUpgrade(res.open, index);
          if (res.open === 'room') {
            learn('ausbau');
            const lvl = useHotel.getState().hotels[HAUS].rooms[index];
            const now = traitsOf(index, Math.max(1, lvl)).map(t => TRAITS[t].name).join(', ');
            useUi.setState({ target: { kind: 'room', index, traits: true, text: `Hier ist es ${now}. Gäste mit diesem Wunsch erholen sich schneller und zahlen mehr.` } });
          } else if (res.open === 'reception') {
            useUi.setState({ target: { kind: 'reception', text: 'Ausbauen lockt schneller neue Gäste an. ' + PERSONAL.reception[1] + ' bringt Gäste ins passende Zimmer, wenn du gerade nicht schaust.' } });
          }
        }
      },
      onPanResponderTerminate: () => { if (haus.drag) drop(-999, -999); },
    });
  }, []);

  // the house trembles during the great spook
  const shake = useSharedValue(0);
  useEffect(() => {
    if (spook) shake.value = withSequence(...Array.from({ length: 22 }, (_, i) => withTiming((i % 2 ? -1 : 1) * 7 * (1 - i / 22), { duration: 55 })), withTiming(0, { duration: 40 }));
  }, [spook, shake]);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }, { translateY: shake.value * 0.4 }] }));

  // bring what matters into view: the job just done, a mishap, a hint, the windows at sunrise
  const neu = useUi(st => st.fresh), unfall = useHaus(st => st.unfall?.room), morgens = useHaus(st => st.tag?.phase === 'warnung');
  const stil = useUi(st => st.stilwahl);
  const zeig = hint?.key !== 'ziehen' && (hint?.target?.room ?? null);
  useEffect(() => {
    const R = roll.current, hin = (y) => { R.vorher ??= sicht.y; R.ziel = Math.max(0, Math.min(weit, y)); };
    const mitte = (y) => hin(hoehe * 0.42 - top - y * s);
    const da = (y) => schirmY(y) > RAND + oben && schirmY(y) < hoehe - 60;
    const r = unfall ?? (zeig === false ? null : zeig), zimmer = r == null ? null : (ROOMS[r].rect[1] + ROOMS[r].rect[3]) / 2;
    if (neu) { const [, y0, , y1] = SCHRITTE[neu.key].box; mitte(neu.area === 'haus' ? FLUGZIEL[neu.step][1] : (y0 + y1) / 2); }
    else if (stil) return;
    else if (morgens) hin(oben + 118 - top - 474 * s);
    else if (zimmer != null) { if (!da(zimmer)) mitte(zimmer); }
    else if (R.vorher != null) { R.ziel = R.vorher; R.vorher = null; }   // and back to where the player was
  }, [neu, stil, unfall, morgens, zeig, weit, hoehe, oben, top, s]);

  const held = guests.find(g => g.id === (dragId && haus.drag?.moved ? dragId : selected));
  return (
    <View ref={box} onLayout={measure} style={[styles.stage, { left, top, width: IMG.w * s, height: IMG.h * s }]} {...pan.panHandlers}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, rollStyle]}>
      <Animated.View style={[StyleSheet.absoluteFill, shakeStyle]}>
        <Image source={HOUSE} style={{ width: IMG.w * s, height: IMG.h * s }} fadeDuration={0} />
        <Farbe s={s} />
        <Truemmer s={s} />
        <Morgen s={s} />
        <Wetter s={s} />
        <UnfallImHaus s={s} />
        {ROOMS.map((_, i) => <Room key={i} i={i} s={s} dirty={rooms[i].dirty} taken={rooms[i].taken} wishes={held?.wishes} />)}
        {hs.staff.reception > 0
          ? <Behind figure={PERSONAL.reception[0]} x={LOBBY.desk[0]} foot={LOBBY.desk[1]} cut={LOBBY.deskTop} s={s} />
          : <Offer x={LOBBY.desk[0]} y={LOBBY.deskTop - 50} s={s} icon="skull" cost={STAFF_HIRE_COST.reception * PM} />}
        {hs.staff.bar > 0 && <Behind figure={PERSONAL.bar[0]} x={BAR.keeper[0]} foot={BAR.keeper[1]} cut={BAR.counterTop} s={s} />}
        {hs.barLevel === 0 && (
          <View style={[styles.closed, { left: BAR.rect[0] * s, top: BAR.rect[1] * s, width: (BAR.rect[2] - BAR.rect[0]) * s, height: (BAR.rect[3] - BAR.rect[1]) * s }]} />
        )}
        {hs.barLevel === 0 && <Offer x={(BAR.rect[0] + BAR.rect[2]) / 2} y={1864} s={s} icon={HAUS === 'dracula' ? 'glass-wine' : 'glass-cocktail'} cost={barUpgradeCost(0, PM)} />}
        {hs.attractions.map((l, i) => l === 0 && hs.barLevel > 0 && <Offer key={i} x={ATTRACTIONS[i][0]} y={ATTRACTIONS[i][1]} s={s} icon="hammer" cost={attractionCost(i, 0, PM)} />)}
        {cleaner && <Walker id="modrine" figure={PERSONAL.cleaner[0]} s={s} zIndex={15} />}
        {guests.map(g => <Guest key={g.id} guest={g} s={s} scare={spook} picked={g.id === held?.id} />)}
        {villain && <Walker id="sonne" figure={villain.state === 'flieht' ? `${SCHURKE.figur}-angst` : SCHURKE.figur} s={s} zIndex={35} />}
        {villain?.line && (
          <Animated.View entering={ZoomIn} style={[styles.speech, VILLAIN[0] < IMG.w / 2 ? { left: 90 * s, top: 1804 * s } : { right: 90 * s, top: 1804 * s }]}><Text style={styles.speechText}>{villain.line}</Text></Animated.View>
        )}
        <Flug s={s} />
        {items.map(i => <Item key={i.id} item={i} s={s} />)}
        {floats.map(f => <Float key={f.id} f={f} s={s} />)}
        {hint && !fresh && <HintHand hint={hint} s={s} />}
      </Animated.View>
      </Animated.View>
      {spook && (
        <Animated.View pointerEvents="none" entering={FadeIn.duration(120)} exiting={FadeOut.duration(400)} style={[styles.dark, { top: -top, height: hoehe }]}>
          <Animated.View entering={ZoomIn.springify().damping(6)} style={{ marginBottom: hoehe * 0.2 }}><Txt size={76} color="#d9c4ff">BUUUH!</Txt></Animated.View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { position: 'absolute', ...(Platform.OS === 'web' ? { touchAction: 'none', userSelect: 'none', cursor: 'pointer' } : null) },
  float: { position: 'absolute', width: 180, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center', zIndex: 70 },
  item: { position: 'absolute', zIndex: 45 },
  coin: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  offer: { position: 'absolute', width: 120, alignItems: 'center', zIndex: 8 },
  offerIn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(28, 20, 52, 0.8)', borderRadius: 13, paddingHorizontal: 9, paddingVertical: 4 },
  offerOn: { backgroundColor: '#1f9a4c' },
  closed: { position: 'absolute', backgroundColor: 'rgba(28, 20, 52, 0.5)', zIndex: 4 },
  speech: { position: 'absolute', maxWidth: 210, backgroundColor: '#fff', borderRadius: 14, borderWidth: 2, borderColor: '#ff8a2e', padding: 9, zIndex: 46 },
  speechText: { fontFamily: FONT, fontSize: 15, color: '#2a1f48' },
  dark: { position: 'absolute', left: 0, right: 0, backgroundColor: 'rgba(60, 20, 120, 0.38)', alignItems: 'center', justifyContent: 'center', zIndex: 65 },
});
