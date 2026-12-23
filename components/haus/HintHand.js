/** A hand in the house that shows where to touch; the words come from the host (Anleitung.js). */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { ROOMS } from '../../game/haus/data';
import { haus } from '../../game/haus/sim';
import { VORHANG } from './bilder';

/** The point in the picture a hint is about, or null when it is about a button. */
export function hintOrt({ target }) {
  const glas = target?.fenster != null ? VORHANG[ROOMS[target.fenster].id].glas : null;
  const g = target?.guest != null ? haus.guests.get(target.guest) : null;
  return glas ? [(glas[0] + glas[2]) / 2, glas[3]] : g ? [g.x, g.y - 70] : target?.room != null ? [ROOMS[target.room].bed[0], ROOMS[target.room].bed[1] - 40] : null;
}

export default function HintHand({ hint, s }) {
  const drags = hint.key === 'ziehen', from = hintOrt(hint);
  const to = drags ? [ROOMS[hint.target.room].bed[0], ROOMS[hint.target.room].bed[1] - 60] : from;
  const k = useSharedValue(0);
  useEffect(() => {
    k.value = 0;
    k.value = withRepeat(drags
      ? withSequence(withDelay(250, withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.cubic) })), withDelay(350, withTiming(0, { duration: 1 })))
      : withSequence(withTiming(1, { duration: 420 }), withTiming(0, { duration: 420 })), -1);
  }, [k, drags]);
  const fx = (from?.[0] ?? 0) * s, fy = (from?.[1] ?? 0) * s, tx = (to?.[0] ?? 0) * s, ty = (to?.[1] ?? 0) * s;
  const hand = useAnimatedStyle(() => (drags
    ? { transform: [{ translateX: fx + (tx - fx) * k.value }, { translateY: fy + (ty - fy) * k.value }] }
    : { transform: [{ translateX: fx }, { translateY: fy + 10 * k.value }] }));
  if (!from) return null;
  return (
    <View pointerEvents="none" style={styles.layer}>
      <Animated.View style={[styles.hand, hand]}><Icon name="hand-pointing-up" size={46} color="#fff" style={styles.shadow} /></Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFillObject, zIndex: 80 },
  hand: { position: 'absolute', left: -14, top: 0 },
  shadow: { textShadowColor: '#1a0f3a', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 5 },
});
