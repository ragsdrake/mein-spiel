/**
 * Dev tool: /export?hotel=nachtruh
 * Builds a hotel's 3D model (the modelling source of the pre-rendered
 * sprites) and exposes `window.__exportGLB()` which returns it as a binary
 * glTF (base64). tools/sprites/ drives this with Playwright and renders the
 * result in Blender. Not linked from the game.
 */

import { Canvas, useThree } from '@react-three/fiber';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import Character, { FLOATING } from '../components/scene/Blocky';
import { Construction } from '../components/scene/anim';
import Hotel from '../components/scene/Hotel';
import { Vehicle } from '../components/scene/Street';
import { Part } from '../components/scene/parts';
import { RENDER_MODE } from '../components/scene/primitives';
import { ThemeContext } from '../components/scene/theme';
import { intro } from '../game/fx';
import { getHotel } from '../game/hotels';
import useHotel from '../game/store';

RENDER_MODE.export = true;
intro.hold = false;

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function Probe() {
  const { scene } = useThree();
  useEffect(() => {
    window.__exportGLB = async (name) => {
      const root = name ? scene.getObjectByName(name) : scene;
      const glb = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: true });
      return toBase64(glb);
    };
    window.__exportReady = true;
  }, [scene]);
  return null;
}

// ─── character sheet: every guest/staff model in every pose and direction ────
const CHAR_SCALE = 1.2;
const WALK = [0.6, 0.2, -0.6, -0.2];
/** Limited-frame animation set (stepped playback in components/iso/draw.js). */
const GUEST_POSES = [
  ['idle', { swing: 0 }],
  ...WALK.map((w, i) => [`walk${i}`, { swing: w }]),
  ...WALK.map((w, i) => [`carry${i}`, { swing: w, arms: [-w * 0.8, 0.05], prop: 'suitcase' }]),
  ['sit', { sit: true }],
  ['lie', { swing: 0 }],
];
const STAFF_PROP = { reception: 'clipboard', cleaner: 'mop', bar: 'tray' };
const staffPoses = (role) => [
  ['idle', { swing: 0 }],
  ...WALK.map((w, i) => [`walk${i}`, { swing: w }]),
  ['work0', { swing: 0, arms: [-1.25, -0.55], prop: STAFF_PROP[role] }],
  ['work1', { swing: 0, arms: [-0.55, -1.25], prop: STAFF_PROP[role] }],
  ...(role === 'reception' ? [
    ['clip0', { swing: 0, arms: [0, -0.95], prop: 'clipboard' }],
    ['clip1', { swing: 0, arms: [-0.5, -0.95], prop: 'clipboard' }],
  ] : []),
];
const DIRS = [['pz', 0], ['px', Math.PI / 2], ['nz', Math.PI], ['nx', -Math.PI / 2]];

function CharacterSheet({ def }) {
  const defs = [
    ...def.guests,
    ...Object.entries(def.staff).map(([role, st]) => ({ ...st, id: `staff-${role}` })),
  ];
  const cells = [];
  defs.forEach((d, row) => {
    const floats = FLOATING.has(d.model);
    const poses = d.id.startsWith('staff-') ? staffPoses(d.id.slice(6)) : GUEST_POSES;
    poses.forEach(([pose, p], pi) => {
      if (floats && pose !== 'idle') return;
      DIRS.forEach(([dir, ry], di) => {
        const x = (pi * 4 + di) * 3;
        const z = row * 3;
        const motion = { current: { moving: false, pose: p } };
        const lie = pose === 'lie';
        cells.push(
          <Part key={`${d.id}-${pose}-${dir}`} id={`char-${d.id}-${pose}-${dir}`} station="char"
            extra={{ ox: x, oz: z }} position={[x, 0, z]} rotation={[0, ry, 0]}>
            <group rotation={[lie ? -Math.PI / 2 : 0, 0, 0]} position={[0, 0, lie ? 0.55 : 0]} scale={CHAR_SCALE}>
              <Character def={d} motion={motion} />
            </group>
          </Part>,
        );
      });
    });
  });
  // traffic cars (two driving directions) and the construction sites
  const row = defs.length;
  (def.palette.cars ?? []).forEach((color, i) => {
    [['px', 0], ['nx', Math.PI]].forEach(([dir, ry], di) => {
      const x = (i * 2 + di) * 4;
      const z = row * 3 + 2;
      cells.push(
        <Part key={`car${i}${dir}`} id={`char-car${i}-idle-${dir}`} station="char" extra={{ ox: x, oz: z }}
          position={[x, 0, z]} rotation={[0, ry, 0]}>
          <Vehicle color={color} />
        </Part>,
      );
    });
  });
  [['room', 2.8, 2.8, 2], ['bar', 5.2, 1.9, 1.8], ['attr', 2.6, 2.6, 2.4]].forEach(([kind, w, d, h], i) => {
    const x = i * 8;
    const z = row * 3 + 8;
    cells.push(
      <Part key={`build-${kind}`} id={`char-build-${kind}-idle-pz`} station="char" extra={{ ox: x, oz: z }} position={[x, 0, z]}>
        <Construction w={w} d={d} h={h} />
      </Part>,
    );
  });
  return cells;
}

// ─── comic intro scenes (rendered with ink outlines in tools/sprites/comic.py) ─
const COMIC = {
  1: { level: 0, cast: [['car', 8.6, 18.2, Math.PI / 2, '#3a2a4e'], ['gespenst', 11.2, 18.0, 0, 'carry1']] },
  2: { level: 1, cast: [['gespenst', 12.9, 13.9, 0, 'carry1'], ['suitcase', 13.5, 14.1, -0.3]] },
  3: { level: 1, cast: [['staff-reception', 9.2, 9.6, Math.PI / 2, 'work0'], ['poltergeist', 11.0, 9.8, -Math.PI / 2, 'idle']] },
  4: { level: 10, cast: [
    ['gespenst', 12.9, 14.6, 0, 'idle'], ['poltergeist', 11.2, 10.4, -1.6, 'idle'], ['banshee', 6.2, 8.4, 0.4, 'idle'],
    ['graf', 8.6, 6.4, 3.1, 'idle'], ['koenigin', 4.4, 9.6, 1.2, 'idle'], ['staff-reception', 9.2, 9.6, Math.PI / 2, 'idle'],
    ['staff-bar', 6.8, 4.5, 0, 'work1'], ['staff-cleaner', 4.2, 3.9, 1.6, 'walk0'], ['ritter', 12.6, 12.4, 0.2, 'idle'],
  ] },
};

function ComicCast({ def, scene }) {
  const all = [...def.guests, ...Object.entries(def.staff).map(([role, st]) => ({ ...st, id: `staff-${role}`, role }))];
  return scene.cast.map(([id, x, z, ry, pose], i) => {
    if (id === 'car') return <group key={i} position={[x, -0.5, z]} rotation={[0, ry - Math.PI / 2, 0]}><Vehicle color={pose} /></group>;
    if (id === 'suitcase') {
      return (
        <group key={i} position={[x, 0.22, z]} rotation={[0, ry, 0]}>
          <mesh><boxGeometry args={[0.5, 0.44, 0.22]} /><meshStandardMaterial color="#e86a86" /></mesh>
        </group>
      );
    }
    const d = all.find(g => g.id === id) ?? def.guests[0];
    const p = (d.role ? staffPoses(d.role) : GUEST_POSES).find(([n]) => n === pose)?.[1] ?? { swing: 0 };
    const floats = FLOATING.has(d.model);
    return (
      <group key={i} position={[x, floats ? 0.3 : 0, z]} rotation={[0, ry, 0]} scale={CHAR_SCALE}>
        <Character def={d} motion={{ current: { moving: false, pose: p } }} />
      </group>
    );
  });
}

export default function ExportScreen() {
  const { hotel = 'nachtruh', level: levelParam = '10', doors, chars, comic } = useLocalSearchParams();
  const level = comic ? String(COMIC[comic].level) : levelParam;
  RENDER_MODE.doorsOpen = doors === 'open';
  const def = getHotel(hotel);
  const [ready] = useState(() => {
    const lvl = Number(level);
    useHotel.setState(s => ({
      activeHotel: def.id,
      hotels: {
        ...s.hotels,
        [def.id]: {
          ...s.hotels[def.id],
          unlocked: true,
          rooms: def.rooms.map(() => lvl),
          barLevel: lvl, receptionLevel: Math.max(1, lvl), attractions: [0, 1, 2].map(() => Math.min(3, lvl)),
        },
      },
    }));
    return true;
  });
  if (!ready) return null;
  return (
    <View style={styles.root}>
      <Canvas orthographic camera={{ position: [60, 60, 60], zoom: 14 }} style={styles.root}>
        <ThemeContext.Provider value={def}>
          <ambientLight intensity={1} />
          <group name="hotel">
            {chars ? <CharacterSheet def={def} /> : <Hotel />}
            {comic && <ComicCast def={def} scene={COMIC[comic]} />}
          </group>
          <Probe />
        </ThemeContext.Provider>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: '#222' } });
