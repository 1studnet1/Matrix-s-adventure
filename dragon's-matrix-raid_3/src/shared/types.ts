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

export type MonsterId =
  | 'kobold'
  | 'bat'
  | 'slime'
  | 'skeleton'
  | 'spider'
  | 'golem'
  | 'wraith'
  | 'brute'
  | 'chimera'
  | 'dragon';

export interface MonsterDef {
  index: number;
  id: MonsterId;
  name: string;
  tier: 'Base Monster' | 'Mini Boss' | 'Final Boss';
  maxHp: number;
  subtitle: string;
  introQuote: string;
  hurtQuote: string;
  attackQuote: string;
  defeatQuote: string;
}

export interface EncounterMonsterState {
  instanceId: string;
  monsterId: MonsterId;
  name: string;
  tier: 'Base Monster' | 'Mini Boss' | 'Final Boss';
  hp: number;
  maxHp: number;
  subtitle: string;
  introQuote: string;
  hurtQuote: string;
  attackQuote: string;
  defeatQuote: string;
}

export interface DungeonStageSummary {
  encounterIndex: number;
  monsterIds: MonsterId[];
  names: string[];
  isBossWave: boolean;
}

export const MONSTERS: MonsterDef[] = [
  {
    index: 0,
    id: 'kobold',
    name: 'Cave Kobold',
    tier: 'Base Monster',
    maxHp: 7,
    subtitle: 'Crystal Tunnels',
    introQuote: 'Hehe! My shiny numbers are scrambled — crack them if you dare!',
    hurtQuote: 'Ack! Those decoded letters sting!',
    attackQuote: 'Take my pickaxe to your health bar!',
    defeatQuote: 'Nooo! My crystals... Deeper tunnels await you!',
  },
  {
    index: 1,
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
    index: 2,
    id: 'slime',
    name: 'Acidic Slime',
    tier: 'Base Monster',
    maxHp: 6,
    subtitle: 'Dripstone Vault',
    introQuote: 'Bloop... Your determinants dissolve inside my gel!',
    hurtQuote: 'Squelch! Sharp cipher blades!',
    attackQuote: 'Splash! Corrosive slime eats your armor!',
    defeatQuote: 'Glug... The ooze evaporates into mist!',
  },
  {
    index: 3,
    id: 'skeleton',
    name: 'Crypt Skeleton',
    tier: 'Base Monster',
    maxHp: 8,
    subtitle: 'Bone Catacombs',
    introQuote: 'Rattle rattle... I have had ages to practice my modular arithmetic.',
    hurtQuote: 'My ribs! Mind the bones, raider!',
    attackQuote: 'Wrong answer! Join the catacombs!',
    defeatQuote: 'Clatter... I am just a pile of bones now...',
  },
  {
    index: 4,
    id: 'spider',
    name: 'Venom Spider',
    tier: 'Base Monster',
    maxHp: 8,
    subtitle: 'Silk Chasm',
    introQuote: 'Hiss! Tangled webs bind every sloppy matrix!',
    hurtQuote: 'Skree! You sliced right through my cipher web!',
    attackQuote: 'Venom fang! A wrong letter costs you dearly!',
    defeatQuote: 'The silk snaps... The path clears ahead!',
  },
  {
    index: 5,
    id: 'golem',
    name: 'Iron Rune Golem',
    tier: 'Base Monster',
    maxHp: 10,
    subtitle: 'Sunken Forge',
    introQuote: 'STONE AND MODULUS HOLD FIRM. COMPUTE MY INVERSE OR FALL.',
    hurtQuote: 'RUNIC PLATING CRACKING... IMPOSSIBLE MATH!',
    attackQuote: 'YOUR CALCULATION FAILED. FEEL THE ANVIL!',
    defeatQuote: 'FORGE SHUTTING DOWN... PASS THROUGH, RAIDERS.',
  },
  {
    index: 6,
    id: 'wraith',
    name: 'Dread Wraith',
    tier: 'Mini Boss',
    maxHp: 11,
    subtitle: 'Whispering Rift · Mini Boss',
    introQuote: 'Shadows bend your numbers... Can you still invert in the dark?',
    hurtQuote: 'Waaail! Daylight letters pierce the shroud!',
    attackQuote: 'A chill strikes your party! Check your signs!',
    defeatQuote: 'The rift seals... Only deeper horrors remain.',
  },
  {
    index: 7,
    id: 'brute',
    name: 'Final Exam',
    tier: 'Mini Boss',
    maxHp: 14,
    subtitle: 'Exam Hall · Mini Boss',
    introQuote: 'QUIET IN THE HALL! Invert my cipher or retake the semester!',
    hurtQuote: 'Ouch! Partial credit granted!',
    attackQuote: 'Wrong step! Minus points from your HP!',
    defeatQuote: 'Exam passed... proceed to the final chamber...',
  },
  {
    index: 8,
    id: 'chimera',
    name: 'Obsidian Chimera',
    tier: 'Mini Boss',
    maxHp: 12,
    subtitle: 'Shadow Gate · Mini Boss',
    introQuote: 'Three heads, three roles — slip on a single cofactor and burn!',
    hurtQuote: 'Grrrah! Precision magic cuts deep!',
    attackQuote: 'Wrong glyph! Taste Chimera flame!',
    defeatQuote: 'The Shadow Gate opens... The Elder Wyrm senses you!',
  },
  {
    index: 9,
    id: 'dragon',
    name: 'Pyre Elder Dragon',
    tier: 'Final Boss',
    maxHp: 16,
    subtitle: "Dragon's Hoard · Final Boss",
    introQuote: 'Step onto the gold, little ciphers. Only true masters claim my hoard!',
    hurtQuote: 'Roaaar! How dare mortals invert my royal matrix!',
    attackQuote: 'Flawed logic feeds my dragonfire!',
    defeatQuote: 'Impossible! The Matrix is broken... The Dragon Treasure is yours!',
  },
];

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
    title: 'Engineer Turn',
    message:
      "You are the Engineer! Take the Miner's matrix and determinant, forge the exact integer inverse key K⁻¹, and pass it to the Knight.",
    accent: '#10B981',
  },
  KNIGHT: {
    title: 'Knight Turn',
    message:
      'You are the Knight! Multiply the given Cipher Matrix C by the inverse key K⁻¹ to reveal the hidden word and strike the monster!',
    accent: '#EF4444',
  },
};

export interface RoleSkinDef {
  id: string;
  name: string;
  swatch: string;
  paletteOverrides: Record<string, string>;
}

export type RoleSkinsMap = Record<Role, string>;

export const DEFAULT_ROLE_SKINS: RoleSkinsMap = {
  MINER: 'classic',
  ENGINEER: 'classic',
  KNIGHT: 'classic',
};

export const ROLE_SKINS: Record<Role, RoleSkinDef[]> = {
  MINER: [
    { id: 'classic', name: 'Classic Gold', swatch: '#F59E0B', paletteOverrides: {} },
    {
      id: 'crystal',
      name: 'Crystal Cyan',
      swatch: '#38BDF8',
      paletteOverrides: { G: '#38BDF8', Y: '#BAE6FD', B: '#0F766E' },
    },
    {
      id: 'ruby',
      name: 'Ruby Delver',
      swatch: '#EF4444',
      paletteOverrides: { G: '#EF4444', Y: '#FCA5A5', B: '#78350F' },
    },
    {
      id: 'obsidian',
      name: 'Obsidian Sapper',
      swatch: '#A855F7',
      paletteOverrides: { G: '#A855F7', Y: '#E9D5FF', B: '#334155' },
    },
  ],
  ENGINEER: [
    { id: 'classic', name: 'Emerald Coat', swatch: '#10B981', paletteOverrides: {} },
    {
      id: 'clockwork',
      name: 'Clockwork Brass',
      swatch: '#F59E0B',
      paletteOverrides: { E: '#D97706', H: '#991B1B', A: '#FDE047' },
    },
    {
      id: 'cobalt',
      name: 'Arcane Cobalt',
      swatch: '#3B82F6',
      paletteOverrides: { E: '#3B82F6', H: '#334155', A: '#BAE6FD', G: '#38BDF8' },
    },
    {
      id: 'crimson',
      name: 'Forge Pyro',
      swatch: '#EA580C',
      paletteOverrides: { E: '#EA580C', H: '#475569', A: '#F59E0B' },
    },
  ],
  KNIGHT: [
    { id: 'classic', name: 'Crimson Plume', swatch: '#EF4444', paletteOverrides: {} },
    {
      id: 'paladin',
      name: 'Royal Paladin',
      swatch: '#F59E0B',
      paletteOverrides: { R: '#F59E0B', S: '#F8FAFC', D: '#64748B', Y: '#38BDF8' },
    },
    {
      id: 'shadow',
      name: 'Shadow Blade',
      swatch: '#7C3AED',
      paletteOverrides: { R: '#7C3AED', S: '#334155', D: '#1E293B', W: '#BAE6FD' },
    },
    {
      id: 'warden',
      name: 'Emerald Warden',
      swatch: '#10B981',
      paletteOverrides: { R: '#10B981', S: '#CBD5E1', D: '#047857', Y: '#FDE047' },
    },
  ],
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

export function getCipherRangeLabel(mode: CipherMode): string {
  if (mode === 'simple1to26') return 'Codes 1–26 (A=1…Z=26)';
  if (mode === 'mod27') return 'Codes 0–26 (A=0…Z=25, _=26)';
  return 'Codes 0–25 (A=0…Z=25)';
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
  skins?: Partial<Record<Role, string>>;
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
  monsterHp: number;
  monsterMaxHp: number;
  monstersDefeated: number;
  totalMonsters: number;
  encounterIndex: number;
  totalEncounters: number;
  targetMonsterIndex: number;
  activeMonsters: EncounterMonsterState[];
  dungeonStages: DungeonStageSummary[];
  stage: TeamStage;
  turnNumber: number;
  matrix2x2Remaining: number;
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
  monsterCount: number;
  startingHp: number;
  matrix2x2Limit: number;
  botsEnabled: boolean;
  relicsEnabled: boolean;
  tacticsEnabled: boolean;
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
  monsterCount: number;
  startingHp: number;
  matrix2x2Limit: number;
  tacticsEnabled: boolean;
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
