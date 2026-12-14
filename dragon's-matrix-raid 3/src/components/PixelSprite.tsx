import React, { useEffect, useState } from 'react';
import {
  BAT_FRAMES,
  BRUTE_SPRITE,
  SKELETON_SPRITE,
} from '../assets/sprites/monsterSprites';
import { ROLE_SKINS, Role } from '../shared/types';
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

const BAT_GLOW = 'drop-shadow(0 4px 10px rgba(124,58,237,0.35))';
const BAT_FRAME_SEQUENCE = [0, 1, 2, 1] as const;

function BatFlap({ alt, className = '' }: { alt: string; className?: string }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const id = window.setInterval(() => {
      setStep((prev) => (prev + 1) % BAT_FRAME_SEQUENCE.length);
    }, 140);
    return () => window.clearInterval(id);
  }, []);

  return (
    <img
      src={BAT_FRAMES[BAT_FRAME_SEQUENCE[step]]}
      alt={alt}
      referrerPolicy="no-referrer"
      style={{ filter: BAT_GLOW }}
      className={`w-full h-full object-contain pixelated animate-bat-hover ${className}`}
    />
  );
}

const BITMAP_MONSTER_SRC: Partial<Record<SpriteSlotId, string>> = {
  skeleton: SKELETON_SPRITE,
  brute: BRUTE_SPRITE,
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
  | 'kobold'
  | 'slime'
  | 'skeleton'
  | 'spider'
  | 'golem'
  | 'wraith'
  | 'chimera'
  | 'dragon'
  | 'treasure'
  | 'open_chest',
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
  slime: [
    '................',
    '......KKKK......',
    '....KKEEEEKK....',
    '...KEEEEEEEEK...',
    '..KEEEMMMMEEEK..',
    '..KEEMWWWWMEEK..',
    '.KEEMMKKKKMMEEK.',
    '.KEEMKYYYYKMEEK.',
    '.KEEMMKKKKMMEEK.',
    '.KEEEEEEEEEEEEK.',
    '.KMEEEEEEEEEEMK.',
    '.KMMEEMMMMEEMMK.',
    '..KMMMEEEEMMMK..',
    '..KEEK.KK.KEEK..',
    '...KK......KK...',
    '................',
  ],
  skeleton: [
    '....KKKKKKKK....',
    '...KWWWWWWWWK...',
    '..KWWWWWWWWWWK..',
    '..KWWKKKKKKWWK..',
    '..KWWKRKKRKWWK..',
    '..KWWWWKKWWWWK..',
    '...KWWKWWKWWK...',
    '....KKKKKKKK....',
    '..SSKWWKKWWKSS..',
    '.SK.KWWWWWWK.KS.',
    '.K..KWWKKWWK..K.',
    '....KWWWWWWK....',
    '....KWW..WWK....',
    '....KSS..SSK....',
    '...KWWK..KWWK...',
    '................',
  ],
  spider: [
    '................',
    '.KK..........KK.',
    'KZZK........KZZK',
    '.KZZK.KKKK.KZZK.',
    '..KZZKZZZZKZZK..',
    'KK.KZZZZZZZZK.KK',
    'KZZKZZRRRRZZKZZK',
    '.KZZZRRKKRRZZZK.',
    '.KZZZZZZZZZZZZK.',
    'KZZKZZZZZZZZKZZK',
    'KZZK.KZZZZK.KZZK',
    '.KK..KV..VK..KK.',
    '....KVK..KVK....',
    '...KZK....KZK...',
    '................',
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
  wraith: [
    '....KKKKKKKK....',
    '...KVVVVVVVVK...',
    '..KVVZZZZZZVVK..',
    '..KVZAAAAAAZVK..',
    '..KVZAKKKKAZVK..',
    '..KVZAIAKIAZVK..',
    '..KVZAAAAAAZVK..',
    '...KVZZZZZZVK...',
    '..KVVVVVVVVVVK..',
    '.KVVZZAAAAZZVVK.',
    '.KVZZZIIIIZZZVK.',
    '..KVZZZZZZZZVK..',
    '..KVVZVVVVZVVK..',
    '..KVK.KVVVK.KVK.',
    '..KK...KVK...KK.',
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

function renderMatrixSvg(
  rows: string[],
  size: number,
  paletteOverrides?: Record<string, string>,
) {
  const rects: React.ReactNode[] = [];
  for (let y = 0; y < size; y++) {
    const row = rows[y] ?? '';
    for (let x = 0; x < size; x++) {
      const code = row[x] ?? '.';
      const fill = paletteOverrides?.[code] ?? PALETTE[code];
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

function getSkinOverrides(
  slot: RenderSpriteSlot,
  skinId?: string,
): Record<string, string> | undefined {
  if (!skinId || skinId === 'classic') return undefined;
  let role: Role | null = null;
  if (slot === 'miner') role = 'MINER';
  else if (slot === 'engineer') role = 'ENGINEER';
  else if (slot === 'knight') role = 'KNIGHT';
  if (!role) return undefined;
  return ROLE_SKINS[role].find((s) => s.id === skinId)?.paletteOverrides;
}

export type RenderSpriteSlot = SpriteSlotId | 'small_chest' | 'open_chest';

interface PixelSpriteProps {
  slot: RenderSpriteSlot;
  customSprites?: CustomSpritesMap;
  skinId?: string;
  pixelScale?: number;
  className?: string;
  ghostMode?: boolean;
  alt?: string;
}

export const PixelSprite: React.FC<PixelSpriteProps> = ({
  slot,
  customSprites,
  skinId,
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
  const bitmapMonsterSrc = BITMAP_MONSTER_SRC[effectiveSlot as SpriteSlotId];
  const paletteOverrides = getSkinOverrides(effectiveSlot, skinId);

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
        <BatFlap alt={alt ?? 'Cave Bat'} />
      ) : bitmapMonsterSrc ? (
        <img
          src={bitmapMonsterSrc}
          alt={alt ?? effectiveSlot}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain pixelated"
        />
      ) : is8x8 ? (
        renderMatrixSvg(
          SPRITE_8X8[
            effectiveSlot as 'miner' | 'engineer' | 'knight' | 'ghost' | 'small_chest'
          ],
          8,
          paletteOverrides,
        )
      ) : (
        renderMatrixSvg(
          SPRITE_16X16[
            effectiveSlot as
              | 'kobold'
              | 'slime'
              | 'skeleton'
              | 'spider'
              | 'golem'
              | 'wraith'
              | 'chimera'
              | 'dragon'
              | 'treasure'
              | 'open_chest'
          ],
          16,
          paletteOverrides,
        )
      )}
    </div>
  );
};

