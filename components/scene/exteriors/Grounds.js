/**
 * Shared hotel grounds in front of every building, coloured by the theme:
 * paved entrance path with red carpet and awning, hedges with flower beds
 * along the facade, benches and lanterns, a big hotel sign showing the
 * star rating, and a small parking lot beside the garden.
 */

import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { STREET, starsFor } from '../../../game/config';
import useHotel from '../../../game/store';
import { PopIn } from '../anim';
import { GOLD } from '../Props';
import { Ball, Blob, Box, Cone, Cyl, M, Rock, Sprite, rand } from '../primitives';
import { useTheme } from '../theme';

const Y = -0.5;               // garden ground level

function Hedge({ from, to, h = 0.55, t = 0.5, flowers = true, seed = 0 }) {
  const { palette } = useTheme();
  const green = palette.hedge ?? '#27452f';
  const FLOWERS = palette.flowers ?? ['#ff7a1a', '#a86af0'];
  const [x0, z0] = from;
  const [x1, z1] = to;
  const len = Math.hypot(x1 - x0, z1 - z0);
  const along = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const n = Math.floor(len / 0.45);
  return (
    <group>
      <Box p={[cx, Y + h / 2, cz]} s={along ? [len, h, t] : [t, h, len]} c={green} />
      <Box p={[cx, Y + h + 0.03, cz]} s={along ? [len - 0.1, 0.06, t - 0.1] : [t - 0.1, 0.06, len - 0.1]} c={green} cast={false} />
      {flowers && Array.from({ length: n }, (_, i) => {
        const k = (i + 0.5) / n;
        const x = x0 + (x1 - x0) * k + (along ? 0 : (rand(i + seed) - 0.5) * 0.25);
        const z = z0 + (z1 - z0) * k + (along ? (rand(i + seed) - 0.5) * 0.25 : 0);
        return (
          <Ball key={i} p={[x, Y + h + 0.08, z]} rad={0.08} w={5} hs={3}
            mat={glowFlower(FLOWERS[Math.floor(rand(i * 3 + seed) * FLOWERS.length)])} cast={false} />
        );
      })}
    </group>
  );
}

/** Night flowers glow a little so the beds read in the dark. */
const glowFlower = (c) => M(c, { emissive: c, intensity: 0.35 });

/** Glowing jack-o'-lantern (carved face lit from inside). */
function JackOLantern({ p, r = 0, s = 1 }) {
  const face = M('#ffd24a', { emissive: '#ff9a1a', intensity: 1.6 });
  return (
    <group position={p} rotation={[0, r, 0]} scale={s}>
      <Rock p={[0, 0.24, 0]} rad={0.3} sc={[1.15, 0.85, 1]} c="#e8661a" />
      <Cyl p={[0, 0.52, 0]} rt={0.04} h={0.12} seg={5} c="#3a5a22" />
      {/* eyes + grin facing +z */}
      <Cone p={[-0.1, 0.3, 0.27]} rad={0.06} h={0.02} seg={3} r={[Math.PI / 2, 0, 0]} mat={face} cast={false} />
      <Cone p={[0.1, 0.3, 0.27]} rad={0.06} h={0.02} seg={3} r={[Math.PI / 2, 0, 0]} mat={face} cast={false} />
      <Box p={[0, 0.17, 0.27]} s={[0.22, 0.05, 0.02]} mat={face} cast={false} />
      <Sprite p={[0, 0.3, 0.1]} size={1.2} color="#ff9a1a" opacity={0.45} />
      <Blob p={[0, 0.02, 0]} size={0.8} />
    </group>
  );
}

/** Themed light along the path: pumpkins for the spooky hotels, lamps elsewhere. */
function PathLight({ p, r }) {
  const { id, palette } = useTheme();
  if (id === 'nachtruh' || id === 'dracula') return <JackOLantern p={p} r={r} s={0.8} />;
  return (
    <group position={p}>
      <Cyl p={[0, 0.2, 0]} rt={0.1} rb={0.14} h={0.4} seg={6} c="#3a3440" />
      <Box p={[0, 0.5, 0]} s={[0.22, 0.24, 0.22]} mat={M(palette.window, { emissive: palette.windowGlow, intensity: 1.4 })} />
      <Sprite p={[0, 0.5, 0]} size={1.1} color={palette.windowGlow} opacity={0.45} />
    </group>
  );
}

function Bench({ p, r = 0 }) {
  const { palette } = useTheme();
  return (
    <group position={p} rotation={[0, r, 0]}>
      <Box p={[0, 0.4, 0]} s={[1.3, 0.08, 0.42]} mat={M(palette.wood)} />
      <Box p={[0, 0.72, -0.19]} s={[1.3, 0.3, 0.06]} mat={M(palette.wood)} />
      {[-0.55, 0.55].map(x => (
        <Box key={x} p={[x, 0.2, 0]} s={[0.08, 0.4, 0.4]} c="#3a3440" />
      ))}
      <Blob p={[0, 0.02, 0]} size={1.4} />
    </group>
  );
}

function Lantern({ p }) {
  return (
    <group position={p}>
      <Cyl p={[0, 0.05, 0]} rt={0.14} h={0.1} seg={6} c="#3a3440" />
      <Cyl p={[0, 0.7, 0]} rt={0.04} h={1.3} seg={5} c="#3a3440" />
      <Box p={[0, 1.45, 0]} s={[0.26, 0.3, 0.26]} mat={M('#fff3c0', { emissive: '#ffb04a', intensity: 1.4 })} />
      <Sprite p={[0, 1.45, 0]} size={1.6} color="#ffb04a" opacity={0.4} />
      <Cone p={[0, 1.68, 0]} rad={0.22} h={0.18} seg={4} r={[0, Math.PI / 4, 0]} c="#3a3440" />
      <Blob p={[0, 0.02, 0]} size={0.5} />
    </group>
  );
}

function Topiary({ p }) {
  return (
    <group position={p}>
      <Box p={[0, 0.22, 0]} s={[0.45, 0.44, 0.45]} c="#d8d0c8" />
      <Rock p={[0, 0.72, 0]} rad={0.32} detail={0} c="#2e4a32" />
      <Rock p={[0, 1.12, 0]} rad={0.2} detail={0} c="#36563a" />
      <Blob p={[0, 0.02, 0]} size={0.8} />
    </group>
  );
}

/** Hotel sign by the sidewalk: bulb frame, accent board and the star rating. */
function HotelSign({ p }) {
  const { palette, pm, id } = useTheme();
  const stars = useHotel(s => starsFor(s.hotels[id]?.totalEarned ?? 0, pm));
  const bulbs = useRef([]);
  useFrame(({ clock }) => {
    const t = Math.floor(clock.elapsedTime * 4);
    bulbs.current.forEach((b, i) => { if (b) b.visible = (i + t) % 3 !== 0; });
  });
  const frame = [];
  for (let i = 0; i < 9; i++) frame.push([-1.2 + i * 0.3, 0.62], [-1.2 + i * 0.3, -0.62]);
  for (let i = 1; i < 4; i++) frame.push([-1.3, -0.62 + i * 0.31], [1.3, -0.62 + i * 0.31]);
  return (
    <group position={p}>
      {[-0.95, 0.95].map(x => <Box key={x} p={[x, 0.7, 0]} s={[0.14, 1.4, 0.14]} c="#3a3440" />)}
      <group position={[0, 2.0, 0]}>
        <Box s={[2.8, 1.45, 0.2]} mat={M(palette.woodDark)} />
        <Box p={[0, 0, 0.11]} s={[2.5, 1.15, 0.04]} mat={M(palette.rugHi)} cast={false} />
        {/* star rating */}
        {[0, 1, 2, 3, 4].map(i => (
          <group key={i} position={[-0.9 + i * 0.45, -0.18, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
            <Cone rad={0.17} h={0.05} seg={5} mat={i < stars ? GOLD() : M('#2a2436')} cast={false} />
          </group>
        ))}
        <Box p={[0, 0.3, 0.14]} s={[1.9, 0.26, 0.03]} mat={M('#ffffff')} cast={false} />
        {frame.map(([x, y], i) => (
          <Ball key={i} ref={el => { bulbs.current[i] = el; }} p={[x, y, 0.12]} rad={0.05} w={5} hs={3}
            mat={M('#fff6c0', { emissive: '#ffe070', intensity: 1 })} cast={false} />
        ))}
      </group>
      <Blob p={[0, 0.02, 0]} size={2.4} />
    </group>
  );
}

export default function Grounds({ wing = 0 }) {
  const { palette } = useTheme();
  const carpet = M(palette.carpet ?? '#d8344a');
  const z0 = 12.4, z1 = STREET.walk;
  return (
    <group>
      {/* paved entrance path with curbs + red carpet */}
      <Box p={[13, Y + 0.02, (z0 + z1) / 2]} s={[2.2, 0.05, z1 - z0]} mat={M(palette.path)} cast={false} />
      {[11.85, 14.15].map(x => (
        <Box key={x} p={[x, Y + 0.06, (z0 + z1) / 2]} s={[0.12, 0.12, z1 - z0]} mat={M(palette.wallTop)} cast={false} />
      ))}
      <Box p={[13, Y + 0.05, 14.1]} s={[1.2, 0.02, 3.4]} mat={carpet} cast={false} />
      {[12.38, 13.62].map(x => (
        <Box key={x} p={[x, Y + 0.055, 14.1]} s={[0.05, 0.02, 3.4]} mat={GOLD()} cast={false} />
      ))}

      {/* striped entrance awning */}
      <PopIn position={[12.9, 0, 13.2]} delay={1.5}>
        {[-1.05, 1.05].map(x => (
          <group key={x}>
            <Cyl p={[x, 0.9 + Y, 0.9]} rt={0.05} h={2.8} seg={6} mat={GOLD()} />
          </group>
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <Box key={i} p={[-1.08 + i * 0.36, 2.35, 0.2]} s={[0.36, 0.08, 1.7]} r={[-0.18, 0, 0]}
            mat={M(i % 2 ? '#ffffff' : palette.rugHi)} />
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <Box key={`v${i}`} p={[-1.08 + i * 0.36, 2.12, 1.05]} s={[0.36, 0.22, 0.04]} mat={M(i % 2 ? '#ffffff' : palette.rugHi)} cast={false} />
        ))}
      </PopIn>

      {/* hedges + flower beds along the facade */}
      <Hedge from={[0.2, 12.95]} to={[10.9, 12.95]} seed={1} />
      {!wing && <Hedge from={[14.95, 1]} to={[14.95, 11.6]} seed={5} />}
      {wing > 0 && wing < 8 && <Hedge from={[14.95, wing + 0.9]} to={[14.95, 11.6]} seed={5} />}
      {wing > 8 && <Hedge from={[14.9, wing + 0.9]} to={[20.4, wing + 0.9]} seed={9} />}
      {/* low hedge between garden and sidewalk, open at the path */}
      <Hedge from={[-2.1, 16.35]} to={[11.6, 16.35]} h={0.4} t={0.36} seed={3} />
      <Hedge from={[14.4, 16.35]} to={[(wing ? 22.3 : 16.3), 16.35]} h={0.4} t={0.36} seed={7} />

      {/* lights along the path, sign and a pumpkin pile beside it */}
      {[13.4, 15.2].map((z, i) => (
        <group key={z}>
          <PathLight p={[11.65, Y, z]} r={0.5 + i * 0.3} />
          <PathLight p={[14.35, Y, z]} r={-0.4 - i * 0.2} />
        </group>
      ))}
      <HotelSign p={[15.6, Y, 14.9]} />
      <JackOLantern p={[15.0, Y, 15.9]} r={-0.6} />
      <JackOLantern p={[16.1, Y, 15.8]} r={-0.2} s={0.7} />
      <Bench p={[(wing ? 18.5 : 15.9), Y, 12.7]} r={Math.PI} />
      <Lantern p={[(wing ? 20.5 : 16.2), Y, 11.9]} />
      <Topiary p={[(wing ? 21.6 : 15.7), Y, 2.0]} />
    </group>
  );
}
