import React, { useEffect, useState } from 'react';
import {
  BAT_FRAMES,
  BRUTE_SPRITE,
  SKELETON_SPRITE,
} from '../assets/sprites/monsterSprites';
import { CustomSpritesMap, SpriteSlotId } from '../utils/spriteStore';

export const TITLE_BACKDROP_ART = '/src/assets/images/title_dragon_hoard_1797154052724.jpg';

const PALETTE: Record<string, string> = {
  '.': 'transparent',
  K: '#0F111A', // deep outline
  W: '#F8FAFC', // white highlight
  S: '#94A3B8', // steel light
  D: '#475569', // steel dark
  G: '#F59E0B', // gold
  Y: '#FDE047', // bright yellow
  O: '#EA580C', // amber orange
  B: '#3B82F6', // blue tunic
  N: '#1D4ED8', // navy
  E: '#10B981', // emerald
  M: '#047857', // deep green
  R: '#EF4444', // crimson
  C: '#991B1B', // dark red
  P: '#FDBA74', // skin tone
  H: '#78350F', // brown / leather
  L: '#B45309', // light brown
  A: '#38BDF8', // spectral cyan / crystal
  I: '#BAE6FD', // ice cyan
  V: '#7C3AED', // violet
  U: '#334155', // iron slate
  Z: '#1E293B', // obsidian
};

// 8x8 Pixel Grids for Characters & Small Chest (exact 8 columns x 8 rows)
const SPRITE_8X8: Record<'miner' | 'engineer' | 'knight' | 'ghost' | 'small_chest', string[]> = {
  miner: [
    '..GGGG..',
    '.GGYYGG.',
    '.KPPPPK.',
    'SKPPKPK.',
    'SKBBBBK.',
    'K.BBBB.K',
    '..B..B..',
    '..D..D..',
  ],
  engineer: [
    '..HHHH..',
    '.HAAHAA.',
    '..PPPP..',
    '.KEEEEK.',
    '.KEGGEKS',
    '..EEEES.',
    '..D..D..',
    '..K..K..',
  ],
  knight: [
    '..RRRR..',
    '.SSSSSS.',
    '.SKYYKS.',
    '.RSSSSKW',
    '.RSSSSGW',
    '.RDDDD.W',
    '..D..D..',
    '..K..K..',
  ],
  ghost: [
    '..IIII..',
    '.IAAAAI.',
    '.AKAAKA.',
    '.AAAAAA.',
    '.AIIIIA.',
    '.AAAAAA.',
    '.A.AA.A.',
    '........',
  ],
  small_chest: [
    '........',
    '.KKKKKK.',
    'KGGGGGGK',
    'KHYYYYHK',
    'KGGGGGGK',
    'KHHHHHHK',
    '.KKKKKK.',
    '........',
  ],
};

// 16x16 Pixel Grids for Monsters & Treasure (exact 16 columns x 16 rows)
const SPRITE_16X16: Record<
  'kobold' | 'golem' | 'chimera' | 'dragon' | 'treasure' | 'open_chest',
  string[]
> = {
  kobold: [
    '.....GGGGGG.....',
    '....GGYYYYGG....',
    '..KKLLLLLLLLKK..',
    '.KLLLLLLLLLLLLK.',
    '..KLLLKKKKLLLK..',
    '..KLLKYKKYKLLK..',
    '...KLLWWWWLLK...',
    '....KKKKKKKK....',
    '.SSKHHHHHHHHK.AA',
    'SSSKHHGGGGHHKAAI',
    '..DKHHHHHHHHKAA.',
    '...KHHHHHHHHK...',
    '...KLL....LLK...',
    '...KLL....LLK...',
    '..KHHH....HHHK..',
    '................',
  ],
  golem: [
    '...KK......KK...',
    '..KSSK....KSSK..',
    '..KUUUKKKKUUUK..',
    '..KUUUUUUUUUUK..',
    '..KUUROUUORUUK..',
    '..KUUUUGGUUUUK..',
    '.KKUUUUUUUUUUKK.',
    'KUUUUUGGGGUUUUUK',
    'KUUDUUGGGGUDUUDK',
    'KUUDUUUUUUUDUUDK',
    'KSSKUUUUUUUKUUUK',
    'KSSKUUUUUUUKGGGK',
    '.KK.KUU..UUKGGGK',
    '....KUU..UUK.KK.',
    '...KDDDK.KDDDK..',
    '................',
  ],
  chimera: [
    '.KK..........KK.',
    'KSSK..KKKK..KSSK',
    '.KSSKGGGGGGKSSK.',
    '..KGGGOOOOGGGK..',
    '..KGGROOORGGGK..',
    '..KGGWWWWWWGGK..',
    '...KKOOOOOOKK...',
    'OO..KZZZZZZK..EE',
    'OORKZZZZZZZZKEEM',
    '.RKZZZZZZZZZKEK.',
    '..KZZZZZZZZZZK..',
    '..KZZKZZZZKZZK..',
    '..KZZK....KZZK..',
    '..KSSK....KSSK..',
    '..KKKK....KKKK..',
    '................',
  ],
  dragon: [
    '.GG..........GG.',
    'GYYG..KKKK..GYYG',
    '.KRRKRRRRRRKRRK.',
    'KRRRRRKKKKRRRRRK',
    'KCCCRRYKKYRRCCCK',
    'KCCRRRRRRRRRRCCK',
    '.KCCRWWWWWWWRCC.',
    'RR.KKGGGGGGKK.RR',
    'RRRCRGGGGGGCRRRR',
    'RRRCCGGGGGGCCRRR',
    '.RRCCRRRRRRCCRR.',
    '..KCCRRRRRRCCK..',
    '..KCCK....KCCK..',
    '..KGGK....KGGK..',
    '.KYYYK....KYYYK.',
    '................',
  ],
  treasure: [
    '................',
    '................',
    '...KKKKKKKKKK...',
    '..KLLLLLLLLLLK..',
    '.KGGGGGGGGGGGGK.',
    '.KLHHHHHHHHHHLK.',
    '.KGGGGYYYYGGGGK.',
    '.KGGGGYKKYGGGGK.',
    '.KHHHHGGGGHHHHK.',
    '.KHHHHHHHHHHHHK.',
    '.KGGGGGGGGGGGGK.',
    '.KHHHHHHHHHHHHK.',
    '..KKKKKKKKKKKK..',
    '................',
    '................',
    '................',
  ],
  open_chest: [
    '..Y..........Y..',
    '..KKKKKKKKKKKK..',
    '.KLLLLLLLLLLLLK.',
    '.KGGGGGGGGGGGGK.',
    '.KHHHHHHHHHHHHK.',
    '.KKKKYYYYYYKKKK.',
    '.KYYGGRYYEGYYGK.',
    '.KGGYYYYYYYYGGK.',
    '.KGGGGYKKYGGGGK.',
    '.KHHHHGGGGHHHHK.',
    '.KHHHHHHHHHHHHK.',
    '.KGGGGGGGGGGGGK.',
    '.KHHHHHHHHHHHHK.',
    '..KKKKKKKKKKKK..',
    '................',
    '................',
  ],
};

function renderMatrixSvg(rows: string[], size: number) {
  const rects: React.ReactNode[] = [];
  for (let y = 0; y < size; y++) {
    const row = rows[y] ?? '';
    for (let x = 0; x < size; x++) {
      const code = row[x] ?? '.';
      const fill = PALETTE[code];
      if (!fill || fill === 'transparent') continue;
      rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />);
    }
  }
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-full h-full pixelated"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {rects}
    </svg>
  );
}

export type RenderSpriteSlot = SpriteSlotId | 'small_chest' | 'open_chest';

// Monsters drawn from bitmap art (transparent PNGs). 8x8 art is shown 2x inside the 16x16 monster cell.
const BITMAP_MONSTER_SRC: Partial<Record<RenderSpriteSlot, string>> = {
  skeleton: SKELETON_SPRITE,
  brute: BRUTE_SPRITE,
};

// Wing-flap order: down -> level -> up -> level
const BAT_FLAP_ORDER = [0, 1, 2, 1] as const;
const BAT_GLOW =
  'drop-shadow(0 0 1px #ddd6fe) drop-shadow(0 0 5px rgba(167,139,250,0.75))';

const BatFlap: React.FC<{ alt?: string }> = ({ alt }) => {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const id = window.setInterval(() => setStep((n) => (n + 1) % BAT_FLAP_ORDER.length), 140);
    return () => window.clearInterval(id);
  }, []);
  return (
    <img
      src={BAT_FRAMES[BAT_FLAP_ORDER[step]]}
      alt={alt ?? 'Cave Bat'}
      draggable={false}
      className="w-full h-full object-contain pixelated animate-bat-hover"
      style={{ filter: BAT_GLOW }}
    />
  );
};

interface PixelSpriteProps {
  slot: RenderSpriteSlot;
  customSprites?: CustomSpritesMap;
  pixelScale?: number;
  className?: string;
  ghostMode?: boolean;
  alt?: string;
}

export const PixelSprite: React.FC<PixelSpriteProps> = ({
  slot,
  customSprites,
  pixelScale = 5,
  className = '',
  ghostMode = false,
  alt,
}) => {
  const effectiveSlot: RenderSpriteSlot = ghostMode ? 'ghost' : slot;
  const is8x8 =
    effectiveSlot === 'miner' ||
    effectiveSlot === 'engineer' ||
    effectiveSlot === 'knight' ||
    effectiveSlot === 'ghost' ||
    effectiveSlot === 'small_chest';

  const gridSize = is8x8 ? 8 : 16;
  const pxSize = gridSize * pixelScale;
  const customUrl =
    effectiveSlot === 'small_chest' || effectiveSlot === 'open_chest'
      ? customSprites?.treasure
      : customSprites?.[effectiveSlot as SpriteSlotId];

  return (
    <div
      style={{ width: pxSize, height: pxSize }}
      className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden ${
        ghostMode ? 'opacity-85 drop-shadow-[0_0_8px_rgba(56,189,248,0.6)]' : ''
      } ${className}`}
      role={alt ? 'img' : undefined}
      aria-label={alt}
    >
      {customUrl ? (
        <img
          src={customUrl}
          alt={alt ?? effectiveSlot}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain pixelated"
        />
      ) : effectiveSlot === 'bat' ? (
        <BatFlap alt={alt} />
      ) : BITMAP_MONSTER_SRC[effectiveSlot] ? (
        <img
          src={BITMAP_MONSTER_SRC[effectiveSlot]}
          alt={alt ?? effectiveSlot}
          draggable={false}
          className="w-full h-full object-contain pixelated"
        />
      ) : is8x8 ? (
        renderMatrixSvg(
          SPRITE_8X8[
            effectiveSlot as 'miner' | 'engineer' | 'knight' | 'ghost' | 'small_chest'
          ],
          8,
        )
      ) : (
        renderMatrixSvg(
          SPRITE_16X16[
            effectiveSlot as
              | 'kobold'
              | 'golem'
              | 'chimera'
              | 'dragon'
              | 'treasure'
              | 'open_chest'
          ],
          16,
        )
      )}
    </div>
  );
};
