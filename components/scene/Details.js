/**
 * Small props that make the public areas feel lived-in: grandfather clock,
 * bookshelf, rugs, luggage trolley, coat stand, candles on the room
 * dividers, cobwebs, pumpkins and paintings. Each piece is its own sprite.
 */

import { Part } from './parts';
import { Candle, Cobweb, GOLD, Painting } from './Props';
import { Ball, Box, Cyl, M, Rock } from './primitives';
import { useTheme } from './theme';

function Clock() {
  const { palette } = useTheme();
  const wood = M(palette.woodDark);
  return (
    <group>
      <Box p={[0, 0.9, 0]} s={[0.5, 1.8, 0.36]} mat={wood} />
      <Box p={[0, 1.9, 0]} s={[0.58, 0.24, 0.42]} mat={M(palette.wood)} />
      <Cyl p={[0, 1.45, 0.19]} rt={0.17} h={0.03} seg={14} r={[Math.PI / 2, 0, 0]} mat={M('#fff6e6')} />
      <Box p={[0, 1.48, 0.21]} s={[0.02, 0.12, 0.01]} mat={M('#3a3440')} cast={false} />
      <Box p={[0.04, 1.45, 0.21]} s={[0.09, 0.02, 0.01]} mat={M('#3a3440')} cast={false} />
      <Box p={[0, 0.75, 0.185]} s={[0.26, 0.7, 0.02]} mat={M('#f6e2b0', { opacity: 0.6 })} cast={false} />
      <Ball p={[0, 0.6, 0.18]} rad={0.07} w={8} hs={6} mat={GOLD()} />
    </group>
  );
}

function Bookshelf() {
  const { palette } = useTheme();
  const books = ['#f49a62', '#8ac8e8', '#c9a4f4', '#8cd6a8', '#f6d27a', '#f08aa0'];
  return (
    <group>
      <Box p={[0, 0.9, -0.02]} s={[1.1, 1.8, 0.36]} mat={M(palette.woodDark)} />
      {[0.4, 0.9, 1.4].map((y, row) => (
        <group key={y}>
          <Box p={[0, y - 0.14, 0.12]} s={[1.0, 0.04, 0.2]} mat={M(palette.wood)} cast={false} />
          {Array.from({ length: 7 }, (_, i) => (
            <Box key={i} p={[-0.42 + i * 0.14, y + 0.04, 0.12]} s={[0.1, 0.3 - ((i + row) % 3) * 0.05, 0.2]}
              mat={M(books[(i + row * 2) % books.length])} cast={false} />
          ))}
        </group>
      ))}
      <Ball p={[0.3, 1.94, 0.04]} rad={0.12} w={8} hs={6} sc={[1.2, 0.9, 1]} c="#f49a62" />
    </group>
  );
}

function FloorLamp() {
  return (
    <group>
      <Cyl p={[0, 0.03, 0]} rt={0.16} h={0.06} seg={10} c="#4a4058" />
      <Cyl p={[0, 0.7, 0]} rt={0.03} h={1.4} seg={6} c="#4a4058" />
      <Cyl p={[0, 1.45, 0]} rt={0.16} rb={0.28} h={0.3} seg={10} mat={M('#fff1d0', { emissive: '#ffc87a', intensity: 0.7 })} />
    </group>
  );
}

function LuggageCart() {
  const gold = GOLD();
  return (
    <group>
      <Box p={[0, 0.2, 0]} s={[0.9, 0.06, 0.5]} mat={M('#b03a4e')} />
      {[-0.4, 0.4].map(x => <Cyl key={x} p={[x, 0.75, 0]} rt={0.03} h={1.1} seg={6} mat={gold} />)}
      <Cyl p={[0, 1.3, 0]} rt={0.03} h={0.84} seg={6} r={[0, 0, Math.PI / 2]} mat={gold} />
      {[[-0.32, -0.18], [0.32, -0.18], [-0.32, 0.18], [0.32, 0.18]].map(([x, z]) => (
        <Cyl key={`${x}${z}`} p={[x, 0.08, z]} rt={0.07} h={0.05} seg={8} r={[Math.PI / 2, 0, 0]} c="#3a3440" />
      ))}
      <Box p={[-0.15, 0.45, 0]} s={[0.42, 0.44, 0.3]} mat={M('#8ac8e8')} />
      <Box p={[0.22, 0.4, 0.02]} s={[0.3, 0.34, 0.26]} mat={M('#f6d27a')} />
      <Box p={[0.05, 0.78, 0]} s={[0.36, 0.22, 0.24]} mat={M('#c9a4f4')} />
    </group>
  );
}

function CoatStand() {
  return (
    <group>
      <Cyl p={[0, 0.04, 0]} rt={0.18} h={0.06} seg={8} c="#4a4058" />
      <Cyl p={[0, 0.85, 0]} rt={0.035} h={1.7} seg={6} c="#7a5a4a" />
      <Box p={[0.12, 1.4, 0]} s={[0.26, 0.5, 0.12]} r={[0, 0, -0.15]} mat={M('#6a5ab0')} />
      <Cyl p={[-0.1, 1.72, 0]} rt={0.14} rb={0.16} h={0.12} seg={10} c="#3a3048" />
      <Cyl p={[-0.1, 1.82, 0]} rt={0.09} h={0.16} seg={10} c="#3a3048" />
    </group>
  );
}

function Pumpkins() {
  return (
    <group>
      <Rock p={[0, 0.2, 0]} rad={0.24} sc={[1.2, 0.85, 1]} c="#f49a62" />
      <Rock p={[0.3, 0.13, 0.15]} rad={0.15} sc={[1.2, 0.85, 1]} c="#f6b07a" />
      <Cyl p={[0, 0.42, 0]} rt={0.03} h={0.1} seg={5} c="#5a8a3a" />
    </group>
  );
}

function Rug({ w, d, color, edge }) {
  return (
    <group>
      <Box p={[0, 0.02, 0]} s={[w, 0.02, d]} mat={M(edge)} cast={false} />
      <Box p={[0, 0.03, 0]} s={[w - 0.24, 0.02, d - 0.24]} mat={M(color)} cast={false} />
    </group>
  );
}

export default function Details() {
  const { palette } = useTheme();
  return (
    <group>
      {/* lounge corner */}
      <Part id="det-clock" position={[0.35, 0, 10.3]} rotation={[0, Math.PI / 2, 0]}><Clock /></Part>
      <Part id="det-shelf" position={[0.3, 0, 11.5]} rotation={[0, Math.PI / 2, 0]}><Bookshelf /></Part>
      <Part id="det-lamp" position={[1.7, 0, 11.75]}><FloorLamp /></Part>
      <Part id="det-rug-lounge" kind="flat" position={[3.0, 0, 10.9]}><Rug w={2.6} d={2.0} color={palette.rug} edge={palette.rugHi} /></Part>
      <Part id="det-rug-lobby" kind="flat" position={[6.8, 0, 10.3]}><Rug w={3.6} d={2.6} color={palette.zoneLounge} edge={palette.wallTop} /></Part>
      {/* reception */}
      <Part id="det-cart" position={[9.05, 0, 11.65]} rotation={[0, -0.3, 0]}><LuggageCart /></Part>
      <Part id="det-coat" position={[8.85, 0, 8.4]}><CoatStand /></Part>
      <Part id="det-pumpkins-desk" position={[11.15, 0, 8.0]}><Pumpkins /></Part>
      {/* bar */}
      <Part id="det-pumpkins-bar" position={[4.7, 0, 6.9]}><Pumpkins /></Part>
      {/* candles on the room-divider ends along the corridor */}
      {[3.5, 6.5, 9.5].map(x => (
        <Part key={x} id={`det-candle-${x}`} position={[x, 1.26, 3.05]}><Candle p={[0, 0, 0]} h={0.2} /></Part>
      ))}
      {/* paintings and cobwebs on the back wall above the rooms */}
      <Part id="det-painting-l" kind="decal" position={[0.04, 1.9, 11.0]} rotation={[0, Math.PI / 2, 0]}>
        <Painting p={[0, 0, 0]} hue={palette.zoneBar} />
      </Part>
      <Part id="det-web-1" kind="decal" position={[0.05, 2.45, 9.95]} rotation={[0, Math.PI / 2, 0]}>
        <Cobweb p={[0, 0, 0]} r={[0, 0, Math.PI / 4]} s={0.8} />
      </Part>
    </group>
  );
}
