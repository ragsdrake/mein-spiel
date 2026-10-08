/**
 * Live-event UI: the banner under the money panel (LIVE tag, countdown,
 * progress to the next reward), the event sheet with milestones, and the
 * animated "new event" announcement.
 */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  BounceIn, Easing, FadeIn, FadeOut, SlideInLeft, ZoomIn, useAnimatedStyle, useSharedValue, withRepeat,
  withSequence, withTiming,
} from 'react-native-reanimated';
import { ITEM_POINTS, MILESTONES, currentEvent, formatLeft, nextEvent } from '../../game/events';
import useHotel from '../../game/store';
import useUi from '../../game/ui';
import GameButton from './GameButton';
import { C, GRAD } from './theme';
import Txt from './Txt';

function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

function nextMilestone(points) {
  return MILESTONES.find(m => m.points > points) ?? MILESTONES[MILESTONES.length - 1];
}

/** Square event icon with the event colour and a soft pulse. */
function EventIcon({ ev, size = 40 }) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(withSequence(withTiming(1.08, { duration: 600 }), withTiming(1, { duration: 600 })), -1);
  }, [pulse]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  return (
    <Animated.View style={[styles.icon, { width: size, height: size, borderRadius: size * 0.28, backgroundColor: ev.color }, style]}>
      <Icon name={ev.icon} size={size * 0.62} color="#ffffff" />
    </Animated.View>
  );
}

export function EventBanner() {
  const now = useNow();
  const ev = currentEvent(now);
  const e = useHotel(s => s.eventProgress());
  const openSheet = useUi(s => s.openSheet);
  const claimable = MILESTONES.some((m, i) => e.points >= m.points && !e.claimed.includes(i));
  const next = nextMilestone(e.points);
  const prevPts = MILESTONES.filter(m => m.points <= e.points).pop()?.points ?? 0;
  const k = Math.min(1, (e.points - prevPts) / Math.max(1, next.points - prevPts));
  return (
    <Animated.View entering={SlideInLeft.delay(600).springify().damping(14)}>
      <Pressable onPress={() => openSheet('event')} style={({ pressed }) => [styles.banner, pressed && styles.pressed]}>
        <EventIcon ev={ev} size={38} />
        <View style={styles.bannerText}>
          <View style={styles.row}>
            <View style={styles.live}><Txt size={10}>LIVE</Txt></View>
            <Txt size={13} numberOfLines={1}>{ev.name}</Txt>
          </View>
          <View style={styles.bar}><View style={[styles.barFill, { width: `${Math.round(k * 100)}%`, backgroundColor: ev.color }]} /></View>
          <View style={styles.row}>
            <Icon name="timer-sand" size={11} color="#cfe0ff" />
            <Txt size={11} color="#cfe0ff">{formatLeft(ev.end - now)}</Txt>
          </View>
        </View>
        {claimable && <View style={styles.dot} />}
      </Pressable>
    </Animated.View>
  );
}

/** Content of the event sheet (rendered inside BuildSheet). */
export function EventTab() {
  const now = useNow();
  const ev = currentEvent(now);
  const nx = nextEvent(now);
  const e = useHotel(s => s.eventProgress());
  const claim = useHotel(s => s.eventClaim);
  return (
    <View style={styles.tab}>
      <LinearGradient colors={[ev.color, ev.dark]} style={styles.hero}>
        <EventIcon ev={ev} size={58} />
        <View style={styles.heroText}>
          <Txt size={22}>{ev.name}</Txt>
          <Txt size={13} color="#ffffff">{ev.text}</Txt>
          <View style={styles.row}>
            <Icon name="timer-sand" size={14} color="#fff" />
            <Txt size={13}>noch {formatLeft(ev.end - now)}</Txt>
          </View>
        </View>
      </LinearGradient>
      <View style={styles.pointsRow}>
        <Icon name="star-four-points" size={22} color={ev.color} />
        <Txt size={20}>{e.points} Event-Punkte</Txt>
      </View>
      <Txt size={12} color={C.muted} style={styles.hint}>
        Tippe auf {ev.itemName} im Hotel (+{ITEM_POINTS}) – jeder zahlende Gast bringt +1.
      </Txt>
      {MILESTONES.map((m, i) => {
        const done = e.claimed.includes(i);
        const ready = e.points >= m.points && !done;
        return (
          <View key={i} style={[styles.milestone, ready && { borderColor: C.gold }]}>
            <View style={[styles.msNum, { backgroundColor: e.points >= m.points ? ev.color : C.cardLight }]}>
              <Txt size={14}>{m.points}</Txt>
            </View>
            <View style={styles.bannerText}>
              <Txt size={15}>{m.label}</Txt>
              <View style={styles.bar}>
                <View style={[styles.barFill, { width: `${Math.round(Math.min(1, e.points / m.points) * 100)}%`, backgroundColor: ev.color }]} />
              </View>
            </View>
            {done ? <Icon name="check-circle" size={28} color={C.green} />
              : (
                <GameButton grad={ready ? 'green' : 'grey'} disabled={!ready} onPress={() => claim(i)} style={styles.claim}>
                  <Txt size={14}>Holen</Txt>
                </GameButton>
              )}
          </View>
        );
      })}
      <View style={styles.next}>
        <Icon name="calendar-arrow-right" size={18} color={C.muted} />
        <Txt size={12} color={C.muted}>Danach: {nx.name} · Trophäen: {e.trophies ?? 0}</Txt>
      </View>
    </View>
  );
}

/** Announcement when a new event run starts (or on the first launch with events). */
export function EventStartPopup() {
  const ev = currentEvent();
  const seen = useHotel(s => s.eventProgress().seen);
  const seenComic = useHotel(s => s.seenComic);
  const markSeen = useHotel(s => s.eventSeen);
  const openSheet = useUi(s => s.openSheet);
  const [ready, setReady] = useState(false);
  const spin = useSharedValue(0);
  useEffect(() => {
    // wait until the intro and the camera swoop are over
    const t = setTimeout(() => setReady(true), 6500);
    spin.value = withRepeat(withTiming(360, { duration: 12000, easing: Easing.linear }), -1);
    return () => clearTimeout(t);
  }, [spin]);
  const rays = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  if (!ready || !seenComic || seen === ev.key) return null;
  const close = (open) => { markSeen(); if (open) openSheet('event'); };
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.backdrop}>
      <Animated.View pointerEvents="none" style={[styles.rays, rays]}>
        {Array.from({ length: 12 }, (_, i) => (
          <View key={i} style={[styles.ray, { backgroundColor: ev.color, transform: [{ rotate: `${i * 15}deg` }] }]} />
        ))}
      </Animated.View>
      <Animated.View entering={ZoomIn.springify().damping(10)} style={styles.card}>
        <LinearGradient colors={GRAD.panel} style={[StyleSheet.absoluteFill, { borderRadius: 22 }]} />
        <Animated.View entering={BounceIn.delay(200)} style={styles.liveBig}><Txt size={16}>LIVE-EVENT</Txt></Animated.View>
        <Animated.View entering={BounceIn.delay(350)}><EventIcon ev={ev} size={84} /></Animated.View>
        <Animated.View entering={ZoomIn.delay(500).springify()}><Txt size={28} style={styles.center}>{ev.name}</Txt></Animated.View>
        <Txt size={14} color={C.muted} style={styles.center}>{ev.text}</Txt>
        <Txt size={13} color={C.gold} style={styles.center}>Nur {formatLeft(ev.end - Date.now())} – sammle Punkte für Belohnungen!</Txt>
        <View style={styles.actions}>
          <GameButton grad="green" onPress={() => close(true)} style={styles.btn}><Txt size={16}>Los geht&apos;s!</Txt></GameButton>
          <GameButton grad="grey" onPress={() => close(false)} style={styles.btn}><Txt size={16}>Später</Txt></GameButton>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  banner: {
    marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingVertical: 6,
    borderRadius: 14, backgroundColor: 'rgba(20, 28, 60, 0.78)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.18)', width: 196,
  },
  pressed: { transform: [{ scale: 0.96 }] },
  bannerText: { flex: 1, gap: 3 },
  icon: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#1f2447' },
  live: { backgroundColor: '#ff3b5c', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 },
  bar: { height: 7, borderRadius: 4, backgroundColor: 'rgba(0,0,0,0.35)', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  dot: { position: 'absolute', top: -4, right: -4, width: 14, height: 14, borderRadius: 7, backgroundColor: '#ff3b5c', borderWidth: 2, borderColor: '#fff' },
  tab: { gap: 8 },
  hero: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 16, borderWidth: 2, borderColor: C.border, alignItems: 'center' },
  heroText: { flex: 1, gap: 4 },
  pointsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4, marginLeft: 4 },
  hint: { marginHorizontal: 4 },
  milestone: {
    flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 14,
    borderWidth: 2, borderColor: C.border, backgroundColor: 'rgba(255,255,255,0.06)',
  },
  msNum: { width: 48, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.border },
  claim: { minWidth: 72 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, marginLeft: 4 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(8, 4, 20, 0.62)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  rays: { position: 'absolute', width: 900, height: 900, alignItems: 'center', justifyContent: 'center', opacity: 0.25 },
  ray: { position: 'absolute', width: 70, height: 900 },
  card: {
    width: '100%', maxWidth: 360, borderRadius: 24, borderWidth: 3, borderColor: C.border,
    padding: 20, paddingTop: 30, alignItems: 'center', gap: 8,
  },
  liveBig: { position: 'absolute', top: -16, backgroundColor: '#ff3b5c', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 4, borderWidth: 3, borderColor: C.border },
  center: { textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  btn: { minWidth: 110 },
});
