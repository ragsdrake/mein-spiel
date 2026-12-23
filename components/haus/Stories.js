/** The card with the next part of a guest's story. The logbook is in Steckbrief.js. */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { FIGURES } from './bilder';
import { HEALED_BONUS } from '../../game/haus/data';
import { useHaus } from '../../game/haus/sim';
import { STORIES } from '../../game/haus/stories';
import GameButton from '../hud/GameButton';
import Txt from '../hud/Txt';
import { stile } from './thema';

function Card({ children, button, onPress }) {
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.back}>
      <Animated.View entering={ZoomIn.springify().damping(12)} style={styles.card}>
        {children}
        <GameButton grad="green" onPress={onPress} style={styles.btn}><Txt size={19}>{button}</Txt></GameButton>
      </Animated.View>
    </Animated.View>
  );
}

export function StoryPopup() {
  const story = useHaus(s => s.story);
  if (!story) return null;
  const st = STORIES[story.type];
  const last = story.part === 2;
  return (
    <Card button={last ? 'Hurra!' : 'Gute Besserung!'} onPress={() => useHaus.setState({ story: null })}>
      <Image source={FIGURES[`${story.type}-${['muede', 'froh', 'buh'][story.part]}`]} style={styles.big} resizeMode="contain" />
      <Txt size={23} style={styles.center}>{st.name}</Txt>
      <Txt size={14} color="#ffc94a">{last ? 'Der Spuk ist zurück!' : `Geschichte ${story.part + 1} von 3`}</Txt>
      <Txt size={16} color="#e6dcff" style={styles.center}>{st.parts[story.part]}</Txt>
      <View style={styles.reward}>
        <Icon name="diamond-stone" size={20} color="#c79bff" /><Txt size={17} color="#d9bcff">+{last ? 10 : 3}</Txt>
        {last && <Txt size={16} color="#8dffb0">Einnahmen +{HEALED_BONUS * 100} % für immer</Txt>}
      </View>
    </Card>
  );
}

const styles = stile(T => ({
  center: { textAlign: 'center' },
  back: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(18, 10, 40, 0.66)', alignItems: 'center', justifyContent: 'center', padding: 22, zIndex: 100 },
  card: { width: '100%', maxWidth: 360, backgroundColor: T.box, borderRadius: 26, borderWidth: 3, borderColor: T.rand, padding: 20, alignItems: 'center', gap: 10 },
  big: { width: 128, height: 160, marginTop: -34 },
  btn: { marginTop: 6, minWidth: 180, minHeight: 50, justifyContent: 'center' },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 8 },
}));
