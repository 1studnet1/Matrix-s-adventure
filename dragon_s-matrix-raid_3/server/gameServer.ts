import crypto from 'crypto';
import type { WebSocket, WebSocketServer } from 'ws';
import {
  ActiveQuote,
  CipherMode,
  CombatFxEvent,
  DEFAULT_MATCH_LENGTH,
  ITEMS_CATALOG,
  ItemId,
  MONSTERS,
  MatrixSize,
  PublicPlayer,
  PublicRoomState,
  PublicTeamState,
  Role,
  RoomVisibility,
  SearchableRoomSummary,
  TeamSizeMode,
  buildEncounters,
  clampMatchLength,
} from '../src/shared/types';
import {
  ServerPuzzle,
  generatePuzzle,
  validateEngineerSubmission,
  validateKnightLetters,
  validateMinerSubmission,
} from './cipherEngine';
import { recordDevEvent, verifyBearerToken } from './devTelemetry';

interface InternalPlayer {
  id: string;
  name: string;
  role: Role;
  connected: boolean;
  isBot?: boolean;
  socket: WebSocket | null;
}

interface InternalTeam {
  id: string;
  name: string;
  players: InternalPlayer[];
  hp: number;
  maxHp: number;
  damageDealt: number;
  streak: number;
  score: number;
  isGhost: boolean;
  monsterIndex: number;
  encounterIndex: number;
  monsterHp: number;
  monsterMaxHp: number;
  monstersDefeated: number;
  stage: PublicTeamState['stage'];
  turnNumber: number;
  usedGuide: boolean | null;
  shieldCharges: number;
  items: ItemId[];
  itemChoices: ItemId[];
  votes: Record<string, ItemId>;
  activePuzzle: ServerPuzzle | null;
  lastEventMessage: string;
  lastOutcomeType: PublicTeamState['lastOutcomeType'];
  activeQuote: ActiveQuote;
  lastCombatFx: CombatFxEvent;
  wrongCells: string[];
  tacticalUsed: {
    rally: boolean;
    brace: boolean;
    scout: boolean;
  };
  scoutHintText: string | null;
  botTimer?: ReturnType<typeof setTimeout>;
}

interface InternalRoom {
  code: string;
  name: string;
  visibility: RoomVisibility;
  cipherMode: CipherMode;
  teamSizeMode: TeamSizeMode;
  botsEnabled: boolean;
  relicsEnabled: boolean;
  matchLength: number;
  encounters: number[];
  status: PublicRoomState['status'];
  hostPlayerId: string;
  winnerTeamId: string | null;
  mainScreenViewerIds: string[];
  teams: InternalTeam[];
  unassignedPlayers: InternalPlayer[];
  createdAt: number;
}

const rooms = new Map<string, InternalRoom>();
const socketSession = new WeakMap<
  WebSocket,
  { roomCode: string | null; playerId: string | null }
>();

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const STARTING_HP = 15;
const MAX_HP = 18;
let fxCounter = 1;

function nextFx(
  cue: CombatFxEvent['cue'],
  extra?: Partial<Omit<CombatFxEvent, 'nonce' | 'cue'>>,
): CombatFxEvent {
  return {
    nonce: fxCounter++,
    cue,
    ...extra,
  };
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function assignRoleBySlot(slotIndex: number): Role {
  if (slotIndex === 0) return 'MINER';
  if (slotIndex === 1) return 'ENGINEER';
  return 'KNIGHT';
}

function rotateTeamRoles(team: InternalTeam): void {
  if (team.players.length <= 1) return;
  const shifted = [...team.players.slice(1), team.players[0]];
  shifted.forEach((p, idx) => {
    p.role = assignRoleBySlot(idx);
  });
  team.players = shifted;
}

function computeScore(team: InternalTeam): number {
  return (
    team.damageDealt * 100 +
    team.monstersDefeated * 350 +
    team.streak * 75 +
    team.hp * 40
  );
}

function pickRandomItems(existing: ItemId[]): ItemId[] {
  const pool = ITEMS_CATALOG.map((i) => i.id);
  const unowned = pool.filter((id) => !existing.includes(id));
  const source = unowned.length >= 3 ? unowned : pool;
  const copy = [...source];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, 3);
}

function makeFreshTeam(
  id: string,
  name: string,
  players: InternalPlayer[],
  encounters: number[] = buildEncounters(DEFAULT_MATCH_LENGTH),
): InternalTeam {
  const m0 = MONSTERS[encounters[0]];
  return {
    id,
    name,
    players,
    hp: STARTING_HP,
    maxHp: MAX_HP,
    damageDealt: 0,
    streak: 0,
    score: STARTING_HP * 40,
    isGhost: false,
    monsterIndex: encounters[0],
    encounterIndex: 0,
    monsterHp: m0.maxHp,
    monsterMaxHp: m0.maxHp,
    monstersDefeated: 0,
    stage: 'CHOOSE_MATRIX',
    turnNumber: 1,
    usedGuide: null,
    shieldCharges: 0,
    items: [],
    itemChoices: [],
    votes: {},
    activePuzzle: null,
    lastEventMessage: 'Draw a 2x2 or 3x3 key from the Matrix Bag.',
    lastOutcomeType: 'neutral',
    activeQuote: {
      speaker: m0.name,
      text: m0.introQuote,
      tone: 'monster',
    },
    lastCombatFx: nextFx('none'),
    wrongCells: [],
    tacticalUsed: { rally: false, brace: false, scout: false },
    scoutHintText: null,
  };
}

function sanitizeTeam(team: InternalTeam): PublicTeamState {
  const p = team.activePuzzle;
  const showBuilt =
    p && (team.stage === 'ENGINEER_INVERSE' || team.stage === 'KNIGHT_DECODE');
  const showInverse = p && team.stage === 'KNIGHT_DECODE';

  return {
    id: team.id,
    name: team.name,
    players: team.players.map(
      (pl): PublicPlayer => ({
        id: pl.id,
        name: pl.name,
        role: pl.role,
        connected: pl.connected,
        isBot: Boolean(pl.isBot),
      }),
    ),
    hp: team.hp,
    maxHp: team.maxHp,
    damageDealt: team.damageDealt,
    streak: team.streak,
    score: team.score,
    isGhost: team.isGhost,
    monsterIndex: team.monsterIndex,
    encounterIndex: team.encounterIndex,
    monsterHp: team.monsterHp,
    monsterMaxHp: team.monsterMaxHp,
    monstersDefeated: team.monstersDefeated,
    stage: team.stage,
    turnNumber: team.turnNumber,
    usedGuide: team.usedGuide,
    shieldCharges: team.shieldCharges,
    items: [...team.items],
    itemChoices: [...team.itemChoices],
    votes: { ...team.votes },
    activePuzzle: p
      ? {
          size: p.size,
          cipherMode: p.cipherMode,
          modulus: p.modulus,
          numberBag: p.numberBag,
          clues: p.clues,
          ciphertext: team.stage === 'KNIGHT_DECODE' ? '' : p.ciphertext,
          wordLength: p.plaintext.length,
          cipherNumbers: p.cipherNumbers,
          cipherMatrix: p.cipherMatrix,
          revealedPlaintext:
            p.plaintext.slice(0, p.decodedCount) +
            '_'.repeat(Math.max(0, p.plaintext.length - p.decodedCount)),
          decodedCount: p.decodedCount,
          builtMatrix: showBuilt ? p.keyMatrix : undefined,
          detRaw: showBuilt ? p.detRaw : undefined,
          determinant: showBuilt ? p.detMod : undefined,
          inverseMatrix: showInverse
            ? (p.passedInverseMatrix ?? p.exactInverseMatrix ?? p.inverseMatrix)
            : undefined,
        }
      : null,
    lastEventMessage: team.lastEventMessage,
    lastOutcomeType: team.lastOutcomeType,
    activeQuote: team.activeQuote,
    lastCombatFx: team.lastCombatFx,
    wrongCells: team.wrongCells.length ? [...team.wrongCells] : undefined,
    tacticalUsed: { ...team.tacticalUsed },
    scoutHintText: team.scoutHintText,
  };
}

function sanitizeRoom(room: InternalRoom): PublicRoomState {
  return {
    code: room.code,
    name: room.name,
    visibility: room.visibility,
    cipherMode: room.cipherMode,
    teamSizeMode: room.teamSizeMode,
    botsEnabled: room.botsEnabled,
    relicsEnabled: room.relicsEnabled,
    matchLength: room.matchLength,
    encounters: [...room.encounters],
    status: room.status,
    hostPlayerId: room.hostPlayerId,
    winnerTeamId: room.winnerTeamId,
    mainScreenViewerIds: [...room.mainScreenViewerIds],
    teams: room.teams.map(sanitizeTeam),
    unassignedPlayers: room.unassignedPlayers
      .filter((p) => !p.isBot)
      .map((p) => ({
        id: p.id,
        name: p.name,
        connected: p.connected,
      })),
    createdAt: room.createdAt,
  };
}

function sendJson(ws: WebSocket | null, payload: unknown): void {
  if (!ws || ws.readyState !== 1) return;
  ws.send(JSON.stringify(payload));
}

function broadcastRoom(room: InternalRoom): void {
  const snapshot = sanitizeRoom(room);
  const msg = { type: 'room:state', room: snapshot };
  for (const p of room.unassignedPlayers) {
    sendJson(p.socket, msg);
  }
  for (const team of room.teams) {
    for (const p of team.players) {
      sendJson(p.socket, msg);
    }
  }
}

function findPlayerAndTeam(
  room: InternalRoom,
  playerId: string,
): { player: InternalPlayer | null; team: InternalTeam | null } {
  for (const p of room.unassignedPlayers) {
    if (p.id === playerId) return { player: p, team: null };
  }
  for (const team of room.teams) {
    for (const p of team.players) {
      if (p.id === playerId) return { player: p, team };
    }
  }
  return { player: null, team: null };
}

function removePlayerFromCurrentPlace(
  room: InternalRoom,
  playerId: string,
): InternalPlayer | null {
  const uIdx = room.unassignedPlayers.findIndex((p) => p.id === playerId);
  if (uIdx !== -1) {
    return room.unassignedPlayers.splice(uIdx, 1)[0];
  }
  for (let t = 0; t < room.teams.length; t++) {
    const team = room.teams[t];
    const pIdx = team.players.findIndex((p) => p.id === playerId);
    if (pIdx !== -1) {
      const [removed] = team.players.splice(pIdx, 1);
      team.players.forEach((pl, idx) => {
        pl.role = assignRoleBySlot(idx);
      });
      if (team.players.every((pl) => pl.isBot) && room.status === 'LOBBY') {
        room.teams.splice(t, 1);
      }
      return removed;
    }
  }
  return null;
}

function maxPlayersForRoom(room: InternalRoom): number {
  if (room.teamSizeMode === 'solo') return 1;
  if (room.teamSizeMode === 'duo') return 2;
  return 4;
}

function canActForStage(team: InternalTeam, player: InternalPlayer): boolean {
  if (team.stage === 'MINER_MATRIX') {
    const miner = team.players.find((p) => p.role === 'MINER');
    return player.role === 'MINER' || !miner;
  }
  if (team.stage === 'ENGINEER_INVERSE') {
    const eng = team.players.find((p) => p.role === 'ENGINEER');
    return player.role === 'ENGINEER' || !eng;
  }
  if (team.stage === 'KNIGHT_DECODE') {
    const knight = team.players.find((p) => p.role === 'KNIGHT');
    return player.role === 'KNIGHT' || !knight;
  }
  return true;
}

function applyTeamHpLoss(
  room: InternalRoom,
  team: InternalTeam,
  rawLoss: number,
  reason: string,
): { blocked: boolean; actualLoss: number } {
  if (rawLoss <= 0) return { blocked: false, actualLoss: 0 };
  let actualLoss = rawLoss;
  let blocked = false;
  if (team.shieldCharges > 0) {
    const shieldAbsorb = Math.min(team.shieldCharges, actualLoss);
    team.shieldCharges -= shieldAbsorb;
    actualLoss -= shieldAbsorb;
    blocked = shieldAbsorb > 0 && actualLoss === 0;
    if (blocked) {
      team.lastEventMessage = `Runic Buckler blocked ${shieldAbsorb} HP counterattack!`;
      return { blocked: true, actualLoss: 0 };
    }
  }
  team.hp = Math.max(0, team.hp - actualLoss);
  team.streak = 0;
  if (team.hp === 0 && !team.isGhost) {
    team.isGhost = true;
    team.lastOutcomeType = 'ghost';
    team.lastEventMessage = `${team.name} entered Ghost Mode! Keep fighting — excluded from Leaderboard.`;
    team.activeQuote = {
      speaker: 'Dungeon Spirit',
      text: 'Your mortal flame fades, yet your math endures as spectral Raiders!',
      tone: 'party',
    };
    recordDevEvent({
      roomCode: room.code,
      roomName: room.name,
      eventType: 'TEAM_GHOSTED',
      teamId: team.id,
      teamName: team.name,
      cipherMode: room.cipherMode,
      hpDelta: -actualLoss,
      details: reason,
    });
  }
  return { blocked, actualLoss };
}

function advanceToNextMonster(
  room: InternalRoom,
  team: InternalTeam,
  prefixMsg: string,
  healFromChest = false,
): void {
  if (team.encounterIndex >= room.encounters.length - 1) return;
  team.encounterIndex += 1;
  team.monsterIndex = room.encounters[team.encounterIndex];
  const nextMonster = MONSTERS[team.monsterIndex];
  team.monsterHp = nextMonster.maxHp;
  team.monsterMaxHp = nextMonster.maxHp;
  team.shieldCharges = team.items.filter((i) => i === 'ward_shield').length * 2;
  team.itemChoices = [];
  team.votes = {};
  team.activePuzzle = null;
  team.usedGuide = null;
  team.wrongCells = [];
  team.tacticalUsed = { rally: false, brace: false, scout: false };
  team.scoutHintText = null;
  if (healFromChest && !team.isGhost && team.hp < team.maxHp) {
    team.hp = Math.min(team.maxHp, team.hp + 1);
  }
  rotateTeamRoles(team);
  team.stage = 'CHOOSE_MATRIX';
  team.turnNumber += 1;
  team.score = computeScore(team);
  team.lastOutcomeType = 'success';
  team.lastCombatFx = nextFx('heal', healFromChest ? { hpDelta: 1 } : undefined);
  team.lastEventMessage = `${prefixMsg} Roles rotated — ${nextMonster.name} blocks the path!`;
  team.activeQuote = {
    speaker: nextMonster.name,
    text: nextMonster.introQuote,
    tone: 'monster',
  };
}

function resolveItemVote(room: InternalRoom, team: InternalTeam): void {
  const tally = new Map<ItemId, number>();
  for (const id of team.itemChoices) {
    tally.set(id, 0);
  }
  Object.values(team.votes).forEach((choice) => {
    if (tally.has(choice)) {
      tally.set(choice, (tally.get(choice) ?? 0) + 1);
    }
  });
  let winningItem = team.itemChoices[0];
  let bestVotes = -1;
  for (const choice of team.itemChoices) {
    const v = tally.get(choice) ?? 0;
    if (v > bestVotes) {
      bestVotes = v;
      winningItem = choice;
    }
  }

  team.items.push(winningItem);
  const itemMeta = ITEMS_CATALOG.find((i) => i.id === winningItem)!;
  let extraMsg = `Claimed ${itemMeta.name}!`;

  if (winningItem === 'hex_shard') {
    const rivals = room.teams
      .filter((t) => t.id !== team.id && !t.isGhost && t.hp > 0)
      .sort((a, b) => b.hp - a.hp || b.score - a.score);
    if (rivals.length > 0) {
      const target = rivals[0];
      applyTeamHpLoss(room, target, 1, `Hex Shard from ${team.name}`);
      target.lastOutcomeType = 'counter';
      target.lastCombatFx = nextFx('counter', { hpDelta: -1 });
      target.score = computeScore(target);
      target.lastEventMessage = `${team.name} fired a Hex Shard (-1 HP)!`;
      extraMsg = `Hex Shard hit ${target.name} for -1 HP!`;
    }
  }

  recordDevEvent({
    roomCode: room.code,
    roomName: room.name,
    eventType: 'ITEM_SELECTED',
    teamId: team.id,
    teamName: team.name,
    cipherMode: room.cipherMode,
    details: `Voted item: ${itemMeta.name}`,
  });

  advanceToNextMonster(room, team, extraMsg, false);
}

function executeKnightStrike(
  room: InternalRoom,
  team: InternalTeam,
  actorName: string,
  lettersInput: string,
): void {
  if (!team.activePuzzle) return;
  const monster = MONSTERS[team.monsterIndex];
  const { ok, cleanLetters } = validateKnightLetters(team.activePuzzle, lettersInput, true);
  const burstLen = Math.max(1, cleanLetters.length);

  if (ok) {
    team.activePuzzle.decodedCount += burstLen;
    team.streak += 1;

    const perLetterBase = team.activePuzzle.size === 3 ? 3 : 2;
    let dmg = burstLen * perLetterBase;

    if (burstLen > 1) {
      dmg += burstLen - 1;
      if (team.items.includes('burst_lens')) dmg += 1;
    }
    if (team.items.includes('streak_forge') && team.streak >= 3) dmg += 1;
    if (team.items.includes('dragon_bane') && monster.tier !== 'Base Monster') dmg += 2;
    if (team.usedGuide === false) dmg = Math.ceil(dmg * 1.15);

    team.monsterHp = Math.max(0, team.monsterHp - dmg);
    team.damageDealt += dmg;

    recordDevEvent({
      roomCode: room.code,
      roomName: room.name,
      eventType: 'DECODE_STRIKE',
      teamId: team.id,
      teamName: team.name,
      playerName: actorName,
      cipherMode: room.cipherMode,
      matrixSize: team.activePuzzle.size,
      usedGuide: team.usedGuide,
      burstLength: burstLen,
      correct: true,
      damageDealt: dmg,
      details: `Decoded "${cleanLetters}" for ${dmg} DMG`,
    });

    if (team.monsterHp === 0) {
      team.monstersDefeated += 1;
      if (team.encounterIndex >= room.encounters.length - 1) {
        team.stage = 'VICTORY';
        team.activePuzzle = null;
        team.lastOutcomeType = 'success';
        team.lastCombatFx = nextFx('victory', {
          damage: dmg,
          thrownText: cleanLetters,
        });
        team.lastEventMessage = `${team.name} slayed the ${monster.name} and claimed the Dragon's Treasure!`;
        team.activeQuote = {
          speaker: monster.name,
          text: monster.defeatQuote,
          tone: 'monster',
        };
        if (!team.isGhost && !room.winnerTeamId) {
          room.winnerTeamId = team.id;
          room.status = 'FINISHED';
        }
        recordDevEvent({
          roomCode: room.code,
          roomName: room.name,
          eventType: 'MATCH_WON',
          teamId: team.id,
          teamName: team.name,
          cipherMode: room.cipherMode,
          details: `Final Dragon slain! Ghost=${team.isGhost}`,
        });
      } else if (room.relicsEnabled) {
        team.itemChoices = pickRandomItems(team.items);
        team.votes = {};
        team.stage = 'ITEM_VOTE';
        team.activePuzzle = null;
        team.lastOutcomeType = 'success';
        team.lastCombatFx = nextFx('defeat', {
          damage: dmg,
          thrownText: cleanLetters,
        });
        team.lastEventMessage = `${monster.name} fell to "${cleanLetters}" (-${dmg} DMG)! Your party marches deeper and drafts a relic.`;
        team.activeQuote = {
          speaker: monster.name,
          text: monster.defeatQuote,
          tone: 'monster',
        };
      } else {
        team.itemChoices = [];
        team.votes = {};
        team.stage = 'STAGE_CLEAR';
        team.activePuzzle = null;
        team.lastOutcomeType = 'success';
        team.lastCombatFx = nextFx('defeat', {
          damage: dmg,
          thrownText: cleanLetters,
        });
        team.lastEventMessage = `${monster.name} fell to "${cleanLetters}" (-${dmg} DMG)! A small chest dropped.`;
        team.activeQuote = {
          speaker: monster.name,
          text: monster.defeatQuote,
          tone: 'monster',
        };
      }
    } else if (
      team.activePuzzle.decodedCount >= team.activePuzzle.plaintext.length
    ) {
      team.stage = 'CHOOSE_MATRIX';
      team.turnNumber += 1;
      team.activePuzzle = null;
      team.usedGuide = null;
      team.lastOutcomeType = 'success';
      team.lastCombatFx = nextFx(burstLen > 1 ? 'knight_crit' : 'knight_hit', {
        damage: dmg,
        thrownText: cleanLetters,
      });
      team.lastEventMessage = `Threw "${cleanLetters}" for ${dmg} DMG! Draw a fresh Matrix Key to finish ${monster.name}.`;
      team.activeQuote = {
        speaker: monster.name,
        text: monster.hurtQuote,
        tone: 'monster',
      };
    } else {
      team.lastOutcomeType = 'success';
      team.lastCombatFx = nextFx(burstLen > 1 ? 'knight_crit' : 'knight_hit', {
        damage: dmg,
        thrownText: cleanLetters,
      });
      team.lastEventMessage = `${actorName} hurled "${cleanLetters}" into ${monster.name} for ${dmg} DMG!`;
      team.activeQuote = {
        speaker: monster.name,
        text: monster.hurtQuote,
        tone: 'monster',
      };
    }
  } else {
    const lossRes = applyTeamHpLoss(
      room,
      team,
      2,
      `Failed Knight decode (${cleanLetters || 'empty'})`,
    );
    recordDevEvent({
      roomCode: room.code,
      roomName: room.name,
      eventType: 'DECODE_STRIKE',
      teamId: team.id,
      teamName: team.name,
      playerName: actorName,
      cipherMode: room.cipherMode,
      matrixSize: team.activePuzzle.size,
      usedGuide: team.usedGuide,
      burstLength: burstLen,
      correct: false,
      hpDelta: -lossRes.actualLoss,
      details: `Wrong decode "${cleanLetters}" (-${lossRes.actualLoss} HP)`,
    });
    if (!team.isGhost) {
      team.lastOutcomeType = 'counter';
      team.lastCombatFx = nextFx(lossRes.blocked ? 'shield' : 'counter', {
        hpDelta: -lossRes.actualLoss,
      });
      if (!lossRes.blocked) {
        team.lastEventMessage = `Counterattack! Wrong decoded message cost -${lossRes.actualLoss} HP!`;
        team.activeQuote = {
          speaker: monster.name,
          text: monster.attackQuote,
          tone: 'monster',
        };
      }
    } else {
      team.lastCombatFx = nextFx('ghost', { hpDelta: -lossRes.actualLoss });
    }
  }
}

function scheduleBotTurnIfNeeded(room: InternalRoom, team: InternalTeam): void {
  if (team.botTimer) {
    clearTimeout(team.botTimer);
    team.botTimer = undefined;
  }
  if (room.status !== 'PLAYING' || !room.botsEnabled) return;

  const humanCount = team.players.filter((p) => !p.isBot).length;
  const isPureBotTeam = humanCount === 0;

  let activeBot: InternalPlayer | undefined;
  if (team.stage === 'CHOOSE_MATRIX' || team.stage === 'CHOOSE_GUIDE') {
    if (isPureBotTeam) activeBot = team.players[0];
  } else if (team.stage === 'MINER_MATRIX') {
    const miner = team.players.find((p) => p.role === 'MINER');
    if (miner?.isBot) activeBot = miner;
  } else if (team.stage === 'ENGINEER_INVERSE') {
    const eng = team.players.find((p) => p.role === 'ENGINEER');
    if (eng?.isBot) activeBot = eng;
  } else if (team.stage === 'KNIGHT_DECODE') {
    const knight = team.players.find((p) => p.role === 'KNIGHT');
    if (knight?.isBot) activeBot = knight;
  } else if (team.stage === 'STAGE_CLEAR') {
    if (isPureBotTeam) {
      team.botTimer = setTimeout(() => {
        if (room.status !== 'PLAYING' || team.stage !== 'STAGE_CLEAR') return;
        advanceToNextMonster(room, team, 'Small chest opened (+1 HP)!', true);
        broadcastRoom(room);
        scheduleBotTurnIfNeeded(room, team);
      }, 2200);
    }
    return;
  } else if (team.stage === 'ITEM_VOTE') {
    // Bots auto-cast their item votes if humans already voted or pure bot team
    const unvotedBots = team.players.filter((p) => p.isBot && !team.votes[p.id]);
    if (unvotedBots.length > 0 && (isPureBotTeam || team.players.some((p) => !p.isBot && team.votes[p.id]))) {
      team.botTimer = setTimeout(() => {
        if (room.status !== 'PLAYING' || team.stage !== 'ITEM_VOTE') return;
        for (const b of unvotedBots) {
          team.votes[b.id] = team.itemChoices[Math.floor(Math.random() * team.itemChoices.length)];
        }
        if (team.players.every((p) => Boolean(team.votes[p.id]))) {
          resolveItemVote(room, team);
        }
        broadcastRoom(room);
        scheduleBotTurnIfNeeded(room, team);
      }, 900);
    }
    return;
  }

  if (!activeBot) return;

  const delay = isPureBotTeam ? 2400 : 1250;
  team.botTimer = setTimeout(() => {
    if (room.status !== 'PLAYING') return;
    if (team.stage === 'CHOOSE_MATRIX') {
      const size: MatrixSize = Math.random() > 0.6 ? 3 : 2;
      team.activePuzzle = generatePuzzle(size, room.cipherMode);
      team.stage = 'CHOOSE_GUIDE';
      team.lastEventMessage = `${activeBot!.name} drew a ${size}x${size} Matrix Key.`;
    } else if (team.stage === 'CHOOSE_GUIDE') {
      team.usedGuide = true;
      team.stage = 'MINER_MATRIX';
      team.lastEventMessage = `${activeBot!.name} enabled Guide's Help.`;
    } else if (team.stage === 'MINER_MATRIX' && team.activePuzzle) {
      team.stage = 'ENGINEER_INVERSE';
      team.lastOutcomeType = 'success';
      team.lastCombatFx = nextFx('miner_lock');
      team.lastEventMessage = `${activeBot!.name} mined the numbers and passed the Key Matrix!`;
      team.activeQuote = {
        speaker: activeBot!.name,
        text: "Numbers mined and determinant locked! Passing to the Engineer!",
        tone: 'party',
      };
    } else if (team.stage === 'ENGINEER_INVERSE' && team.activePuzzle) {
      team.activePuzzle.passedInverseMatrix =
        team.activePuzzle.exactInverseMatrix ?? team.activePuzzle.inverseMatrix;
      team.stage = 'KNIGHT_DECODE';
      team.lastOutcomeType = 'success';
      team.lastCombatFx = nextFx('engineer_forge');
      team.lastEventMessage = `${activeBot!.name} forged the modular inverse key!`;
      team.activeQuote = {
        speaker: activeBot!.name,
        text: 'Inverse matrix forged cleanly! Knight, decode the message!',
        tone: 'party',
      };
    } else if (team.stage === 'KNIGHT_DECODE' && team.activePuzzle) {
      const rem = team.activePuzzle.plaintext.slice(team.activePuzzle.decodedCount);
      executeKnightStrike(room, team, activeBot!.name, rem);
    }
    team.score = computeScore(team);
    broadcastRoom(room);
    scheduleBotTurnIfNeeded(room, team);
  }, delay);
}

function populateBotsForMatch(room: InternalRoom): void {
  if (!room.botsEnabled) {
    // Strip any leftover bots
    for (const t of room.teams) {
      t.players = t.players.filter((p) => !p.isBot);
    }
    return;
  }

  const botNames = ['Spark-Bot', 'Cipher-Bot', 'Glyph-Bot'];
  for (const t of room.teams) {
    // Strip old bots first
    t.players = t.players.filter((p) => !p.isBot);
    const targetSize = 3;
    let botIdx = 0;
    while (t.players.length < targetSize) {
      const usedRoles = new Set(t.players.map((p) => p.role));
      const missingRole: Role = !usedRoles.has('MINER')
        ? 'MINER'
        : !usedRoles.has('ENGINEER')
          ? 'ENGINEER'
          : 'KNIGHT';
      t.players.push({
        id: `bot-${crypto.randomUUID().slice(0, 8)}`,
        name: botNames[botIdx % botNames.length],
        role: missingRole,
        connected: true,
        isBot: true,
        socket: null,
      });
      botIdx++;
    }
  }

  // If Solo/Duo with Bots ON has only 1 team, add 1 rival Bot Squad for Main Screen races!
  if (room.teams.length === 1) {
    const rivalTeam = makeFreshTeam(crypto.randomUUID(), 'Obsidian Rival Bots', [
      { id: `bot-${crypto.randomUUID().slice(0, 8)}`, name: 'Vex-Bot', role: 'MINER', connected: true, isBot: true, socket: null },
      { id: `bot-${crypto.randomUUID().slice(0, 8)}`, name: 'Gear-Bot', role: 'ENGINEER', connected: true, isBot: true, socket: null },
      { id: `bot-${crypto.randomUUID().slice(0, 8)}`, name: 'Blade-Bot', role: 'KNIGHT', connected: true, isBot: true, socket: null },
    ], room.encounters);
    room.teams.push(rivalTeam);
  }
}

export function searchPublicRooms(query: string): SearchableRoomSummary[] {
  const q = query.trim().toLowerCase();
  const list: SearchableRoomSummary[] = [];
  for (const room of rooms.values()) {
    if (room.visibility !== 'searchable') continue;
    if (
      q &&
      !room.name.toLowerCase().includes(q) &&
      !room.code.toLowerCase().includes(q)
    ) {
      continue;
    }
    const playerCount =
      room.unassignedPlayers.filter((p) => !p.isBot).length +
      room.teams.reduce(
        (sum, t) => sum + t.players.filter((p) => !p.isBot).length,
        0,
      );
    list.push({
      code: room.code,
      name: room.name,
      cipherMode: room.cipherMode,
      teamSizeMode: room.teamSizeMode,
      status: room.status,
      playerCount,
      teamCount: room.teams.length,
    });
  }
  return list.slice(0, 30);
}

export function attachWebSocketHandlers(wss: WebSocketServer): void {
  wss.on('connection', (ws) => {
    socketSession.set(ws, { roomCode: null, playerId: null });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        sendJson(ws, { type: 'error', message: 'Invalid JSON payload.' });
        return;
      }

      const type = String(msg.type || '');
      const session = socketSession.get(ws)!;

      // 1. CREATE ROOM
      if (type === 'room:create') {
        const playerName = String(msg.playerName || 'Raider').trim().slice(0, 20) || 'Raider';
        const roomName = String(msg.roomName || "The Matrix's Adventure").trim().slice(0, 32) || "The Matrix's Adventure";
        const visibility: RoomVisibility =
          msg.visibility === 'searchable' ? 'searchable' : 'private';
        const cipherMode: CipherMode =
          msg.cipherMode === 'mod27' || msg.cipherMode === 'simple1to26'
            ? msg.cipherMode
            : 'mod26';
        const teamSizeMode: TeamSizeMode =
          msg.teamSizeMode === 'solo' ||
          msg.teamSizeMode === 'duo' ||
          msg.teamSizeMode === 'mixed'
            ? msg.teamSizeMode
            : 'squad';
        const botsEnabled = Boolean(msg.botsEnabled);
        const relicsEnabled = msg.relicsEnabled !== false;
        const matchLength = clampMatchLength(msg.matchLength ?? DEFAULT_MATCH_LENGTH);
        const encounters = buildEncounters(matchLength);
        const asMainScreen = Boolean(msg.asMainScreen);

        const code = generateRoomCode();
        const playerId = crypto.randomUUID();

        const hostPlayer: InternalPlayer = {
          id: playerId,
          name: playerName,
          role: 'MINER',
          connected: true,
          socket: ws,
        };

        const room: InternalRoom = {
          code,
          name: roomName,
          visibility,
          cipherMode,
          teamSizeMode,
          botsEnabled,
          relicsEnabled,
          matchLength,
          encounters,
          status: 'LOBBY',
          hostPlayerId: playerId,
          winnerTeamId: null,
          mainScreenViewerIds: asMainScreen ? [playerId] : [],
          teams: asMainScreen
            ? []
            : [makeFreshTeam(crypto.randomUUID(), 'Crimson Vanguard', [hostPlayer], encounters)],
          unassignedPlayers: asMainScreen ? [hostPlayer] : [],
          createdAt: Date.now(),
        };

        rooms.set(code, room);
        session.roomCode = code;
        session.playerId = playerId;

        recordDevEvent({
          roomCode: code,
          roomName,
          eventType: 'ROOM_CREATED',
          playerName,
          cipherMode,
          details: `Mode=${teamSizeMode}, Bots=${botsEnabled}, Visibility=${visibility}, Monsters=${matchLength}`,
        });

        sendJson(ws, {
          type: 'room:joined',
          playerId,
          room: sanitizeRoom(room),
        });
        return;
      }

      // 2. JOIN ROOM
      if (type === 'room:join') {
        const code = String(msg.code || '').trim().toUpperCase();
        const playerName = String(msg.playerName || 'Raider').trim().slice(0, 20) || 'Raider';
        const resumeId = msg.playerId ? String(msg.playerId) : null;
        const asMainScreen = Boolean(msg.asMainScreen);
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'error', message: `Room "${code}" not found.` });
          return;
        }

        if (resumeId) {
          const found = findPlayerAndTeam(room, resumeId);
          if (found.player) {
            found.player.socket = ws;
            found.player.connected = true;
            session.roomCode = code;
            session.playerId = found.player.id;
            sendJson(ws, {
              type: 'room:joined',
              playerId: found.player.id,
              room: sanitizeRoom(room),
            });
            broadcastRoom(room);
            return;
          }
        }

        const playerId = crypto.randomUUID();
        const newPlayer: InternalPlayer = {
          id: playerId,
          name: playerName,
          role: 'MINER',
          connected: true,
          socket: ws,
        };

        if (asMainScreen) {
          room.mainScreenViewerIds.push(playerId);
          room.unassignedPlayers.push(newPlayer);
        } else {
          const cap = maxPlayersForRoom(room);
          const openTeam = room.teams.find(
            (t) => t.players.filter((p) => !p.isBot).length < cap,
          );
          if (room.status === 'LOBBY' && openTeam) {
            newPlayer.role = assignRoleBySlot(openTeam.players.length);
            openTeam.players.push(newPlayer);
          } else if (room.status === 'LOBBY') {
            room.teams.push(
              makeFreshTeam(
                crypto.randomUUID(),
                `Squad ${room.teams.length + 1}`,
                [newPlayer],
              ),
            );
          } else {
            room.unassignedPlayers.push(newPlayer);
          }
        }

        session.roomCode = code;
        session.playerId = playerId;

        sendJson(ws, {
          type: 'room:joined',
          playerId,
          room: sanitizeRoom(room),
        });
        broadcastRoom(room);
        return;
      }

      if (!session.roomCode || !session.playerId) {
        sendJson(ws, { type: 'error', message: 'Not connected to a room.' });
        return;
      }
      const room = rooms.get(session.roomCode);
      if (!room) {
        sendJson(ws, { type: 'error', message: 'Room no longer exists.' });
        return;
      }

      const { player, team } = findPlayerAndTeam(room, session.playerId);
      if (!player) {
        sendJson(ws, { type: 'error', message: 'Player session not found.' });
        return;
      }

      // 3. LOBBY: UPDATE SETTINGS (HOST)
      if (type === 'lobby:update_settings') {
        if (room.hostPlayerId !== player.id || room.status !== 'LOBBY') return;
        if (
          msg.cipherMode === 'mod26' ||
          msg.cipherMode === 'mod27' ||
          msg.cipherMode === 'simple1to26'
        ) {
          room.cipherMode = msg.cipherMode;
        }
        if (msg.visibility === 'private' || msg.visibility === 'searchable') {
          room.visibility = msg.visibility;
        }
        if (
          msg.teamSizeMode === 'solo' ||
          msg.teamSizeMode === 'duo' ||
          msg.teamSizeMode === 'squad' ||
          msg.teamSizeMode === 'mixed'
        ) {
          room.teamSizeMode = msg.teamSizeMode;
        }
        if (typeof msg.botsEnabled === 'boolean') {
          room.botsEnabled = msg.botsEnabled;
        }
        if (typeof msg.relicsEnabled === 'boolean') {
          room.relicsEnabled = msg.relicsEnabled;
        }
        if (msg.matchLength !== undefined) {
          room.matchLength = clampMatchLength(msg.matchLength);
          room.encounters = buildEncounters(room.matchLength);
        }
        broadcastRoom(room);
        return;
      }

      // 4. LOBBY: TOGGLE MAIN SCREEN MODE FOR THIS CLIENT
      if (type === 'lobby:toggle_main_screen') {
        if (room.status !== 'LOBBY') return;
        const currentlyMain = room.mainScreenViewerIds.includes(player.id);
        if (currentlyMain) {
          room.mainScreenViewerIds = room.mainScreenViewerIds.filter((id) => id !== player.id);
          const cap = maxPlayersForRoom(room);
          const openTeam = room.teams.find((t) => t.players.length < cap);
          const removed = removePlayerFromCurrentPlace(room, player.id);
          if (removed) {
            if (openTeam) {
              removed.role = assignRoleBySlot(openTeam.players.length);
              openTeam.players.push(removed);
            } else {
              removed.role = 'MINER';
              room.teams.push(
                makeFreshTeam(crypto.randomUUID(), `Squad ${room.teams.length + 1}`, [removed]),
              );
            }
          }
        } else {
          const removed = removePlayerFromCurrentPlace(room, player.id);
          if (removed) {
            room.mainScreenViewerIds.push(player.id);
            room.unassignedPlayers.push(removed);
          }
        }
        broadcastRoom(room);
        return;
      }

      // 5. LOBBY: CREATE TEAM
      if (type === 'lobby:create_team') {
        if (room.status !== 'LOBBY') return;
        const teamName = String(msg.teamName || '').trim().slice(0, 24);
        if (!teamName) {
          sendJson(ws, { type: 'error', message: 'Enter a team name.' });
          return;
        }
        room.mainScreenViewerIds = room.mainScreenViewerIds.filter((id) => id !== player.id);
        const removed = removePlayerFromCurrentPlace(room, player.id);
        if (!removed) return;
        removed.role = 'MINER';
        room.teams.push(makeFreshTeam(crypto.randomUUID(), teamName, [removed]));
        broadcastRoom(room);
        return;
      }

      // 6. LOBBY: JOIN TEAM
      if (type === 'lobby:join_team') {
        if (room.status !== 'LOBBY') return;
        const target = room.teams.find((t) => t.id === String(msg.teamId || ''));
        if (!target) return;
        const cap = room.teamSizeMode === 'mixed' ? 4 : maxPlayersForRoom(room);
        if (target.players.length >= cap) {
          sendJson(ws, { type: 'error', message: `Team is full (max ${cap}).` });
          return;
        }
        room.mainScreenViewerIds = room.mainScreenViewerIds.filter((id) => id !== player.id);
        const removed = removePlayerFromCurrentPlace(room, player.id);
        if (!removed) return;
        removed.role = assignRoleBySlot(target.players.length);
        target.players.push(removed);
        broadcastRoom(room);
        return;
      }

      // 7. LOBBY: PICK ROLE
      if (type === 'lobby:pick_role') {
        if (room.status !== 'LOBBY' || !team) return;
        const desired = msg.role as Role;
        if (desired !== 'MINER' && desired !== 'ENGINEER' && desired !== 'KNIGHT') return;
        const existingWithRole = team.players.find((p) => p.role === desired);
        if (existingWithRole && existingWithRole.id !== player.id) {
          const prevRole = player.role;
          player.role = desired;
          existingWithRole.role = prevRole;
        } else {
          player.role = desired;
        }
        broadcastRoom(room);
        return;
      }

      // 8. LOBBY: START MATCH (HOST)
      if (type === 'lobby:start_match') {
        if (room.hostPlayerId !== player.id || room.status !== 'LOBBY') return;
        const activeTeams = room.teams.filter((t) => t.players.some((p) => !p.isBot));
        if (activeTeams.length === 0) {
          sendJson(ws, { type: 'error', message: 'At least one player team is needed to start.' });
          return;
        }
        room.teams = activeTeams;
        room.encounters = buildEncounters(room.matchLength);
        populateBotsForMatch(room);
        room.status = 'PLAYING';
        room.winnerTeamId = null;

        for (const t of room.teams) {
          const fresh = makeFreshTeam(t.id, t.name, t.players, room.encounters);
          Object.assign(t, fresh);
          scheduleBotTurnIfNeeded(room, t);
        }

        recordDevEvent({
          roomCode: room.code,
          roomName: room.name,
          eventType: 'MATCH_STARTED',
          cipherMode: room.cipherMode,
          details: `Mode=${room.teamSizeMode}, Bots=${room.botsEnabled}, Teams=${room.teams.length}, Monsters=${room.matchLength}`,
        });
        broadcastRoom(room);
        return;
      }

      // 9. RETURN TO LOBBY (HOST)
      if (type === 'room:return_lobby') {
        if (room.hostPlayerId !== player.id) return;
        room.status = 'LOBBY';
        room.winnerTeamId = null;
        for (const t of room.teams) {
          if (t.botTimer) clearTimeout(t.botTimer);
          t.players = t.players.filter((p) => !p.isBot);
        }
        room.teams = room.teams.filter((t) => t.players.length > 0);
        for (const t of room.teams) {
          const fresh = makeFreshTeam(t.id, t.name, t.players, room.encounters);
          Object.assign(t, fresh);
        }
        broadcastRoom(room);
        return;
      }

      // 10. DEVELOPER DEBUG COMMANDS (BEARER AUTH REQUIRED)
      if (type === 'dev:debug_action') {
        const authToken = typeof msg.token === 'string' ? `Bearer ${msg.token}` : '';
        if (!verifyBearerToken(authToken)) {
          sendJson(ws, { type: 'error', message: 'Developer Bearer sign-in required for debug actions.' });
          return;
        }
        if (!team) {
          sendJson(ws, { type: 'error', message: 'Join a team in the room to run team debug tools.' });
          return;
        }
        const action = String(msg.action || '');
        if (action === 'peek_answer') {
          if (!team.activePuzzle) {
            sendJson(ws, { type: 'dev:peek_result', data: { note: 'No active puzzle drawn yet.' } });
          } else {
            sendJson(ws, {
              type: 'dev:peek_result',
              data: {
                keyMatrix: team.activePuzzle.keyMatrix,
                detRaw: team.activePuzzle.detRaw,
                detMod: team.activePuzzle.detMod,
                exactInverseMatrix: team.activePuzzle.exactInverseMatrix,
                passedInverseMatrix: team.activePuzzle.passedInverseMatrix,
                inverseMatrix:
                  team.activePuzzle.passedInverseMatrix ??
                  team.activePuzzle.exactInverseMatrix ??
                  team.activePuzzle.inverseMatrix,
                plaintext: team.activePuzzle.plaintext,
                ciphertext: team.activePuzzle.ciphertext,
                cipherNumbers: team.activePuzzle.cipherNumbers,
              },
            });
          }
          return;
        }
        if (action === 'jump_monster') {
          const idx = Math.max(
            0,
            Math.min(room.encounters.length - 1, Number(msg.encounterIndex ?? 0)),
          );
          const m = MONSTERS[room.encounters[idx]];
          team.encounterIndex = idx;
          team.monsterIndex = room.encounters[idx];
          team.monsterHp = m.maxHp;
          team.monsterMaxHp = m.maxHp;
          team.stage = 'CHOOSE_MATRIX';
          team.activePuzzle = null;
          team.usedGuide = null;
          team.wrongCells = [];
          team.tacticalUsed = { rally: false, brace: false, scout: false };
          team.scoutHintText = null;
          team.activeQuote = { speaker: m.name, text: m.introQuote, tone: 'monster' };
          team.lastEventMessage = `[Debug] Jumped to ${m.name}!`;
          broadcastRoom(room);
          return;
        }
        if (action === 'toggle_ghost') {
          team.isGhost = !team.isGhost;
          team.hp = team.isGhost ? 0 : STARTING_HP;
          team.lastOutcomeType = team.isGhost ? 'ghost' : 'success';
          team.lastCombatFx = nextFx(team.isGhost ? 'ghost' : 'heal');
          team.lastEventMessage = `[Debug] Ghost Mode ${team.isGhost ? 'ON' : 'OFF'}.`;
          broadcastRoom(room);
          return;
        }
        if (action === 'kill_monster') {
          team.monsterHp = 0;
          team.monstersDefeated += 1;
          team.scoutHintText = null;
          team.activePuzzle = null;
          if (team.encounterIndex >= room.encounters.length - 1) {
            team.stage = 'VICTORY';
            team.lastCombatFx = nextFx('victory');
          } else if (room.relicsEnabled) {
            team.itemChoices = pickRandomItems(team.items);
            team.votes = {};
            team.stage = 'ITEM_VOTE';
            team.lastCombatFx = nextFx('defeat');
          } else {
            team.itemChoices = [];
            team.votes = {};
            team.stage = 'STAGE_CLEAR';
            team.lastCombatFx = nextFx('defeat');
          }
          team.lastEventMessage = '[Debug] Monster defeated!';
          broadcastRoom(room);
          return;
        }
        if (action === 'auto_solve') {
          if (team.stage === 'CHOOSE_MATRIX') {
            const size: MatrixSize = msg.size === 3 ? 3 : 2;
            team.activePuzzle = generatePuzzle(size, room.cipherMode);
            team.usedGuide = true;
            team.wrongCells = [];
            team.scoutHintText = null;
            team.stage = 'MINER_MATRIX';
            team.lastOutcomeType = 'success';
            team.lastCombatFx = nextFx('miner_lock');
            team.lastEventMessage = `[Debug Auto-Solve] Drew ${size}x${size} Key Matrix.`;
          } else if (team.stage === 'CHOOSE_GUIDE') {
            team.usedGuide = true;
            team.wrongCells = [];
            team.stage = 'MINER_MATRIX';
            team.lastOutcomeType = 'success';
            team.lastCombatFx = nextFx('miner_lock');
            team.lastEventMessage = '[Debug Auto-Solve] Enabled Guide & entered Miner turn.';
          } else if (team.stage === 'MINER_MATRIX' && team.activePuzzle) {
            team.wrongCells = [];
            team.scoutHintText = null;
            team.stage = 'ENGINEER_INVERSE';
            team.lastOutcomeType = 'success';
            team.lastCombatFx = nextFx('miner_lock');
            team.lastEventMessage = '[Debug Auto-Solve] Locked Key Matrix & passed to Engineer.';
            team.activeQuote = {
              speaker: 'Auto-Solver (Miner)',
              text: 'Key Matrix verified automatically! Passing to the Engineer.',
              tone: 'party',
            };
          } else if (team.stage === 'ENGINEER_INVERSE' && team.activePuzzle) {
            team.wrongCells = [];
            team.scoutHintText = null;
            team.activePuzzle.passedInverseMatrix =
              team.activePuzzle.exactInverseMatrix ?? team.activePuzzle.inverseMatrix;
            team.stage = 'KNIGHT_DECODE';
            team.lastOutcomeType = 'success';
            team.lastCombatFx = nextFx('engineer_forge');
            team.lastEventMessage = '[Debug Auto-Solve] Forged Inverse Key! Ready for Knight Strike.';
            team.activeQuote = {
              speaker: 'Auto-Solver (Engineer)',
              text: 'Modular inverse locked! Ready to decode the message!',
              tone: 'party',
            };
          } else if (team.stage === 'KNIGHT_DECODE' && team.activePuzzle) {
            const rem = team.activePuzzle.plaintext.slice(team.activePuzzle.decodedCount);
            if (rem.length > 0) {
              executeKnightStrike(room, team, 'Auto-Solver', rem);
            }
          } else if (team.stage === 'ITEM_VOTE' && team.itemChoices.length > 0) {
            team.votes[player.id] = team.itemChoices[0];
            resolveItemVote(room, team);
          } else if (team.stage === 'STAGE_CLEAR') {
            advanceToNextMonster(room, team, 'Small chest opened (+1 HP)!', true);
          }
          team.score = computeScore(team);
          broadcastRoom(room);
          scheduleBotTurnIfNeeded(room, team);
          return;
        }
        if (action === 'auto_solve_turn') {
          if (team.stage === 'VICTORY') return;
          if (team.stage === 'ITEM_VOTE' && team.itemChoices.length > 0) {
            team.votes[player.id] = team.itemChoices[0];
            resolveItemVote(room, team);
          } else if (team.stage === 'STAGE_CLEAR') {
            advanceToNextMonster(room, team, 'Small chest opened (+1 HP)!', true);
          } else {
            if (!team.activePuzzle || team.stage === 'CHOOSE_MATRIX') {
              const size: MatrixSize = msg.size === 3 ? 3 : 2;
              team.activePuzzle = generatePuzzle(size, room.cipherMode);
              team.usedGuide = true;
            }
            if (team.usedGuide === null) team.usedGuide = true;
            team.wrongCells = [];
            team.scoutHintText = null;
            if (team.activePuzzle) {
              const rem = team.activePuzzle.plaintext.slice(team.activePuzzle.decodedCount);
              if (rem.length > 0) {
                executeKnightStrike(room, team, 'Auto-Solver', rem);
              }
            }
          }
          team.score = computeScore(team);
          broadcastRoom(room);
          scheduleBotTurnIfNeeded(room, team);
          return;
        }
        return;
      }

      // GAMEPLAY ACTIONS
      if (room.status !== 'PLAYING' || !team) return;

      if (type === 'game:choose_matrix') {
        if (team.stage !== 'CHOOSE_MATRIX') return;
        const size: MatrixSize = msg.size === 3 ? 3 : 2;
        team.activePuzzle = generatePuzzle(size, room.cipherMode);
        team.stage = 'CHOOSE_GUIDE';
        team.wrongCells = [];
        team.lastOutcomeType = 'neutral';
        team.lastCombatFx = nextFx('none');
        team.lastEventMessage = `Drew a ${size}x${size} key from the Matrix Bag.`;
        broadcastRoom(room);
        return;
      }

      if (type === 'game:choose_guide') {
        if (team.stage !== 'CHOOSE_GUIDE') return;
        team.usedGuide = Boolean(msg.useGuide);
        team.stage = 'MINER_MATRIX';
        team.wrongCells = [];
        team.lastOutcomeType = 'neutral';
        team.lastCombatFx = nextFx('none');
        team.lastEventMessage = team.usedGuide
          ? 'Guide ON: error highlights active (+0% DMG).'
          : 'No Guide (+15% DMG)! Mistakes deal -2 HP & restart puzzle.';
        broadcastRoom(room);
        scheduleBotTurnIfNeeded(room, team);
        return;
      }

      if (type === 'game:submit_miner') {
        if (team.stage !== 'MINER_MATRIX' || !team.activePuzzle) return;
        if (!canActForStage(team, player)) {
          sendJson(ws, { type: 'error', message: 'Waiting on your team Miner.' });
          return;
        }
        const matrix = msg.matrix as number[][];
        const det = Number(msg.determinant);
        const res = validateMinerSubmission(team.activePuzzle, matrix, det);

        recordDevEvent({
          roomCode: room.code,
          roomName: room.name,
          eventType: 'MATRIX_SUBMITTED',
          teamId: team.id,
          teamName: team.name,
          playerName: player.name,
          cipherMode: room.cipherMode,
          matrixSize: team.activePuzzle.size,
          usedGuide: team.usedGuide,
          correct: res.ok,
          details: res.ok
            ? `Miner deduced Key Matrix K & det(K)`
            : `Wrong: ${res.wrongCells.join(' ')}`,
        });

        if (res.ok) {
          team.wrongCells = [];
          team.stage = 'ENGINEER_INVERSE';
          team.lastOutcomeType = 'success';
          team.lastCombatFx = nextFx('miner_lock');
          team.lastEventMessage = `${player.name} deduced Key Matrix K & det(K)! Passed to Engineer.`;
          team.activeQuote = {
            speaker: `${player.name} (Miner)`,
            text: `Key Matrix locked and det(K) calculated! Passing to Engineer!`,
            tone: 'party',
          };
        } else if (team.usedGuide) {
          team.wrongCells = res.wrongCells;
          team.lastOutcomeType = 'error';
          team.lastCombatFx = nextFx('counter');
          team.lastEventMessage = 'Guide spotted a mistake in highlighted cells. Adjust & retry!';
        } else {
          const lossRes = applyTeamHpLoss(room, team, 2, 'Failed Miner matrix without Guide');
          team.activePuzzle = null;
          team.usedGuide = null;
          team.wrongCells = [];
          team.stage = 'CHOOSE_MATRIX';
          team.lastOutcomeType = team.isGhost ? 'ghost' : 'counter';
          team.lastCombatFx = nextFx(
            team.isGhost ? 'ghost' : lossRes.blocked ? 'shield' : 'counter',
            { hpDelta: -lossRes.actualLoss },
          );
          if (!team.isGhost && !lossRes.blocked) {
            team.lastEventMessage = 'Wrong matrix without Guide! -2 HP & restart matrix.';
          }
        }
        team.score = computeScore(team);
        broadcastRoom(room);
        scheduleBotTurnIfNeeded(room, team);
        return;
      }

      if (type === 'game:submit_engineer') {
        if (team.stage !== 'ENGINEER_INVERSE' || !team.activePuzzle) return;
        if (!canActForStage(team, player)) {
          sendJson(ws, { type: 'error', message: 'Waiting on your team Engineer.' });
          return;
        }
        const inverse = msg.inverseMatrix as number[][];
        const res = validateEngineerSubmission(team.activePuzzle, inverse);

        recordDevEvent({
          roomCode: room.code,
          roomName: room.name,
          eventType: 'INVERSE_SUBMITTED',
          teamId: team.id,
          teamName: team.name,
          playerName: player.name,
          cipherMode: room.cipherMode,
          matrixSize: team.activePuzzle.size,
          usedGuide: team.usedGuide,
          correct: res.ok,
          details: res.ok ? 'Engineer solved inverse' : `Wrong: ${res.wrongCells.join(' ')}`,
        });

        if (res.ok) {
          team.activePuzzle.passedInverseMatrix = inverse.map((row) =>
            row.map((v) => Math.trunc(Number(v))),
          );
          team.wrongCells = [];
          team.stage = 'KNIGHT_DECODE';
          const healed =
            team.activePuzzle.size === 3 &&
            team.items.includes('vampiric_pick') &&
            !team.isGhost;
          if (healed) {
            team.hp = Math.min(team.maxHp, team.hp + 2);
          }
          team.lastOutcomeType = 'success';
          team.lastCombatFx = nextFx(healed ? 'heal' : 'engineer_forge', {
            hpDelta: healed ? 2 : 0,
          });
          team.lastEventMessage = healed
            ? `${player.name} forged K⁻¹ & Vampiric Pickaxe healed +2 HP!`
            : `${player.name} passed K⁻¹ to Knight! Decode "${team.activePuzzle.ciphertext}"!`;
          team.activeQuote = {
            speaker: `${player.name} (Engineer)`,
            text: 'Inverse Key K⁻¹ forged and passed! Knight, decode the message!',
            tone: 'party',
          };
        } else if (team.usedGuide) {
          team.wrongCells = res.wrongCells;
          team.lastOutcomeType = 'error';
          team.lastCombatFx = nextFx('counter');
          team.lastEventMessage = 'Guide highlighted wrong inverse cells. Fix & retry!';
        } else {
          const lossRes = applyTeamHpLoss(room, team, 2, 'Failed Engineer inverse without Guide');
          team.activePuzzle = null;
          team.usedGuide = null;
          team.wrongCells = [];
          team.stage = 'CHOOSE_MATRIX';
          team.lastOutcomeType = team.isGhost ? 'ghost' : 'counter';
          team.lastCombatFx = nextFx(
            team.isGhost ? 'ghost' : lossRes.blocked ? 'shield' : 'counter',
            { hpDelta: -lossRes.actualLoss },
          );
          if (!team.isGhost && !lossRes.blocked) {
            team.lastEventMessage = 'Wrong inverse without Guide! -2 HP & restart matrix.';
          }
        }
        team.score = computeScore(team);
        broadcastRoom(room);
        scheduleBotTurnIfNeeded(room, team);
        return;
      }

      if (type === 'game:submit_knight') {
        if (team.stage !== 'KNIGHT_DECODE' || !team.activePuzzle) return;
        if (!canActForStage(team, player)) {
          sendJson(ws, { type: 'error', message: 'Waiting on your team Knight.' });
          return;
        }
        executeKnightStrike(room, team, player.name, String(msg.letters || ''));
        team.score = computeScore(team);
        broadcastRoom(room);
        scheduleBotTurnIfNeeded(room, team);
        return;
      }

      if (type === 'game:vote_item') {
        if (team.stage !== 'ITEM_VOTE') return;
        const itemId = msg.itemId as ItemId;
        if (!team.itemChoices.includes(itemId)) return;
        team.votes[player.id] = itemId;

        const allHumansVoted = team.players
          .filter((p) => !p.isBot)
          .every((p) => Boolean(team.votes[p.id]));
        if (allHumansVoted && room.botsEnabled) {
          for (const b of team.players.filter((p) => p.isBot && !team.votes[p.id])) {
            team.votes[b.id] = team.itemChoices[Math.floor(Math.random() * team.itemChoices.length)];
          }
        }
        if (team.players.every((p) => Boolean(team.votes[p.id]))) {
          resolveItemVote(room, team);
          scheduleBotTurnIfNeeded(room, team);
        } else {
          team.lastOutcomeType = 'neutral';
          team.lastEventMessage = `${player.name} voted! Waiting on teammates...`;
        }
        broadcastRoom(room);
        return;
      }

      if (type === 'game:finalize_vote') {
        if (team.stage !== 'ITEM_VOTE') return;
        if (Object.keys(team.votes).length === 0) return;
        resolveItemVote(room, team);
        broadcastRoom(room);
        scheduleBotTurnIfNeeded(room, team);
        return;
      }

      if (type === 'game:advance_stage') {
        if (team.stage !== 'STAGE_CLEAR') return;
        advanceToNextMonster(room, team, 'Small chest opened (+1 HP)!', true);
        broadcastRoom(room);
        scheduleBotTurnIfNeeded(room, team);
        return;
      }

      if (type === 'game:rally') {
        if (team.stage === 'VICTORY' || team.tacticalUsed.rally) return;
        team.tacticalUsed.rally = true;
        if (!team.isGhost && team.hp < team.maxHp) {
          team.hp = Math.min(team.maxHp, team.hp + 1);
          team.lastCombatFx = nextFx('rally', { hpDelta: 1 });
          team.lastEventMessage = `${player.name} sounded a Rally Cry (+1 HP)!`;
        } else {
          team.shieldCharges += 1;
          team.lastCombatFx = nextFx('rally');
          team.lastEventMessage = `${player.name} rallied the squad (+1 Runic Shield)!`;
        }
        team.lastOutcomeType = 'success';
        team.activeQuote = {
          speaker: `${player.name} (Rally)`,
          text: 'Hold the line, Raiders! Our math strikes true!',
          tone: 'party',
        };
        team.score = computeScore(team);
        broadcastRoom(room);
        return;
      }

      if (type === 'game:brace') {
        if (team.stage === 'VICTORY' || team.tacticalUsed.brace) return;
        team.tacticalUsed.brace = true;
        team.shieldCharges += 1;
        team.lastOutcomeType = 'success';
        team.lastCombatFx = nextFx('shield');
        team.lastEventMessage = `${player.name} raised a Runic Guard (+1 Shield charge)!`;
        team.activeQuote = {
          speaker: `${player.name} (Guard)`,
          text: 'Shields raised! Even a counterattack will bounce right off!',
          tone: 'party',
        };
        broadcastRoom(room);
        return;
      }

      if (type === 'game:scout') {
        if (team.stage === 'VICTORY' || team.tacticalUsed.scout) return;
        team.tacticalUsed.scout = true;
        const m = MONSTERS[team.monsterIndex];
        let hint = `${m.name} (${m.tier}): 3x3 bursts deal heavy armor-breaking damage!`;
        if (team.activePuzzle) {
          if (team.stage === 'MINER_MATRIX') {
            const puz = team.activePuzzle;
            const anchorSet = new Set(puz.clues.anchors.map((a) => `${a.row},${a.col}`));
            let found: { r: number; c: number; v: number } | null = null;
            for (let r = 0; r < puz.size && !found; r++) {
              for (let c = 0; c < puz.size && !found; c++) {
                if (!anchorSet.has(`${r},${c}`)) {
                  found = { r, c, v: puz.keyMatrix[r][c] };
                }
              }
            }
            hint = found
              ? `Scout Clue: Row ${found.r + 1}, Col ${found.c + 1} holds ${found.v} (mod det ≡ ${puz.detMod}).`
              : `Scout Clue: Matrix determinant ≡ ${puz.detMod} (mod ${puz.modulus}).`;
          } else if (team.stage === 'ENGINEER_INVERSE') {
            const puz = team.activePuzzle;
            const hintVal = puz.exactInverseMatrix?.[0]?.[0] ?? puz.inverseMatrix[0][0];
            hint = `Scout Clue: Top-left entry of K⁻¹ is ${hintVal} (mod ${puz.modulus}).`;
          } else if (team.stage === 'KNIGHT_DECODE') {
            const puz = team.activePuzzle;
            const nextChar = puz.plaintext[puz.decodedCount] ?? '';
            hint = nextChar
              ? `Scout Clue: The decoded message starts with "${nextChar}".`
              : `Scout Clue: ${puz.plaintext.length}-letter cipher word ready to strike.`;
          }
        }
        team.scoutHintText = hint;
        team.lastOutcomeType = 'success';
        team.lastCombatFx = nextFx('scout');
        team.lastEventMessage = `${player.name} scouted the dungeon lock!`;
        team.activeQuote = {
          speaker: `${player.name} (Scout)`,
          text: hint,
          tone: 'party',
        };
        broadcastRoom(room);
        return;
      }

      if (type === 'game:emote') {
        const text = String(msg.text || '').trim().slice(0, 80);
        if (!text) return;
        team.activeQuote = {
          speaker: `${player.name} (${player.role})`,
          text,
          tone: 'party',
        };
        broadcastRoom(room);
        return;
      }
    });

    ws.on('close', () => {
      const session = socketSession.get(ws);
      if (!session?.roomCode || !session?.playerId) return;
      const room = rooms.get(session.roomCode);
      if (!room) return;
      const { player } = findPlayerAndTeam(room, session.playerId);
      if (player) {
        player.connected = false;
        player.socket = null;
        broadcastRoom(room);
      }
    });
  });
}
