/** The three traits of a room and the levels that add them (inside the upgrade card). */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { ROOMS, TRAITS, TRAIT_LEVELS } from '../../game/haus/data';
import { FONT } from '../hud/theme';
import { stile } from './thema';

export default function TraitTrack({ room, level }) {
  return (
    <View>
      <Text style={styles.title}>WAS DIESES ZIMMER BIETET</Text>
      <View style={styles.row}>
        {ROOMS[room].traits.map((t, i) => {
          const has = level >= TRAIT_LEVELS[i];
          return (
            <View key={t} style={[styles.box, has && { borderColor: TRAITS[t].color, opacity: 1 }]}>
              <View style={[styles.dot, { backgroundColor: has ? TRAITS[t].color : '#6a6480' }]}>
                <Icon name={TRAITS[t].icon} size={20} color="#fff" />
              </View>
              <Text style={[styles.name, !has && styles.off]}>{TRAITS[t].name}</Text>
              <Text style={styles.lvl}>{has ? 'vorhanden' : `ab Level ${TRAIT_LEVELS[i]}`}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = stile(T => ({
  title: { fontFamily: FONT, fontSize: 14, color: '#ffc94a', marginTop: 4, marginBottom: 6 },
  row: { flexDirection: 'row', gap: 8 },
  box: { flex: 1, alignItems: 'center', gap: 3, borderRadius: 14, borderWidth: 2, borderColor: 'transparent', backgroundColor: T.karte, opacity: 0.75, paddingVertical: 8 },
  dot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: FONT, fontSize: 14, color: '#fff' },
  off: { color: T.matt },
  lvl: { fontSize: 12, color: T.matt },
}));
