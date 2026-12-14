export type CipherMode = 'mod26' | 'mod27' | 'simple1to26';
export type Role = 'MINER' | 'ENGINEER' | 'KNIGHT';
export type MatrixSize = 2 | 3;
export type RoomVisibility = 'private' | 'searchable';
export type RoomStatus = 'LOBBY' | 'PLAYING' | 'FINISHED';
export type TeamSizeMode = 'solo' | 'duo' | 'squad' | 'mixed';

export type TeamStage =
  | 'CHOOSE_MATRIX'
  | 'CHOOSE_GUIDE'
  | 'MINER_MATRIX'
  | 'ENGINEER_INVERSE'
  | 'KNIGHT_DECODE'
  | 'ITEM_VOTE'
  | 'STAGE_CLEAR'
  | 'VICTORY';

export type CombatFxCue =
  | 'none'
  | 'miner_lock'
  | 'engineer_forge'
  | 'knight_hit'
  | 'knight_crit'
  | 'counter'
  | 'shield'
  | 'heal'
  | 'rally'
  | 'scout'
  | 'defeat'
  | 'ghost'
  | 'victory';

export interface CombatFxEvent {
  nonce: number;
  cue: CombatFxCue;
  damage?: number;
  hpDelta?: number;
  thrownText?: string;
}

export interface MonsterDef {
  index: number;
  id: 'kobold' | 'golem' | 'chimera' | 'dragon' | 'bat' | 'skeleton' | 'brute';
  name: string;
  tier: 'Base Monster' | 'Mini Boss' | 'Final Boss';
  maxHp: number;
  subtitle: string;
  introQuote: string;
  hurtQuote: string;
  attackQuote: string;
  defeatQuote: string;
}

export const MONSTERS: MonsterDef[] = [
  {
    index: 0,
    id: 'kobold',
    name: 'Cave Kobold',
    tier: 'Base Monster',
    maxHp: 8,
    subtitle: 'Crystal Tunnels',
    introQuote: 'Hehe! My shiny numbers are scrambled — crack them if you dare!',
    hurtQuote: 'Ack! Those decoded letters sting!',
    attackQuote: 'Take my pickaxe to your health bar!',
    defeatQuote: 'Nooo! My crystals... Deeper tunnels await you!',
  },
  {
    index: 1,
    id: 'golem',
    name: 'Iron Rune Golem',
    tier: 'Base Monster',
    maxHp: 11,
    subtitle: 'Sunken Forge',
    introQuote: 'STONE AND MODULUS HOLD FIRM. COMPUTE MY INVERSE OR FALL.',
    hurtQuote: 'RUNIC PLATING CRACKING... IMPOSSIBLE MATH!',
    attackQuote: 'YOUR CALCULATION FAILED. FEEL THE ANVIL!',
    defeatQuote: 'FORGE SHUTTING DOWN... PASS THROUGH, RAIDERS.',
  },
  {
    index: 2,
    id: 'chimera',
    name: 'Obsidian Chimera',
    tier: 'Mini Boss',
    maxHp: 14,
    subtitle: 'Shadow Gate · Mini Boss',
    introQuote: 'Three heads, three roles — slip on a single cofactor and burn!',
    hurtQuote: 'Grrrah! Precision magic cuts deep!',
    attackQuote: 'Wrong glyph! Taste Chimera flame!',
    defeatQuote: 'The Shadow Gate opens... The Elder Wyrm senses you!',
  },
  {
    index: 3,
    id: 'dragon',
    name: 'Pyre Elder Dragon',
    tier: 'Final Boss',
    maxHp: 18,
    subtitle: "Dragon's Hoard · Final Boss",
    introQuote: 'Step onto the gold, little ciphers. Only true masters claim my hoard!',
    hurtQuote: 'Roaaar! How dare mortals invert my royal matrix!',
    attackQuote: 'Flawed logic feeds my dragonfire!',
    defeatQuote: 'Impossible! The Matrix is broken... The Dragon Treasure is yours!',
  },
  {
    index: 4,
    id: 'bat',
    name: 'Cave Bat',
    tier: 'Base Monster',
    maxHp: 6,
    subtitle: 'Echo Caverns',
    introQuote: 'Screeee! Flap flap — can you decode me before I swoop?',
    hurtQuote: 'Skreee! My wing! Those letters are sharp!',
    attackQuote: 'Swoop! Fangs in your health bar!',
    defeatQuote: 'Skree... *flutter flutter thud*',
  },
  {
    index: 5,
    id: 'skeleton',
    name: 'Crypt Skeleton',
    tier: 'Base Monster',
    maxHp: 9,
    subtitle: 'Bone Catacombs',
    introQuote: 'Rattle rattle... I have had ages to practice my modular arithmetic.',
    hurtQuote: 'My ribs! Mind the bones, raider!',
    attackQuote: 'Wrong answer! Join the catacombs!',
    defeatQuote: 'Clatter... I am just a pile of bones now...',
  },
  {
    index: 6,
    id: 'brute',
    name: 'Horned Brute',
    tier: 'Mini Boss',
    maxHp: 25,
    subtitle: 'Rune Pit · Mini Boss',
    introQuote: 'HRRRNGH! Many horns, much HP. Crack my cipher or be crushed!',
    hurtQuote: 'GRAAH! You hit hard for a little raider!',
    attackQuote: 'SMASH! Your math was weak!',
    defeatQuote: 'Hrrngh... the pit is yours... go on...',
  },
];

export const MATCH_LENGTH_MIN = 3;
export const MATCH_LENGTH_MAX = MONSTERS.length; // every monster once
export const DEFAULT_MATCH_LENGTH = 4;

export function clampMatchLength(n: unknown): number {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v)) return DEFAULT_MATCH_LENGTH;
  return Math.max(MATCH_LENGTH_MIN, Math.min(MATCH_LENGTH_MAX, v));
}

export const MATCH_LENGTH_LABELS: Record<number, string> = {
  3: 'Sprint',
  4: 'Classic',
  5: 'Extended',
  6: 'Long',
  7: 'Gauntlet',
};

/**
 * Builds the ordered list of monsters (indexes into MONSTERS) for one match.
 * - Always ends with the Final Boss (dragon).
 * - 1 Mini Boss for matches up to 6 monsters, both Mini Bosses at 7.
 * - The rest are Base Monsters, picked at random and sorted weakest -> strongest.
 */
export function buildEncounters(length: number, rng: () => number = Math.random): number[] {
  const n = clampMatchLength(length);
  const shuffle = <T,>(arr: T[]): T[] => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const byHp = (a: number, b: number) => MONSTERS[a].maxHp - MONSTERS[b].maxHp;
  const baseIdx = MONSTERS.filter((m) => m.tier === 'Base Monster').map((m) => m.index);
  const miniIdx = MONSTERS.filter((m) => m.tier === 'Mini Boss').map((m) => m.index);
  const finalIdx = MONSTERS.find((m) => m.tier === 'Final Boss')!.index;

  const miniCount = Math.min(miniIdx.length, n >= MATCH_LENGTH_MAX ? 2 : 1);
  const baseCount = Math.max(0, n - 1 - miniCount);
  const bases = shuffle(baseIdx).slice(0, baseCount).sort(byHp);
  const minis = shuffle(miniIdx).slice(0, miniCount).sort(byHp);
  return [...bases, ...minis, finalIdx];
}

export const ROLE_GUIDES: Record<
  Role,
  { title: string; message: string; accent: string }
> = {
  MINER: {
    title: 'Miner Turn',
    message:
      'You are the Miner! Deduce the hidden Key Matrix K numbers from row/col clues and calculate det(K) to pass to the Engineer.',
    accent: '#F59E0B',
  },
  ENGINEER: {
    title: 'Engineer / Tinker Turn',
    message:
      "You are the Engineer! Take the Miner's matrix and determinant, forge the exact integer inverse key K⁻¹, and pass it to the Knight.",
    accent: '#10B981',
  },
  KNIGHT: {
    title: 'Knight / Wizard Turn',
    message:
      'You are the Knight! Multiply the given Cipher Matrix C by the inverse key K⁻¹ to reveal the hidden word and strike the monster!',
    accent: '#EF4444',
  },
};

export type ItemId =
  | 'streak_forge'
  | 'hex_shard'
  | 'vampiric_pick'
  | 'burst_lens'
  | 'ward_shield'
  | 'dragon_bane';

export interface ItemDef {
  id: ItemId;
  name: string;
  effectText: string;
  badgeColor: string;
}

export const ITEMS_CATALOG: ItemDef[] = [
  {
    id: 'streak_forge',
    name: 'Streak Forge',
    effectText: '+1 DMG per strike whenever team streak is 3 or higher.',
    badgeColor: '#F59E0B',
  },
  {
    id: 'hex_shard',
    name: 'Hex Shard',
    effectText: 'Immediately deals 1 HP damage to the leading rival team.',
    badgeColor: '#EF4444',
  },
  {
    id: 'vampiric_pick',
    name: 'Vampiric Pickaxe',
    effectText: 'Restores +2 HP to your team on every 3x3 matrix solve.',
    badgeColor: '#10B981',
  },
  {
    id: 'burst_lens',
    name: 'Burst Prism',
    effectText: 'Grants +1 extra bonus DMG on multi-letter bursts (2+ letters).',
    badgeColor: '#38BDF8',
  },
  {
    id: 'ward_shield',
    name: 'Runic Buckler',
    effectText: 'Blocks up to 2 HP of monster counterattack damage each encounter.',
    badgeColor: '#A855F7',
  },
  {
    id: 'dragon_bane',
    name: 'Wyrmslayer Edge',
    effectText: '+2 bonus DMG per hit against Mini Boss & Final Dragon Boss.',
    badgeColor: '#F97316',
  },
];

export interface DictionaryEntry {
  char: string;
  label: string;
  value: number;
}

export function getCipherModulus(mode: CipherMode): number {
  return mode === 'mod27' ? 27 : 26;
}

export function getCipherDictionary(mode: CipherMode): DictionaryEntry[] {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  if (mode === 'simple1to26') {
    return letters.map((char, idx) => ({
      char,
      label: char,
      value: idx + 1,
    }));
  }
  const entries: DictionaryEntry[] = letters.map((char, idx) => ({
    char,
    label: char,
    value: idx,
  }));
  if (mode === 'mod27') {
    entries.push({
      char: '_',
      label: 'SPACE (_)',
      value: 26,
    });
  }
  return entries;
}

export interface PublicPlayer {
  id: string;
  name: string;
  role: Role;
  connected: boolean;
  isBot?: boolean;
}

export interface MatrixClues {
  rowSums: number[];
  colSums: number[];
  anchors: Array<{ row: number; col: number; value: number }>;
}

export interface PublicPuzzlePrompt {
  size: MatrixSize;
  cipherMode: CipherMode;
  modulus: number;
  numberBag: number[];
  clues: MatrixClues;
  ciphertext: string;
  wordLength: number;
  cipherNumbers: number[];
  cipherMatrix?: number[][];
  revealedPlaintext: string;
  decodedCount: number;
  builtMatrix?: number[][];
  detRaw?: number;
  determinant?: number;
  inverseMatrix?: number[][];
}

export interface ActiveQuote {
  speaker: string;
  text: string;
  tone: 'monster' | 'party' | 'system';
}

export interface PublicTeamState {
  id: string;
  name: string;
  players: PublicPlayer[];
  hp: number;
  maxHp: number;
  damageDealt: number;
  streak: number;
  score: number;
  isGhost: boolean;
  monsterIndex: number;
  /** Position of the current monster within this match's encounter list (0-based). */
  encounterIndex: number;
  monsterHp: number;
  monsterMaxHp: number;
  monstersDefeated: number;
  stage: TeamStage;
  turnNumber: number;
  usedGuide: boolean | null;
  shieldCharges: number;
  items: ItemId[];
  itemChoices: ItemId[];
  votes: Record<string, ItemId>;
  activePuzzle: PublicPuzzlePrompt | null;
  lastEventMessage: string;
  lastOutcomeType: 'neutral' | 'success' | 'error' | 'counter' | 'ghost';
  activeQuote: ActiveQuote;
  lastCombatFx: CombatFxEvent;
  wrongCells?: string[];
  tacticalUsed?: {
    rally: boolean;
    brace: boolean;
    scout: boolean;
  };
  scoutHintText?: string | null;
}

export interface PublicRoomState {
  code: string;
  name: string;
  visibility: RoomVisibility;
  cipherMode: CipherMode;
  teamSizeMode: TeamSizeMode;
  botsEnabled: boolean;
  relicsEnabled: boolean;
  /** Number of monsters each team fights this match. */
  matchLength: number;
  /** Ordered monster indexes (into MONSTERS) for this match. */
  encounters: number[];
  status: RoomStatus;
  hostPlayerId: string;
  winnerTeamId: string | null;
  mainScreenViewerIds: string[];
  teams: PublicTeamState[];
  unassignedPlayers: Array<{ id: string; name: string; connected: boolean }>;
  createdAt: number;
}

export interface SearchableRoomSummary {
  code: string;
  name: string;
  cipherMode: CipherMode;
  teamSizeMode: TeamSizeMode;
  status: RoomStatus;
  playerCount: number;
  teamCount: number;
}

export interface DevTelemetryEvent {
  id: string;
  roomCode: string;
  roomName: string;
  timestamp: number;
  eventType:
    | 'ROOM_CREATED'
    | 'MATCH_STARTED'
    | 'MATRIX_SUBMITTED'
    | 'INVERSE_SUBMITTED'
    | 'DECODE_STRIKE'
    | 'ITEM_SELECTED'
    | 'TEAM_GHOSTED'
    | 'MATCH_WON';
  teamId?: string;
  teamName?: string;
  playerName?: string;
  cipherMode: CipherMode;
  matrixSize?: MatrixSize;
  usedGuide?: boolean | null;
  burstLength?: number;
  correct?: boolean;
  damageDealt?: number;
  hpDelta?: number;
  details: string;
}
