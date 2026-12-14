export type SpriteSlotId =
  | 'miner'
  | 'engineer'
  | 'knight'
  | 'ghost'
  | 'kobold'
  | 'golem'
  | 'chimera'
  | 'dragon'
  | 'bat'
  | 'skeleton'
  | 'brute'
  | 'treasure';

export interface SpriteSlotMeta {
  id: SpriteSlotId;
  label: string;
  category: 'Characters (8x8)' | 'Monsters (16x16)' | 'World (16x16)';
  recommendedSize: string;
  gridSize: 8 | 16;
}

export const SPRITE_SLOTS: SpriteSlotMeta[] = [
  { id: 'miner', label: 'Miner', category: 'Characters (8x8)', recommendedSize: '8x8 PNG', gridSize: 8 },
  { id: 'engineer', label: 'Engineer / Tinker', category: 'Characters (8x8)', recommendedSize: '8x8 PNG', gridSize: 8 },
  { id: 'knight', label: 'Knight / Wizard', category: 'Characters (8x8)', recommendedSize: '8x8 PNG', gridSize: 8 },
  { id: 'ghost', label: 'Ghost Raider', category: 'Characters (8x8)', recommendedSize: '8x8 PNG', gridSize: 8 },
  { id: 'kobold', label: 'Cave Kobold (Monster 1)', category: 'Monsters (16x16)', recommendedSize: '16x16 PNG', gridSize: 16 },
  { id: 'golem', label: 'Iron Rune Golem (Monster 2)', category: 'Monsters (16x16)', recommendedSize: '16x16 PNG', gridSize: 16 },
  { id: 'chimera', label: 'Obsidian Chimera (Mini Boss)', category: 'Monsters (16x16)', recommendedSize: '16x16 PNG', gridSize: 16 },
  { id: 'dragon', label: 'Pyre Elder Dragon (Final Boss)', category: 'Monsters (16x16)', recommendedSize: '16x16 PNG', gridSize: 16 },
  { id: 'bat', label: 'Cave Bat (Monster)', category: 'Monsters (16x16)', recommendedSize: '8x8 or 16x16 PNG (static; replaces the 3-frame flap)', gridSize: 16 },
  { id: 'skeleton', label: 'Crypt Skeleton (Monster)', category: 'Monsters (16x16)', recommendedSize: '8x8 or 16x16 PNG', gridSize: 16 },
  { id: 'brute', label: 'Horned Brute (Mini Boss, 25 HP)', category: 'Monsters (16x16)', recommendedSize: '16x16 PNG', gridSize: 16 },
  { id: 'treasure', label: "Dragon's Treasure Chest", category: 'World (16x16)', recommendedSize: '16x16 PNG', gridSize: 16 },
];

const STORAGE_KEY = 'dmr_custom_sprites_v2';
const ALLOWED_MIME = new Set(['image/png', 'image/webp', 'image/gif']);
const MAX_FILE_BYTES = 1024 * 1024 * 1.5;

export type CustomSpritesMap = Partial<Record<SpriteSlotId, string>>;

export function loadCustomSprites(): CustomSpritesMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: CustomSpritesMap = {};
    for (const slot of SPRITE_SLOTS) {
      const val = parsed[slot.id];
      if (typeof val === 'string' && val.startsWith('data:image/')) {
        clean[slot.id] = val;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveCustomSprites(map: CustomSpritesMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

export function readValidatedSpriteFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!ALLOWED_MIME.has(file.type)) {
      reject(new Error('Only PNG, WebP, or GIF sprites are supported.'));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      reject(new Error('Sprite file must be under 1.5 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        resolve(reader.result);
      } else {
        reject(new Error('Invalid image payload.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read sprite file.'));
    reader.readAsDataURL(file);
  });
}
