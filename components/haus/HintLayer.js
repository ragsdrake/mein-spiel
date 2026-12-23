/** A hand and one short sentence, only for things the player has not done yet. */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing, FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { ROOMS } from '../../game/haus/data';
import { SCHURKE } from '../../game/haus/stories';
import { haus } from '../../game/haus/sim';
import Txt from '../hud/Txt';
import { VORHANG } from './bilder';

const TEXT = {
  ziehen: 'Zieh den müden Gast in das Zimmer mit demselben Zeichen!',
  buh:    'Erholt! Tippe es an: Buh!',
  putzen: 'Igitt, Schleim! Tippe das Zimmer an.',
  bar:    'Durst! Tippe den Gast an der Bar an.',
  ausbau: 'Genug Münzen! Tippe das Zimmer an und bau es aus.',
  raetsel: 'Nur ein Zimmer ist noch ganz! Löse ein Rätsel und fang Irrlichter. Sie bauen das Haus wieder auf.',
  herrichten: 'Du hast Irrlichter! Tippe unten auf Herrichten.',
  auftrag: 'Ein Auftrag ist fertig! Hol dir links oben die Belohnung.',
  vorhang: 'Gleich geht die Sonne auf! Tippe jedes Zimmer an und zieh den Vorhang zu.',
};

export default function HintLayer({ hint, s, left }) {
  const { key, target } = hint;
  const glas = target.fenster != null ? VORHANG[ROOMS[target.fenster].id].glas : null;
  const g = target.guest != null ? haus.guests.get(target.guest) : null;
  const from = glas ? [(glas[0] + glas[2]) / 2, glas[3]] : g ? [g.x, g.y - 70] : target.room != null ? [ROOMS[target.room].bed[0], ROOMS[target.room].bed[1] - 40] : null;
  const to = key === 'ziehen' ? [ROOMS[target.room].bed[0], ROOMS[target.room].bed[1] - 60] : from;
  const k = useSharedValue(0);
  useEffect(() => {
    k.value = 0;
    k.value = withRepeat(key === 'ziehen'
      ? withSequence(withDelay(250, withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.cubic) })), withDelay(350, withTiming(0, { duration: 1 })))
      : withSequence(withTiming(1, { duration: 420 }), withTiming(0, { duration: 420 })), -1);
  }, [k, key]);
  const fx = (from?.[0] ?? 0) * s, fy = (from?.[1] ?? 0) * s, tx = (to?.[0] ?? 0) * s, ty = (to?.[1] ?? 0) * s;
  const drags = key === 'ziehen';
  const hand = useAnimatedStyle(() => (drags
    ? { transform: [{ translateX: fx + (tx - fx) * k.value }, { translateY: fy + (ty - fy) * k.value }] }
    : { transform: [{ translateX: fx }, { translateY: fy + 10 * k.value }] }));
  // the sentence sits just below (or above) what it talks about
  const textY = key === 'auftrag' ? 560 * s : key === 'raetsel' || key === 'herrichten' ? 1290 * s : drags ? 850 * s : key === 'spuk' ? 1290 * s : key === 'buh' ? fy + 74 : key === 'bar' ? fy - 150 : fy + 82;
  return (
    <View pointerEvents="none" style={styles.layer}>
      {from && <Animated.View style={[styles.hand, hand]}><Icon name="hand-pointing-up" size={46} color="#fff" style={styles.shadow} /></Animated.View>}
      <Animated.View key={key} entering={FadeIn} exiting={FadeOut} style={[styles.text, { top: textY, left: -left + 28, right: -left + 28 }]}>
        <Txt size={17} style={styles.center}>{key === 'spuk' ? `${SCHURKE.name} ${SCHURKE.will}! Drück unten auf SPUK!` : TEXT[key]}</Txt>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFillObject, zIndex: 80 },
  hand: { position: 'absolute', left: -14, top: 0 },
  shadow: { textShadowColor: '#1a0f3a', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 5 },
  text: { position: 'absolute', backgroundColor: 'rgba(42, 24, 84, 0.94)', borderRadius: 16, borderWidth: 2, borderColor: '#ffc94a', paddingHorizontal: 14, paddingVertical: 10 },
  center: { textAlign: 'center' },
});
