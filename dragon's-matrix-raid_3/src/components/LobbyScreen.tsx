import React, { useEffect, useState } from 'react';
import {
  CipherMode,
  PublicRoomState,
  Role,
  RoleSkinsMap,
  RoomVisibility,
  SearchableRoomSummary,
  TeamSizeMode,
} from '../shared/types';
import { soundFX } from '../utils/sound';
import { CustomSpritesMap } from '../utils/spriteStore';
import { SkipRoleGuidesMap } from '../utils/roleGuidePrefs';
import { PixelSprite } from './PixelSprite';
import { PixelTorch } from './PixelTorch';
import { PixelUiIcon } from './PixelUiIcon';

interface LobbyScreenProps {
  connected: boolean;
  playerId: string | null;
  room: PublicRoomState | null;
  errorMessage: string | null;
  onClearError: () => void;
  onBackToTitle: () => void;
  onCreateRoom: (
    playerName: string,
    roomName: string,
    visibility: RoomVisibility,
    cipherMode: CipherMode,
    teamSizeMode: TeamSizeMode,
    botsEnabled: boolean,
    relicsEnabled: boolean,
    asMainScreen: boolean,
    monsterCount?: number,
    startingHp?: number,
    tacticsEnabled?: boolean,
    matrix2x2Limit?: number,
  ) => void;
  onJoinRoom: (code: string, playerName: string, asMainScreen?: boolean) => void;
  onLeaveRoom: () => void;
  onUpdateSettings: (
    visibility: RoomVisibility,
    cipherMode: CipherMode,
    teamSizeMode: TeamSizeMode,
    botsEnabled: boolean,
    relicsEnabled: boolean,
    monsterCount?: number,
    startingHp?: number,
    tacticsEnabled?: boolean,
    matrix2x2Limit?: number,
  ) => void;
  onToggleMainScreen: () => void;
  onCreateTeam: (teamName: string) => void;
  onJoinTeam: (teamId: string) => void;
  onPickRole: (role: Role) => void;
  onStartMatch: () => void;
  customSprites: CustomSpritesMap;
  roleSkins: RoleSkinsMap;
  onOpenSkins: () => void;
  onOpenMusicSettings: () => void;
  musicMuted: boolean;
  muted: boolean;
  skipRoleGuides: SkipRoleGuidesMap;
  onToggleSkipRoleGuide: (role: Role) => void;
}

const MODE_LABELS: Record<TeamSizeMode, string> = {
  solo: 'Solo (1P)',
  duo: 'Duo (2P)',
  squad: 'Squad (3–4P)',
  mixed: 'Mixed',
};

const MODE_DESCRIPTIONS: Record<TeamSizeMode, string> = {
  solo: '1 Raider tackles every puzzle stage, with optional AI squadmates.',
  duo: '2 Raiders split the cipher workflow, or add bots for a full 3-role crew.',
  squad: '3–4 Raiders rotate Miner, Engineer, and Knight duties each monster.',
  mixed: 'Solo, Duo, and Squad teams race side by side with balanced damage.',
};

const CIPHER_OPTIONS: Array<{
  id: CipherMode;
  label: string;
  preview: string;
}> = [
  { id: 'mod26', label: 'A–Z mod 26', preview: 'A=0 · B=1 · … · Z=25 (Standard mod 26)' },
  { id: 'mod27', label: 'mod 27 (_)', preview: 'A=0 · … · Z=25 · _=26 (Includes space)' },
  { id: 'simple1to26', label: '1–26', preview: 'A=1 · B=2 · … · Z=26 (1-indexed A–Z)' },
];

const DungeonBackdrop: React.FC = () => (
  <>
    <div
      className="fixed inset-0 pointer-events-none"
      style={{
        background:
          'radial-gradient(circle at 50% 18%, rgba(245, 158, 11, 0.08) 0%, rgba(20, 22, 31, 0.45) 45%, rgba(10, 12, 18, 0.92) 100%)',
      }}
    />
    {/* Pixel Wall Torches anchored on outer stone pillars */}
    <PixelTorch className="hidden xl:block fixed left-6 top-28" />
    <PixelTorch className="hidden xl:block fixed right-6 top-28" />
    {/* Rising Pixel Embers */}
    <div
      className="hidden sm:block fixed left-16 bottom-12 w-1.5 h-1.5 bg-amber-400/60 animate-ember pointer-events-none"
      style={{ animationDelay: '0.3s' }}
    />
    <div
      className="hidden sm:block fixed right-16 bottom-16 w-1.5 h-1.5 bg-orange-400/60 animate-ember pointer-events-none"
      style={{ animationDelay: '1.3s' }}
    />
  </>
);

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  connected,
  playerId,
  room,
  errorMessage,
  onClearError,
  onBackToTitle,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onUpdateSettings,
  onToggleMainScreen,
  onCreateTeam,
  onJoinTeam,
  onPickRole,
  onStartMatch,
  customSprites,
  roleSkins,
  onOpenSkins,
  onOpenMusicSettings,
  musicMuted,
  muted,
  skipRoleGuides,
  onToggleSkipRoleGuide,
}) => {
  const [playerName, setPlayerName] = useState(() => {
    try {
      return localStorage.getItem('dmr_player_name') || 'Raider';
    } catch {
      return 'Raider';
    }
  });
  const [roomName, setRoomName] = useState("The Matrix's Adventure");
  const [visibility, setVisibility] = useState<RoomVisibility>('private');
  const [cipherMode, setCipherMode] = useState<CipherMode>('mod26');
  const [teamSizeMode, setTeamSizeMode] = useState<TeamSizeMode>('solo');
  const [monsterCount, setMonsterCount] = useState<number>(4);
  const [startingHp, setStartingHp] = useState<number>(15);
  const [matrix2x2Limit, setMatrix2x2Limit] = useState<number>(3);
  const [botsEnabled, setBotsEnabled] = useState(true);
  const [relicsEnabled, setRelicsEnabled] = useState(true);
  const [tacticsEnabled, setTacticsEnabled] = useState(true);
  const [joinAsMainScreen, setJoinAsMainScreen] = useState(false);

  const [openCreate, setOpenCreate] = useState(false);
  const [openJoin, setOpenJoin] = useState(false);

  const [joinCode, setJoinCode] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchableRoomSummary[]>([]);
  const [searching, setSearching] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('dmr_player_name', playerName);
    } catch {
      // ignore
    }
  }, [playerName]);

  const fetchRooms = async (q: string) => {
    setSearching(true);
    try {
      const res = await fetch(`/api/rooms?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = (await res.json()) as { rooms: SearchableRoomSummary[] };
        setSearchResults(data.rooms || []);
      }
    } catch {
      // ignore
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (!room) {
      void fetchRooms('');
    }
  }, [room]);

  const handleCopyCode = () => {
    if (!room) return;
    soundFX.tap();
    void navigator.clipboard?.writeText(room.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const activeCipherInfo =
    CIPHER_OPTIONS.find((c) => c.id === cipherMode) ?? CIPHER_OPTIONS[0];

  // ============================================================================
  // INSIDE A JOINED ROOM LOBBY (STAGING HALL)
  // ============================================================================
  if (room) {
    const isHost = room.hostPlayerId === playerId;
    const isMainScreen = Boolean(playerId && room.mainScreenViewerIds.includes(playerId));
    const myTeam = room.teams.find((t) => t.players.some((p) => p.id === playerId));
    const myPlayer = myTeam?.players.find((p) => p.id === playerId);

    return (
      <div className="relative min-h-screen pixel-brick-bg text-[#F3EAD8] p-4 sm:p-6 overflow-x-hidden">
        <DungeonBackdrop />

        <div className="relative z-10 max-w-5xl mx-auto space-y-5">
          {/* Room Header Plaque */}
          <div className="pixel-panel-gold p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="font-pixel text-lg sm:text-xl text-amber-400">
                  {room.name}
                </h1>
                <span className="text-xs sm:text-sm font-sans text-[#CBD5E1]">
                  {MODE_LABELS[room.teamSizeMode]}
                  {' · '}
                  <span className="font-pixel text-amber-300 tabular-nums">{room.monsterCount}</span> Monsters
                  {' · '}
                  <span className="font-pixel text-rose-300 tabular-nums">{room.startingHp}</span> HP
                  {' · '}
                  <span className="font-pixel text-emerald-300 tabular-nums">{room.matrix2x2Limit}</span> × 2x2
                  {' · '}
                  {room.botsEnabled ? 'Bots ON' : 'Bots OFF'}
                  {' · '}
                  {room.relicsEnabled ? 'Relics ON' : 'Relics OFF'}
                  {' · '}
                  {room.tacticsEnabled ? 'Tactics ON' : 'Tactics OFF'}
                  {' · '}
                  {room.visibility === 'private' ? 'Private' : 'Searchable'}
                </span>
              </div>

              <div className="mt-2.5 flex items-center gap-3 flex-wrap">
                <div className="bg-[#10121A] pixel-border px-3 py-1.5 flex items-center gap-2.5">
                  <span className="text-xs font-sans font-semibold text-[#CBD5E1]">ROOM CODE</span>
                  <span className="font-pixel text-base sm:text-lg tracking-[0.2em] text-amber-300 tabular-nums">
                    {room.code}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="min-h-[40px] px-3.5 bg-[#262B3D] hover:bg-[#323850] text-xs sm:text-sm font-sans font-semibold pixel-btn flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <>
                      <PixelUiIcon name="check" className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Copied</span>
                    </>
                  ) : (
                    <>
                      <PixelUiIcon name="copy" className="w-3.5 h-3.5 text-amber-400" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={onOpenMusicSettings}
                className="min-h-[42px] px-3.5 bg-[#262B3D] hover:bg-[#323850] text-emerald-300 text-xs sm:text-sm font-sans font-semibold pixel-btn flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <PixelUiIcon name="music" className="w-4 h-4" />
                <span>{musicMuted || muted ? 'Music (OFF)' : 'Music'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  onOpenSkins();
                }}
                className="min-h-[42px] px-3.5 bg-[#262B3D] hover:bg-[#323850] text-amber-300 text-xs sm:text-sm font-sans font-semibold pixel-btn flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <PixelUiIcon name="sparkles" className="w-4 h-4" />
                <span>Role Skins</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  onToggleMainScreen();
                }}
                className={`min-h-[42px] px-3.5 text-xs sm:text-sm font-sans font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  isMainScreen
                    ? 'bg-sky-400 text-[#14161F] font-bold pixel-btn'
                    : 'bg-[#262B3D] hover:bg-[#323850] text-[#F3EAD8] pixel-btn'
                }`}
              >
                <PixelUiIcon name="monitor" className="w-4 h-4" />
                <span>{isMainScreen ? 'Main Screen Active' : 'Switch to Main Screen'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  onLeaveRoom();
                }}
                className="min-h-[42px] px-3.5 bg-[#262B3D] hover:bg-[#323850] text-xs sm:text-sm font-sans font-semibold pixel-btn flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <PixelUiIcon name="arrow-left" className="w-4 h-4" />
                <span>Leave</span>
              </button>

              {isHost && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.minerLock();
                    onStartMatch();
                  }}
                  className="min-h-[44px] px-5 bg-amber-500 hover:bg-amber-400 text-[#14161F] font-pixel text-sm pixel-btn-gold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <PixelUiIcon name="play" className="w-4 h-4" />
                  <span>Start Raid</span>
                </button>
              )}
            </div>
          </div>

          {errorMessage && (
            <div className="bg-rose-950/90 pixel-border text-rose-200 px-4 py-3 text-sm flex items-center justify-between">
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={onClearError}
                className="px-2.5 py-1 bg-[#14161F] text-rose-200 pixel-btn text-xs ml-4 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {isMainScreen && (
            <div className="bg-sky-950/60 pixel-border-cyan px-4 py-3 text-sm text-sky-200 flex items-center gap-3">
              <PixelUiIcon name="monitor" className="w-4 h-4 text-sky-400 shrink-0" />
              <span>
                You are in <strong>Main Screen Mode</strong>: this screen displays the Dungeon Map and Live Leaderboard once the raid starts, keeping player phones focused on battle.
              </span>
            </div>
          )}

          {/* Host Mode & Cipher Configuration */}
          {isHost && (
            <div className="pixel-panel p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-sans font-bold text-xs text-amber-400 mr-1">MODE:</span>
                  {(['solo', 'duo', 'squad', 'mixed'] as TeamSizeMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        onUpdateSettings(
                          room.visibility,
                          room.cipherMode,
                          m,
                          room.botsEnabled,
                          room.relicsEnabled,
                          room.monsterCount,
                          room.startingHp,
                          room.tacticsEnabled,
                          room.matrix2x2Limit,
                        );
                      }}
                      className={`min-h-[40px] px-3 text-xs sm:text-sm font-sans font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        room.teamSizeMode === m
                          ? 'bg-amber-500 text-[#14161F] font-bold pixel-btn-gold'
                          : 'bg-[#14161F] text-[#E2E8F0] hover:bg-[#262B3D] pixel-btn'
                      }`}
                    >
                      {MODE_LABELS[m]}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      onUpdateSettings(
                        room.visibility,
                        room.cipherMode,
                        room.teamSizeMode,
                        !room.botsEnabled,
                        room.relicsEnabled,
                        room.monsterCount,
                        room.startingHp,
                        room.tacticsEnabled,
                        room.matrix2x2Limit,
                      );
                    }}
                    className={`min-h-[40px] px-3.5 text-xs sm:text-sm font-sans font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                      room.botsEnabled
                        ? 'bg-emerald-500 text-[#14161F] font-bold pixel-btn-emerald'
                        : 'bg-[#14161F] text-[#E2E8F0] pixel-btn'
                    }`}
                  >
                    <PixelUiIcon name="bot" className="w-4 h-4" />
                    <span>Bots: {room.botsEnabled ? 'ON' : 'OFF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      onUpdateSettings(
                        room.visibility,
                        room.cipherMode,
                        room.teamSizeMode,
                        room.botsEnabled,
                        !room.relicsEnabled,
                        room.monsterCount,
                        room.startingHp,
                        room.tacticsEnabled,
                        room.matrix2x2Limit,
                      );
                    }}
                    className={`min-h-[40px] px-3.5 text-xs sm:text-sm font-sans font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                      room.relicsEnabled
                        ? 'bg-amber-500 text-[#14161F] font-bold pixel-btn-gold'
                        : 'bg-[#14161F] text-[#E2E8F0] pixel-btn'
                    }`}
                  >
                    <PixelUiIcon name="sparkles" className="w-4 h-4" />
                    <span>Relics: {room.relicsEnabled ? 'ON' : 'OFF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      onUpdateSettings(
                        room.visibility,
                        room.cipherMode,
                        room.teamSizeMode,
                        room.botsEnabled,
                        room.relicsEnabled,
                        room.monsterCount,
                        room.startingHp,
                        !room.tacticsEnabled,
                        room.matrix2x2Limit,
                      );
                    }}
                    className={`min-h-[40px] px-3.5 text-xs sm:text-sm font-sans font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                      room.tacticsEnabled
                        ? 'bg-sky-400 text-[#14161F] font-bold pixel-btn'
                        : 'bg-[#14161F] text-[#E2E8F0] pixel-btn'
                    }`}
                  >
                    <PixelUiIcon name="shield" className="w-4 h-4" />
                    <span>Tactics: {room.tacticsEnabled ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t-2 border-[#2A3045]">
                <div className="flex bg-[#10121A] p-1 pixel-border gap-1.5">
                  {(['private', 'searchable'] as RoomVisibility[]).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        onUpdateSettings(
                          v,
                          room.cipherMode,
                          room.teamSizeMode,
                          room.botsEnabled,
                          room.relicsEnabled,
                          room.monsterCount,
                          room.startingHp,
                          room.tacticsEnabled,
                          room.matrix2x2Limit,
                        );
                      }}
                      className={`min-h-[40px] px-3 text-xs sm:text-sm font-sans font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                        room.visibility === v
                          ? 'bg-amber-500 text-[#14161F] font-bold pixel-btn-gold'
                          : 'text-[#E2E8F0] hover:text-white pixel-btn bg-[#1C202E]'
                      }`}
                    >
                      {v === 'private' ? (
                        <PixelUiIcon name="lock" className="w-3.5 h-3.5" />
                      ) : (
                        <PixelUiIcon name="globe" className="w-3.5 h-3.5" />
                      )}
                      <span>{v === 'private' ? 'Private' : 'Searchable'}</span>
                    </button>
                  ))}
                </div>

                <div className="flex bg-[#10121A] p-1 pixel-border gap-1.5 flex-wrap">
                  {CIPHER_OPTIONS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        onUpdateSettings(
                          room.visibility,
                          m.id,
                          room.teamSizeMode,
                          room.botsEnabled,
                          room.relicsEnabled,
                          room.monsterCount,
                          room.startingHp,
                          room.tacticsEnabled,
                          room.matrix2x2Limit,
                        );
                      }}
                      className={`min-h-[40px] px-3 text-xs sm:text-sm font-sans font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        room.cipherMode === m.id
                          ? 'bg-emerald-500 text-[#14161F] font-bold pixel-btn-emerald'
                          : 'text-[#E2E8F0] hover:text-white pixel-btn bg-[#1C202E]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 bg-[#10121A] px-2.5 py-1 pixel-border">
                    <span className="text-xs font-sans font-bold text-amber-300 whitespace-nowrap">
                      MONSTERS:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        const next = Math.max(1, room.monsterCount - 1);
                        onUpdateSettings(
                          room.visibility,
                          room.cipherMode,
                          room.teamSizeMode,
                          room.botsEnabled,
                          room.relicsEnabled,
                          next,
                          room.startingHp,
                          room.tacticsEnabled,
                          room.matrix2x2Limit,
                        );
                      }}
                      className="w-8 h-8 bg-[#262B3D] hover:bg-[#323850] pixel-btn font-pixel text-xs cursor-pointer"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={room.monsterCount}
                      onChange={(e) => {
                        const val = Math.max(1, Math.min(12, Math.trunc(Number(e.target.value) || 1)));
                        onUpdateSettings(
                          room.visibility,
                          room.cipherMode,
                          room.teamSizeMode,
                          room.botsEnabled,
                          room.relicsEnabled,
                          val,
                          room.startingHp,
                          room.tacticsEnabled,
                          room.matrix2x2Limit,
                        );
                      }}
                      aria-label="Dungeon monster count"
                      className="w-12 h-8 text-center pixel-num-input text-sm font-bold tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        const next = Math.min(12, room.monsterCount + 1);
                        onUpdateSettings(
                          room.visibility,
                          room.cipherMode,
                          room.teamSizeMode,
                          room.botsEnabled,
                          room.relicsEnabled,
                          next,
                          room.startingHp,
                          room.tacticsEnabled,
                          room.matrix2x2Limit,
                        );
                      }}
                      className="w-8 h-8 bg-[#262B3D] hover:bg-[#323850] pixel-btn font-pixel text-xs cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 bg-[#10121A] px-2.5 py-1 pixel-border">
                    <span className="text-xs font-sans font-bold text-rose-300 whitespace-nowrap">
                      START HP:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        const next = Math.max(5, room.startingHp - 1);
                        onUpdateSettings(
                          room.visibility,
                          room.cipherMode,
                          room.teamSizeMode,
                          room.botsEnabled,
                          room.relicsEnabled,
                          room.monsterCount,
                          next,
                          room.tacticsEnabled,
                          room.matrix2x2Limit,
                        );
                      }}
                      className="w-8 h-8 bg-[#262B3D] hover:bg-[#323850] pixel-btn font-pixel text-xs cursor-pointer"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={5}
                      max={30}
                      value={room.startingHp}
                      onChange={(e) => {
                        const val = Math.max(5, Math.min(30, Math.trunc(Number(e.target.value) || 5)));
                        onUpdateSettings(
                          room.visibility,
                          room.cipherMode,
                          room.teamSizeMode,
                          room.botsEnabled,
                          room.relicsEnabled,
                          room.monsterCount,
                          val,
                          room.tacticsEnabled,
                          room.matrix2x2Limit,
                        );
                      }}
                      aria-label="Starting party HP"
                      className="w-12 h-8 text-center pixel-num-input text-sm font-bold tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        const next = Math.min(30, room.startingHp + 1);
                        onUpdateSettings(
                          room.visibility,
                          room.cipherMode,
                          room.teamSizeMode,
                          room.botsEnabled,
                          room.relicsEnabled,
                          room.monsterCount,
                          next,
                          room.tacticsEnabled,
                          room.matrix2x2Limit,
                        );
                      }}
                      className="w-8 h-8 bg-[#262B3D] hover:bg-[#323850] pixel-btn font-pixel text-xs cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 bg-[#10121A] px-2.5 py-1 pixel-border">
                    <span className="text-xs font-sans font-bold text-emerald-300 whitespace-nowrap">
                      2x2 LIMIT:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        const next = Math.max(0, room.matrix2x2Limit - 1);
                        onUpdateSettings(
                          room.visibility,
                          room.cipherMode,
                          room.teamSizeMode,
                          room.botsEnabled,
                          room.relicsEnabled,
                          room.monsterCount,
                          room.startingHp,
                          room.tacticsEnabled,
                          next,
                        );
                      }}
                      className="w-8 h-8 bg-[#262B3D] hover:bg-[#323850] pixel-btn font-pixel text-xs cursor-pointer"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={room.matrix2x2Limit}
                      onChange={(e) => {
                        const rawVal = Math.trunc(Number(e.target.value));
                        const val = Number.isFinite(rawVal)
                          ? Math.max(0, Math.min(20, rawVal))
                          : 0;
                        onUpdateSettings(
                          room.visibility,
                          room.cipherMode,
                          room.teamSizeMode,
                          room.botsEnabled,
                          room.relicsEnabled,
                          room.monsterCount,
                          room.startingHp,
                          room.tacticsEnabled,
                          val,
                        );
                      }}
                      aria-label="2x2 matrix limit per team"
                      className="w-12 h-8 text-center pixel-num-input text-sm font-bold tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        const next = Math.min(20, room.matrix2x2Limit + 1);
                        onUpdateSettings(
                          room.visibility,
                          room.cipherMode,
                          room.teamSizeMode,
                          room.botsEnabled,
                          room.relicsEnabled,
                          room.monsterCount,
                          room.startingHp,
                          room.tacticsEnabled,
                          next,
                        );
                      }}
                      className="w-8 h-8 bg-[#262B3D] hover:bg-[#323850] pixel-btn font-pixel text-xs cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Role Guide Auto-Popup Preferences */}
          <div className="pixel-panel px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs sm:text-sm font-sans font-bold text-[#E2E8F0]">
              Auto Role Guides (on your turns):
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {(['MINER', 'ENGINEER', 'KNIGHT'] as Role[]).map((r) => {
                const enabled = !skipRoleGuides[r];
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      onToggleSkipRoleGuide(r);
                    }}
                    className={`min-h-[36px] px-3 text-xs font-sans font-bold cursor-pointer ${
                      enabled
                        ? 'bg-emerald-500/20 border-2 border-emerald-400 text-emerald-200'
                        : 'bg-[#10121A] border-2 border-[#3A415C] text-slate-400'
                    }`}
                  >
                    {r}: {enabled ? 'SHOW' : 'HIDDEN'}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Create Team Bar */}
          <div className="pixel-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs sm:text-sm text-[#E2E8F0]">
              {MODE_DESCRIPTIONS[room.teamSizeMode]}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTeamName.trim()) return;
                soundFX.tap();
                onCreateTeam(newTeamName.trim());
                setNewTeamName('');
              }}
              className="flex items-center gap-2 w-full sm:w-auto shrink-0"
            >
              <input
                type="text"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                placeholder="New team name..."
                maxLength={24}
                className="min-h-[40px] sm:min-h-[44px] min-w-0 flex-1 sm:w-44 px-3 pixel-input text-sm text-white placeholder:text-slate-400"
              />
              <button
                type="submit"
                className="min-h-[40px] sm:min-h-[44px] px-2.5 sm:px-4 bg-[#262B3D] hover:bg-[#323850] text-amber-300 text-xs sm:text-sm font-sans font-bold pixel-btn flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <PixelUiIcon name="plus" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>Create Team</span>
              </button>
            </form>
          </div>

          {/* Teams Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {room.teams.map((t) => {
              const isMyTeam = t.id === myTeam?.id;
              return (
                <div
                  key={t.id}
                  className={`p-4 flex flex-col justify-between gap-4 ${
                    isMyTeam ? 'pixel-panel-gold' : 'pixel-panel'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-[#2A3045]">
                      <div className="flex items-center gap-2">
                        <PixelUiIcon name="shield" className="w-4 h-4 text-amber-400" />
                        <h3 className="font-pixel text-sm text-white">{t.name}</h3>
                      </div>
                      <span className="font-sans text-xs text-[#CBD5E1] tabular-nums">
                        <span className="font-pixel">{t.players.length}</span> Player{t.players.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    <div className="mt-3 space-y-2">
                      {t.players.map((pl, idx) => (
                        <div
                          key={pl.id}
                          className="flex items-center justify-between bg-[#10121A] border border-[#2E354D] px-3 py-2"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="animate-pixel-idle" style={{ animationDelay: `${idx * 0.2}s` }}>
                              <PixelSprite
                                slot={
                                  pl.role === 'MINER'
                                    ? 'miner'
                                    : pl.role === 'ENGINEER'
                                      ? 'engineer'
                                      : 'knight'
                                }
                                skinId={pl.skins?.[pl.role]}
                                customSprites={customSprites}
                                pixelScale={4}
                              />
                            </div>
                            <div>
                              <div className="text-sm font-medium text-white">
                                {pl.name}
                                {pl.id === playerId && (
                                  <span className="ml-2 text-xs font-mono text-amber-400">(You)</span>
                                )}
                              </div>
                              <div className="text-xs font-sans text-[#CBD5E1]">
                                {idx === 3 ? '4th Slot · Knight' : `Slot ${idx + 1}`}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`text-xs font-sans font-bold ${
                              pl.role === 'MINER'
                                ? 'text-amber-300'
                                : pl.role === 'ENGINEER'
                                  ? 'text-emerald-300'
                                  : 'text-rose-300'
                            }`}
                          >
                            {pl.role}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {isMyTeam && myPlayer ? (
                    <div className="pt-2.5 border-t-2 border-[#2A3045] flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs sm:text-sm font-sans text-[#CBD5E1]">Starting role:</span>
                      <div className="flex items-center gap-1.5">
                        {(['MINER', 'ENGINEER', 'KNIGHT'] as Role[]).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => {
                              soundFX.tap();
                              onPickRole(r);
                            }}
                            className={`min-h-[40px] px-2.5 text-xs font-sans font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                              myPlayer.role === r
                                ? 'bg-amber-500 text-[#14161F] font-bold pixel-btn-gold'
                                : 'bg-[#262B3D] text-[#E2E8F0] hover:bg-[#323850] pixel-btn'
                            }`}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        onJoinTeam(t.id);
                      }}
                      className="min-h-[44px] w-full bg-[#262B3D] hover:bg-[#323850] text-sm font-sans font-semibold pixel-btn cursor-pointer"
                    >
                      Join Team
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // ROOM DIRECTORY: CREATE OR JOIN A LOBBY (PIXEL GUILD HALL)
  // ============================================================================
  return (
    <div className="relative min-h-screen pixel-brick-bg text-[#F3EAD8] p-4 sm:p-6 overflow-x-hidden">
      <DungeonBackdrop />

      <div className="relative z-10 max-w-5xl mx-auto space-y-5">
        {/* Top Navigation Row */}
        <header className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onBackToTitle();
            }}
            className="min-h-[44px] px-4 bg-[#1C202E] hover:bg-[#262B3D] text-sm font-sans font-semibold pixel-btn flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <PixelUiIcon name="arrow-left" className="w-4 h-4 text-amber-400" />
            <span>Title</span>
          </button>

          <div className="hidden sm:flex items-center gap-2.5">
            <PixelSprite slot="miner" customSprites={customSprites} pixelScale={3} />
            <span className="font-pixel text-sm tracking-wide text-amber-400">
              Dungeon Lobby Hall
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenMusicSettings}
              className="min-h-[40px] px-3 bg-[#1C202E] hover:bg-[#262B3D] text-emerald-300 text-xs sm:text-sm font-sans font-semibold pixel-btn flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <PixelUiIcon name="music" className="w-4 h-4" />
              <span>{musicMuted || muted ? 'Music OFF' : 'Music'}</span>
            </button>
            <div className="text-xs sm:text-sm font-sans text-[#CBD5E1] whitespace-nowrap shrink-0">
              {connected ? 'Server Ready' : 'Connecting...'}
            </div>
          </div>
        </header>

        {errorMessage && (
          <div className="bg-rose-950/90 pixel-border text-rose-200 px-4 py-3 text-sm flex items-center justify-between">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={onClearError}
              className="px-2.5 py-1 bg-[#14161F] text-rose-200 pixel-btn text-xs ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Raider Identity Plaque */}
        <section className="pixel-panel p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 bg-[#10121A] pixel-border flex items-center justify-center shrink-0">
              {joinAsMainScreen ? (
                <PixelSprite slot="treasure" customSprites={customSprites} pixelScale={3} />
              ) : (
                <div className="animate-pixel-idle">
                  <PixelSprite slot="knight" customSprites={customSprites} pixelScale={3} />
                </div>
              )}
            </div>
            <div>
              <label
                htmlFor="player-name"
                className="block font-pixel text-sm sm:text-base text-amber-400"
              >
                Your Raider Name
              </label>
              <p className="text-xs sm:text-sm text-[#CBD5E1] mt-0.5">
                Choose Player Role for combat, or Main Screen Role for a shared room display.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              id="player-name"
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              maxLength={20}
              placeholder="Raider name"
              className="min-h-[44px] w-40 sm:w-44 px-3 pixel-input text-sm font-medium text-white placeholder:text-slate-400"
            />

            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                onOpenSkins();
              }}
              className="min-h-[44px] px-3 bg-[#10121A] hover:bg-[#262B3D] pixel-btn text-xs sm:text-sm font-sans font-semibold text-amber-300 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <div className="flex items-center gap-1">
                <PixelSprite slot="miner" skinId={roleSkins.MINER} customSprites={customSprites} pixelScale={2} />
                <PixelSprite slot="engineer" skinId={roleSkins.ENGINEER} customSprites={customSprites} pixelScale={2} />
                <PixelSprite slot="knight" skinId={roleSkins.KNIGHT} customSprites={customSprites} pixelScale={2} />
              </div>
              <span>Role Skins</span>
            </button>

            <div
              className="flex bg-[#10121A] p-1 pixel-border gap-1.5"
              role="group"
              aria-label="Join Role Mode"
            >
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  setJoinAsMainScreen(false);
                }}
                className={`min-h-[40px] px-3 text-xs sm:text-sm font-sans font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  !joinAsMainScreen
                    ? 'bg-amber-500 text-[#14161F] font-bold pixel-btn-gold'
                    : 'text-[#E2E8F0] hover:text-white pixel-btn bg-[#1C202E]'
                }`}
              >
                Player Role
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  setJoinAsMainScreen(true);
                }}
                className={`min-h-[40px] px-3 text-xs sm:text-sm font-sans font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  joinAsMainScreen
                    ? 'bg-sky-400 text-[#14161F] font-bold pixel-btn'
                    : 'text-[#E2E8F0] hover:text-white pixel-btn bg-[#1C202E]'
                }`}
              >
                <PixelUiIcon name="monitor" className="w-3.5 h-3.5" />
                <span>Main Screen</span>
              </button>
            </div>
          </div>
        </section>

        {/* ROLLOUT BUTTON CARDS: CREATE LOBBY & JOIN OR SEARCH */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* LEFT ROLLOUT: CREATE LOBBY */}
          <div className="pixel-panel-gold overflow-hidden">
            <button
              type="button"
              aria-expanded={openCreate}
              onClick={() => {
                soundFX.tap();
                setOpenCreate((prev) => !prev);
              }}
              className="w-full p-5 text-left flex items-center justify-between gap-3 hover:bg-[#23283B]/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="shrink-0 bg-[#10121A] pixel-border p-1.5">
                  <PixelSprite slot="treasure" customSprites={customSprites} pixelScale={3} />
                </div>
                <div className="min-w-0">
                  <h2 className="font-pixel text-base sm:text-lg text-amber-400">
                    Create Lobby
                  </h2>
                  <p className="text-xs sm:text-sm text-[#CBD5E1] mt-0.5">
                    Configure squad, starting HP, monsters, tactics &amp; cipher
                  </p>
                </div>
              </div>
              <div className="shrink-0 flex items-center gap-1.5 px-3 py-2 bg-amber-500 text-[#14161F] font-pixel text-xs pixel-btn-gold">
                <span>{openCreate ? 'Hide' : 'Open'}</span>
                <PixelUiIcon
                  name="chevron-right"
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    openCreate ? 'rotate-90' : ''
                  }`}
                />
              </div>
            </button>

            {openCreate && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  soundFX.minerLock();
                  onCreateRoom(
                    playerName,
                    roomName,
                    visibility,
                    cipherMode,
                    teamSizeMode,
                    botsEnabled,
                    relicsEnabled,
                    joinAsMainScreen,
                    monsterCount,
                    startingHp,
                    tacticsEnabled,
                    matrix2x2Limit,
                  );
                }}
                className="p-5 pt-4 border-t-2 border-[#2A3045] flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  {/* Room Name */}
                  <div>
                    <label
                      htmlFor="room-name"
                      className="block font-sans font-bold text-xs sm:text-sm text-[#E2E8F0] mb-1.5"
                    >
                      Room Name
                    </label>
                    <input
                      id="room-name"
                      type="text"
                      value={roomName}
                      onChange={(e) => setRoomName(e.target.value)}
                      maxLength={32}
                      required
                      className="w-full min-h-[44px] px-3 pixel-input text-sm text-white placeholder:text-slate-400"
                    />
                  </div>

                  {/* Team Size Mode */}
                  <div>
                    <span className="block font-sans font-bold text-xs sm:text-sm text-[#E2E8F0] mb-1.5">
                      Team Mode
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(['solo', 'duo', 'squad', 'mixed'] as TeamSizeMode[]).map((m) => {
                        const selected = teamSizeMode === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => {
                              soundFX.tap();
                              setTeamSizeMode(m);
                            }}
                            className={`min-h-[64px] px-2 py-2 flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                              selected
                                ? 'bg-amber-500 text-[#14161F] pixel-btn-gold font-bold'
                                : 'bg-[#14161F] text-[#E2E8F0] hover:bg-[#23283B] pixel-btn'
                            }`}
                          >
                            <div className="flex items-center justify-center gap-0.5 h-6">
                              {m === 'solo' && (
                                <PixelSprite slot="miner" skinId={roleSkins.MINER} customSprites={customSprites} pixelScale={3} />
                              )}
                              {m === 'duo' && (
                                <>
                                  <PixelSprite slot="miner" skinId={roleSkins.MINER} customSprites={customSprites} pixelScale={3} />
                                  <PixelSprite slot="knight" skinId={roleSkins.KNIGHT} customSprites={customSprites} pixelScale={3} />
                                </>
                              )}
                              {m === 'squad' && (
                                <>
                                  <PixelSprite slot="miner" skinId={roleSkins.MINER} customSprites={customSprites} pixelScale={3} />
                                  <PixelSprite slot="engineer" skinId={roleSkins.ENGINEER} customSprites={customSprites} pixelScale={3} />
                                  <PixelSprite slot="knight" skinId={roleSkins.KNIGHT} customSprites={customSprites} pixelScale={3} />
                                </>
                              )}
                              {m === 'mixed' && (
                                <>
                                  <PixelSprite slot="engineer" skinId={roleSkins.ENGINEER} customSprites={customSprites} pixelScale={3} />
                                  <PixelSprite slot="knight" skinId={roleSkins.KNIGHT} customSprites={customSprites} pixelScale={3} />
                                </>
                              )}
                            </div>
                            <span className="text-xs font-sans font-semibold leading-none whitespace-nowrap">
                              {MODE_LABELS[m]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-2 text-xs sm:text-sm text-[#CBD5E1] leading-snug">
                      {MODE_DESCRIPTIONS[teamSizeMode]}
                    </p>
                  </div>

                  {/* Bots, Relics, Tactics & Visibility */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        setBotsEnabled((b) => !b);
                      }}
                      className={`min-h-[46px] px-3 text-xs sm:text-sm font-sans font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                        botsEnabled
                          ? 'bg-emerald-500 text-[#14161F] font-bold pixel-btn-emerald'
                          : 'bg-[#14161F] text-[#E2E8F0] hover:bg-[#23283B] pixel-btn'
                      }`}
                    >
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        <PixelUiIcon name="bot" className="w-4 h-4 shrink-0" />
                        <span>Bots</span>
                      </span>
                      <span
                        className={`px-2 py-0.5 text-xs font-sans font-bold ${
                          botsEnabled
                            ? 'bg-[#14161F] text-emerald-300'
                            : 'bg-[#262B3D] text-slate-300'
                        }`}
                      >
                        {botsEnabled ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        setRelicsEnabled((r) => !r);
                      }}
                      className={`min-h-[46px] px-3 text-xs sm:text-sm font-sans font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                        relicsEnabled
                          ? 'bg-amber-500 text-[#14161F] font-bold pixel-btn-gold'
                          : 'bg-[#14161F] text-[#E2E8F0] hover:bg-[#23283B] pixel-btn'
                      }`}
                    >
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        <PixelUiIcon name="sparkles" className="w-4 h-4 shrink-0" />
                        <span>Relics</span>
                      </span>
                      <span
                        className={`px-2 py-0.5 text-xs font-sans font-bold ${
                          relicsEnabled
                            ? 'bg-[#14161F] text-amber-300'
                            : 'bg-[#262B3D] text-slate-300'
                        }`}
                      >
                        {relicsEnabled ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        setTacticsEnabled((t) => !t);
                      }}
                      className={`min-h-[46px] px-3 text-xs sm:text-sm font-sans font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                        tacticsEnabled
                          ? 'bg-sky-400 text-[#14161F] font-bold pixel-btn'
                          : 'bg-[#14161F] text-[#E2E8F0] hover:bg-[#23283B] pixel-btn'
                      }`}
                    >
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        <PixelUiIcon name="shield" className="w-4 h-4 shrink-0" />
                        <span>Tactics</span>
                      </span>
                      <span
                        className={`px-2 py-0.5 text-xs font-sans font-bold ${
                          tacticsEnabled
                            ? 'bg-[#14161F] text-sky-300'
                            : 'bg-[#262B3D] text-slate-300'
                        }`}
                      >
                        {tacticsEnabled ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        setVisibility((v) => (v === 'private' ? 'searchable' : 'private'));
                      }}
                      className={`min-h-[46px] px-3 text-xs sm:text-sm font-sans font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                        visibility === 'searchable'
                          ? 'bg-[#262B3D] text-emerald-300 pixel-btn'
                          : 'bg-[#14161F] text-[#E2E8F0] hover:bg-[#23283B] pixel-btn'
                      }`}
                    >
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        {visibility === 'private' ? (
                          <PixelUiIcon name="lock" className="w-4 h-4 text-amber-400 shrink-0" />
                        ) : (
                          <PixelUiIcon name="globe" className="w-4 h-4 text-emerald-400 shrink-0" />
                        )}
                        <span>{visibility === 'private' ? 'Private' : 'Public'}</span>
                      </span>
                      <span className="text-xs font-sans text-[#CBD5E1]">
                        {visibility === 'private' ? 'Code' : 'Open'}
                      </span>
                    </button>
                  </div>

                  {/* Cipher Dictionary Selector + Live Sample Strip */}
                  <div>
                    <span className="block font-sans font-bold text-xs sm:text-sm text-[#E2E8F0] mb-1.5">
                      Cipher Dictionary
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {CIPHER_OPTIONS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setCipherMode(m.id);
                          }}
                          className={`min-h-[44px] px-2 text-xs sm:text-sm font-sans font-semibold cursor-pointer whitespace-nowrap ${
                            cipherMode === m.id
                              ? 'bg-emerald-500 text-[#14161F] font-bold pixel-btn-emerald'
                              : 'bg-[#14161F] text-[#E2E8F0] hover:bg-[#23283B] pixel-btn'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 bg-[#10121A] border border-[#2E354D] px-3 py-2 text-xs sm:text-sm font-sans text-emerald-300 tabular-nums">
                      {activeCipherInfo.preview}
                    </div>
                  </div>

                  {/* Dungeon Monsters Count, Starting HP & 2x2 Matrix Limit */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div>
                      <label
                        htmlFor="dungeon-monsters-input"
                        className="block font-sans font-bold text-xs sm:text-sm text-[#E2E8F0] mb-1.5"
                      >
                        Monsters (1–12)
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setMonsterCount((c) => Math.max(1, c - 1));
                          }}
                          className="min-h-[44px] w-10 bg-[#14161F] hover:bg-[#23283B] pixel-btn font-pixel text-sm cursor-pointer"
                        >
                          -
                        </button>
                        <input
                          id="dungeon-monsters-input"
                          type="number"
                          min={1}
                          max={12}
                          value={monsterCount}
                          onChange={(e) => {
                            const val = Math.trunc(Number(e.target.value));
                            if (!Number.isFinite(val)) return;
                            setMonsterCount(Math.max(1, Math.min(12, val)));
                          }}
                          className="flex-1 min-w-0 min-h-[44px] px-2 text-center pixel-num-input text-base font-bold tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setMonsterCount((c) => Math.min(12, c + 1));
                          }}
                          className="min-h-[44px] w-10 bg-[#14161F] hover:bg-[#23283B] pixel-btn font-pixel text-sm cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs text-[#CBD5E1]">
                        {monsterCount === 1
                          ? '1 solo Boss.'
                          : 'Waves of 2–3 foes.'}
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="starting-hp-input"
                        className="block font-sans font-bold text-xs sm:text-sm text-[#E2E8F0] mb-1.5"
                      >
                        Party HP (5–30)
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setStartingHp((h) => Math.max(5, h - 1));
                          }}
                          className="min-h-[44px] w-10 bg-[#14161F] hover:bg-[#23283B] pixel-btn font-pixel text-sm cursor-pointer"
                        >
                          -
                        </button>
                        <input
                          id="starting-hp-input"
                          type="number"
                          min={5}
                          max={30}
                          value={startingHp}
                          onChange={(e) => {
                            const val = Math.trunc(Number(e.target.value));
                            if (!Number.isFinite(val)) return;
                            setStartingHp(Math.max(5, Math.min(30, val)));
                          }}
                          className="flex-1 min-w-0 min-h-[44px] px-2 text-center pixel-num-input text-base font-bold tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setStartingHp((h) => Math.min(30, h + 1));
                          }}
                          className="min-h-[44px] w-10 bg-[#14161F] hover:bg-[#23283B] pixel-btn font-pixel text-sm cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs text-[#CBD5E1]">
                        Max HP <span className="font-pixel text-rose-300 tabular-nums">{startingHp + 3}</span>.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="matrix-2x2-limit-input"
                        className="block font-sans font-bold text-xs sm:text-sm text-[#E2E8F0] mb-1.5"
                      >
                        2x2 Keys (0–20)
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setMatrix2x2Limit((n) => Math.max(0, n - 1));
                          }}
                          className="min-h-[44px] w-10 bg-[#14161F] hover:bg-[#23283B] pixel-btn font-pixel text-sm cursor-pointer"
                        >
                          -
                        </button>
                        <input
                          id="matrix-2x2-limit-input"
                          type="number"
                          min={0}
                          max={20}
                          value={matrix2x2Limit}
                          onChange={(e) => {
                            const val = Math.trunc(Number(e.target.value));
                            if (!Number.isFinite(val)) return;
                            setMatrix2x2Limit(Math.max(0, Math.min(20, val)));
                          }}
                          className="flex-1 min-w-0 min-h-[44px] px-2 text-center pixel-num-input text-base font-bold tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setMatrix2x2Limit((n) => Math.min(20, n + 1));
                          }}
                          className="min-h-[44px] w-10 bg-[#14161F] hover:bg-[#23283B] pixel-btn font-pixel text-sm cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs text-[#CBD5E1]">
                        {matrix2x2Limit === 0 ? '3x3 keys only.' : `${matrix2x2Limit} per team.`}
                      </p>
                    </div>
                  </div>

                  {/* Role Guide Popups */}
                  <div>
                    <span className="block font-sans font-bold text-xs sm:text-sm text-[#E2E8F0] mb-1.5">
                      Role Guide Popups
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['MINER', 'ENGINEER', 'KNIGHT'] as Role[]).map((r) => {
                        const enabled = !skipRoleGuides[r];
                        return (
                          <button
                            key={r}
                            type="button"
                            onClick={() => {
                              soundFX.tap();
                              onToggleSkipRoleGuide(r);
                            }}
                            className={`min-h-[42px] px-2 text-xs font-sans font-bold cursor-pointer flex items-center justify-center gap-1.5 ${
                              enabled
                                ? 'bg-emerald-500/20 border-2 border-emerald-400 text-emerald-200'
                                : 'bg-[#14161F] border-2 border-[#3A415C] text-slate-400'
                            }`}
                          >
                            <span>{r}</span>
                            <span>{enabled ? 'ON' : 'OFF'}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="min-h-[52px] w-full bg-amber-500 hover:bg-amber-400 text-[#14161F] font-pixel text-sm pixel-btn-gold flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
                >
                  <PixelUiIcon name="play" className="w-4 h-4" />
                  <span>Create &amp; Enter Room</span>
                </button>
              </form>
            )}
          </div>

          {/* RIGHT ROLLOUT: JOIN BY CODE OR SEARCH OPEN LOBBIES */}
          <div className="pixel-panel-emerald overflow-hidden">
            <button
              type="button"
              aria-expanded={openJoin}
              onClick={() => {
                soundFX.tap();
                setOpenJoin((prev) => !prev);
              }}
              className="w-full p-5 text-left flex items-center justify-between gap-3 hover:bg-[#23283B]/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="shrink-0 bg-[#10121A] pixel-border p-1.5">
                  <PixelSprite slot="kobold" customSprites={customSprites} pixelScale={3} />
                </div>
                <div className="min-w-0">
                  <h2 className="font-pixel text-base sm:text-lg text-emerald-400">
                    Join or Search
                  </h2>
                  <p className="text-xs sm:text-sm text-[#CBD5E1] mt-0.5">
                    Enter an invite code or browse open dungeon raids
                  </p>
                </div>
              </div>
              <div className="shrink-0 flex items-center gap-1.5 px-3 py-2 bg-emerald-500 text-[#14161F] font-pixel text-xs pixel-btn-emerald">
                <span>{openJoin ? 'Hide' : 'Open'}</span>
                <PixelUiIcon
                  name="chevron-right"
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    openJoin ? 'rotate-90' : ''
                  }`}
                />
              </div>
            </button>

            {openJoin && (
              <div className="p-5 pt-4 border-t-2 border-[#2A3045] flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  {/* Room Code Entry */}
                  <div>
                    <label
                      htmlFor="join-code-input"
                      className="block font-sans font-bold text-xs sm:text-sm text-[#E2E8F0] mb-1.5"
                    >
                      Enter Room Code
                    </label>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!joinCode.trim()) return;
                        soundFX.tap();
                        onJoinRoom(joinCode, playerName, joinAsMainScreen);
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        id="join-code-input"
                        type="text"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        placeholder="E.G. RAID42"
                        maxLength={8}
                        className="min-w-0 flex-1 min-h-[44px] px-3 pixel-input font-pixel uppercase tracking-[0.2em] text-sm text-amber-300 placeholder:font-sans placeholder:text-slate-400 placeholder:normal-case placeholder:tracking-normal"
                      />
                      <button
                        type="submit"
                        className="min-h-[44px] px-5 bg-emerald-500 hover:bg-emerald-400 text-[#14161F] font-pixel text-xs pixel-btn-emerald cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Join
                      </button>
                    </form>
                  </div>

                  {/* Searchable Rooms Directory */}
                  <div className="pt-3 border-t-2 border-[#2A3045] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-sans font-bold text-xs sm:text-sm text-[#E2E8F0]">
                        Open Raids
                      </span>
                      <span className="text-xs font-sans text-[#CBD5E1] tabular-nums">
                        <span className="font-pixel">{searchResults.length}</span> active
                      </span>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        soundFX.tap();
                        void fetchRooms(searchQuery);
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Filter by room name or code..."
                        className="min-w-0 flex-1 min-h-[44px] px-3 pixel-input text-sm text-white placeholder:text-slate-400"
                      />
                      <button
                        type="submit"
                        aria-label="Search open rooms"
                        className="min-h-[44px] px-3.5 bg-[#262B3D] hover:bg-[#323850] text-xs sm:text-sm font-sans font-semibold pixel-btn flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {searching ? (
                          <PixelUiIcon name="refresh" className="w-4 h-4 text-amber-400 animate-pulse" />
                        ) : (
                          <PixelUiIcon name="search" className="w-4 h-4 text-amber-400" />
                        )}
                        <span>Search</span>
                      </button>
                    </form>

                    <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                      {searching ? (
                        <div className="text-xs sm:text-sm font-sans text-[#CBD5E1] py-8 text-center bg-[#10121A] border border-[#2E354D]">
                          Scanning dungeon rooms...
                        </div>
                      ) : searchResults.length === 0 ? (
                        <div className="py-7 px-4 text-center bg-[#10121A] border border-[#2E354D] flex flex-col items-center gap-2.5">
                          <PixelSprite
                            slot="ghost"
                            customSprites={customSprites}
                            pixelScale={3}
                            ghostMode
                          />
                          <p className="text-xs sm:text-sm text-[#CBD5E1] max-w-xs leading-relaxed">
                            No public raids open right now. Create a lobby or enter a private room code above.
                          </p>
                        </div>
                      ) : (
                        searchResults.map((r) => (
                          <div
                            key={r.code}
                            className="bg-[#10121A] border-2 border-[#2E354D] hover:border-emerald-500/70 px-3 py-2.5 flex items-center justify-between gap-3 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="font-pixel text-xs sm:text-sm text-white truncate">
                                {r.name}
                              </div>
                              <div className="text-xs font-sans text-[#CBD5E1] mt-0.5 tabular-nums">
                                <span className="font-pixel">{r.code}</span> · {MODE_LABELS[r.teamSizeMode]} ·{' '}
                                <span className="inline-flex items-center gap-1">
                                  <PixelUiIcon name="users" className="w-3.5 h-3.5" />
                                  <span className="font-pixel">{r.playerCount}</span>
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                soundFX.tap();
                                onJoinRoom(r.code, playerName, joinAsMainScreen);
                              }}
                              className="min-h-[40px] px-3.5 bg-[#262B3D] hover:bg-emerald-500 hover:text-[#14161F] text-xs sm:text-sm font-sans font-bold pixel-btn cursor-pointer whitespace-nowrap shrink-0"
                            >
                              Join
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <div className="bg-[#10121A] border border-[#2E354D] px-3 py-2.5 text-xs sm:text-sm text-[#CBD5E1] flex items-center gap-2.5">
                  <PixelSprite slot="engineer" skinId={roleSkins.ENGINEER} customSprites={customSprites} pixelScale={3} />
                  <span>
                    Tip: Switch <strong className="text-sky-300">Main Screen</strong> ON if this device is a shared TV or projector display.
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
