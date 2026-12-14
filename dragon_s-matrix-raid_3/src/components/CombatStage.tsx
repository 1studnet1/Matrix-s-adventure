import React, { useEffect, useRef, useState } from 'react';
import {
  ITEMS_CATALOG,
  ItemId,
  MONSTERS,
  MatrixSize,
  PublicPlayer,
  PublicRoomState,
  PublicTeamState,
  ROLE_GUIDES,
  Role,
} from '../shared/types';
import { soundFX } from '../utils/sound';
import { CustomSpritesMap } from '../utils/spriteStore';
import { DungeonLighting } from './DungeonLighting';
import { PixelSprite } from './PixelSprite';
import { PixelTorch } from './PixelTorch';
import { PixelUiIcon } from './PixelUiIcon';

interface CombatStageProps {
  room: PublicRoomState;
  team: PublicTeamState;
  me: PublicPlayer;
  isHost: boolean;
  isPortrait: boolean;
  customSprites: CustomSpritesMap;
  onChooseMatrix: (size: MatrixSize) => void;
  onChooseGuide: (useGuide: boolean) => void;
  onSubmitMiner: (matrix: number[][], determinant: number) => void;
  onSubmitEngineer: (inverseMatrix: number[][]) => void;
  onSubmitKnight: (letters: string) => void;
  onVoteItem: (itemId: ItemId) => void;
  onFinalizeVote: () => void;
  onAdvanceStage: () => void;
  onRally: () => void;
  onBrace: () => void;
  onScout: () => void;
  onReturnLobby: () => void;
}

function emptyGrid(size: MatrixSize): string[][] {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => ''));
}

export const CombatStage: React.FC<CombatStageProps> = ({
  room,
  team,
  me,
  isHost,
  isPortrait,
  customSprites,
  onChooseMatrix,
  onChooseGuide,
  onSubmitMiner,
  onSubmitEngineer,
  onSubmitKnight,
  onVoteItem,
  onFinalizeVote,
  onAdvanceStage,
  onRally,
  onBrace,
  onScout,
  onReturnLobby,
}) => {
  const monster = MONSTERS[team.monsterIndex] ?? MONSTERS[MONSTERS.length - 1];
  const puzzle = team.activePuzzle;
  const pixelScale = isPortrait ? 3 : 6; // 8x8 -> 24/48px, 16x16 -> 48/96px (ZERO mixels)

  const [minerGrid, setMinerGrid] = useState<string[][]>(emptyGrid(2));
  const [detInput, setDetInput] = useState('');
  const [engGrid, setEngGrid] = useState<string[][]>(emptyGrid(2));
  const [letterBuffer, setLetterBuffer] = useState('');
  const [showQuickDict, setShowQuickDict] = useState(false);

  // Synchronized VFX states
  const [hitFlash, setHitFlash] = useState(false);
  const [shakeScreen, setShakeScreen] = useState(false);
  const [projectileText, setProjectileText] = useState<string | null>(null);
  const [floatingDmg, setFloatingDmg] = useState<{ text: string; tone: 'dmg' | 'heal' | 'hp' } | null>(null);
  const [sparkBurst, setSparkBurst] = useState<'gold' | 'emerald' | 'crimson' | null>(null);
  const [marching, setMarching] = useState(false);
  const [dissolving, setDissolving] = useState(false);

  // Turn Pop-out Role Guide state
  const [guideRoleModal, setGuideRoleModal] = useState<Role | null>(null);
  const lastShownStageKey = useRef<string>('');
  const lastFxNonce = useRef<number>(0);

  const puzzleBagKey = puzzle?.numberBag?.join(',') ?? '';

  // Sync matrix inputs when a new puzzle or turn begins
  useEffect(() => {
    if (!puzzle) return;
    const grid = emptyGrid(puzzle.size);
    for (const anchor of puzzle.clues.anchors) {
      grid[anchor.row][anchor.col] = String(anchor.value);
    }
    setMinerGrid(grid);
    setDetInput('');
    setEngGrid(emptyGrid(puzzle.size));
    setLetterBuffer('');
  }, [puzzle?.size, puzzleBagKey, team.turnNumber]);

  // Clear Knight letter buffer if ciphertext changes (e.g. after Miner encrypts)
  useEffect(() => {
    setLetterBuffer('');
  }, [puzzle?.ciphertext]);

  // Trigger Turn-Based Pop-Out Role Guide when entering a turn stage
  const hasMiner = team.players.some((p) => p.role === 'MINER');
  const hasEng = team.players.some((p) => p.role === 'ENGINEER');
  const hasKnight = team.players.some((p) => p.role === 'KNIGHT');

  const canActMiner = me.role === 'MINER' || !hasMiner;
  const canActEng = me.role === 'ENGINEER' || !hasEng;
  const canActKnight = me.role === 'KNIGHT' || !hasKnight;

  useEffect(() => {
    const stageKey = `${team.monsterIndex}-${team.turnNumber}-${team.stage}`;
    if (stageKey === lastShownStageKey.current) return;
    lastShownStageKey.current = stageKey;

    if (team.stage === 'MINER_MATRIX' && canActMiner) {
      setGuideRoleModal('MINER');
      soundFX.roleGuide();
    } else if (team.stage === 'ENGINEER_INVERSE' && canActEng) {
      setGuideRoleModal('ENGINEER');
      soundFX.roleGuide();
    } else if (team.stage === 'KNIGHT_DECODE' && canActKnight) {
      setGuideRoleModal('KNIGHT');
      soundFX.roleGuide();
    } else {
      setGuideRoleModal(null);
    }
  }, [team.monsterIndex, team.turnNumber, team.stage, canActMiner, canActEng, canActKnight]);

  // Synchronized VFX + SFX Cue Dispatcher
  useEffect(() => {
    const fx = team.lastCombatFx;
    if (!fx || fx.nonce === lastFxNonce.current || fx.cue === 'none') return;
    lastFxNonce.current = fx.nonce;

    const timers: Array<ReturnType<typeof setTimeout>> = [];

    if (fx.cue === 'miner_lock') {
      soundFX.minerLock();
      setSparkBurst('gold');
      timers.push(setTimeout(() => setSparkBurst(null), 480));
    } else if (fx.cue === 'engineer_forge') {
      soundFX.engineerForge();
      setSparkBurst('emerald');
      timers.push(setTimeout(() => setSparkBurst(null), 480));
    } else if (fx.cue === 'knight_hit' || fx.cue === 'knight_crit') {
      const isCrit = fx.cue === 'knight_crit';
      soundFX.impact(isCrit);
      setProjectileText(fx.thrownText || '★');
      timers.push(
        setTimeout(() => {
          setProjectileText(null);
          setHitFlash(true);
          setSparkBurst('gold');
          setFloatingDmg({ text: `-${fx.damage ?? 2} DMG`, tone: 'dmg' });
        }, 220),
      );
      timers.push(setTimeout(() => setHitFlash(false), 540));
      timers.push(setTimeout(() => setSparkBurst(null), 650));
      timers.push(setTimeout(() => setFloatingDmg(null), 950));
    } else if (fx.cue === 'defeat' || fx.cue === 'victory') {
      if (fx.cue === 'victory') soundFX.victory();
      else soundFX.monsterDissolve();
      setProjectileText(fx.thrownText || '★');
      timers.push(
        setTimeout(() => {
          setProjectileText(null);
          setDissolving(true);
          setSparkBurst('gold');
          if (fx.damage) setFloatingDmg({ text: `-${fx.damage} DMG`, tone: 'dmg' });
          setMarching(true);
        }, 200),
      );
      timers.push(setTimeout(() => setDissolving(false), 850));
      timers.push(setTimeout(() => setMarching(false), 1100));
      timers.push(setTimeout(() => setSparkBurst(null), 900));
      timers.push(setTimeout(() => setFloatingDmg(null), 1000));
    } else if (fx.cue === 'counter') {
      soundFX.counterattack();
      setShakeScreen(true);
      setSparkBurst('crimson');
      if (fx.hpDelta) setFloatingDmg({ text: `${fx.hpDelta} HP`, tone: 'hp' });
      timers.push(setTimeout(() => setShakeScreen(false), 340));
      timers.push(setTimeout(() => setSparkBurst(null), 480));
      timers.push(setTimeout(() => setFloatingDmg(null), 900));
    } else if (fx.cue === 'shield') {
      soundFX.shieldBlock();
      setSparkBurst('emerald');
      timers.push(setTimeout(() => setSparkBurst(null), 480));
    } else if (fx.cue === 'heal') {
      soundFX.healPulse();
      setSparkBurst('emerald');
      if (fx.hpDelta) setFloatingDmg({ text: `+${fx.hpDelta} HP`, tone: 'heal' });
      timers.push(setTimeout(() => setSparkBurst(null), 500));
      timers.push(setTimeout(() => setFloatingDmg(null), 900));
    } else if (fx.cue === 'rally') {
      soundFX.rallyCry();
      setSparkBurst('gold');
      if (fx.hpDelta) setFloatingDmg({ text: `+${fx.hpDelta} HP`, tone: 'heal' });
      timers.push(setTimeout(() => setSparkBurst(null), 520));
      timers.push(setTimeout(() => setFloatingDmg(null), 900));
    } else if (fx.cue === 'scout') {
      soundFX.scoutPulse();
      setSparkBurst('emerald');
      timers.push(setTimeout(() => setSparkBurst(null), 480));
    } else if (fx.cue === 'ghost') {
      soundFX.ghost();
      setShakeScreen(true);
      timers.push(setTimeout(() => setShakeScreen(false), 400));
    }

    return () => timers.forEach(clearTimeout);
  }, [team.lastCombatFx]);

  const monsterHpPct = Math.max(
    0,
    Math.min(100, (team.monsterHp / team.monsterMaxHp) * 100),
  );

  const remainingLetters = puzzle
    ? Math.max(1, puzzle.wordLength - puzzle.decodedCount)
    : 1;

  const handleKeyTap = (ch: string) => {
    soundFX.tap();
    setLetterBuffer((prev) => {
      if (prev.length >= remainingLetters) return prev;
      return prev + ch;
    });
  };

  useEffect(() => {
    if (team.stage !== 'KNIGHT_DECODE' || !canActKnight || guideRoleModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const upper = e.key.toUpperCase();
      if (/^[A-Z]$/.test(upper)) {
        e.preventDefault();
        soundFX.tap();
        setLetterBuffer((prev) => (prev.length >= remainingLetters ? prev : prev + upper));
      } else if ((e.key === '_' || e.key === ' ') && room.cipherMode === 'mod27') {
        e.preventDefault();
        soundFX.tap();
        setLetterBuffer((prev) => (prev.length >= remainingLetters ? prev : prev + '_'));
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        soundFX.tap();
        setLetterBuffer((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter' && letterBuffer.length === remainingLetters) {
        e.preventDefault();
        onSubmitKnight(letterBuffer);
        setLetterBuffer('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    team.stage,
    canActKnight,
    guideRoleModal,
    remainingLetters,
    room.cipherMode,
    letterBuffer,
    onSubmitKnight,
  ]);

  const projectedDmg = (() => {
    if (!puzzle) return 0;
    const k = remainingLetters;
    let dmg = k * (puzzle.size === 3 ? 3 : 2);
    if (k > 1) {
      dmg += k - 1;
      if (team.items.includes('burst_lens')) dmg += 1;
    }
    if (team.items.includes('streak_forge') && team.streak >= 3) dmg += 1;
    if (team.items.includes('dragon_bane') && monster.tier !== 'Base Monster') dmg += 2;
    if (team.usedGuide === false) dmg = Math.ceil(dmg * 1.15);
    return dmg;
  })();

  const alphabetKeys = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  if (room.cipherMode === 'mod27') alphabetKeys.push('_');

  const activeTurnRole: Role | null =
    team.stage === 'MINER_MATRIX'
      ? 'MINER'
      : team.stage === 'ENGINEER_INVERSE'
        ? 'ENGINEER'
        : team.stage === 'KNIGHT_DECODE'
          ? 'KNIGHT'
          : null;

  return (
    <div
      className={`grid grid-cols-1 ${
        isPortrait ? 'gap-2' : 'lg:grid-cols-12 gap-4'
      } items-start ${shakeScreen ? 'animate-shake' : ''}`}
    >
      {/* LEFT/CENTER: CINEMATIC DUNGEON BATTLE SCENE */}
      <div className={isPortrait ? '' : 'lg:col-span-6'}>
        <div
          className={`relative bg-[#10121A] pixel-panel overflow-hidden flex flex-col justify-between ${
            isPortrait ? 'min-h-[142px]' : 'min-h-[260px] sm:min-h-[410px]'
          }`}
        >
          {/* Pixelated Dungeon Cavern Background Layers */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, #23283D 0%, #14161F 68%, #0C0E14 100%)',
            }}
          />
          {/* Stone Wall Pillars & Floor Grid */}
          <div
            className={`absolute left-0 bg-[#161925]/70 border-r-2 border-[#2A3045]/60 pointer-events-none ${
              isPortrait ? 'top-8 bottom-12 w-6' : 'top-12 bottom-28 sm:bottom-32 w-7 sm:w-12'
            }`}
          />
          <div
            className={`absolute right-0 bg-[#161925]/70 border-l-2 border-[#2A3045]/60 pointer-events-none ${
              isPortrait ? 'top-8 bottom-12 w-6' : 'top-12 bottom-28 sm:bottom-32 w-7 sm:w-12'
            }`}
          />
          <div
            className={`absolute inset-x-0 bottom-0 bg-[#1B1F2E] border-t-4 border-[#2E354D] pointer-events-none ${
              isPortrait ? 'h-12' : 'h-24 sm:h-32'
            }`}
          />

          {/* Symmetrical Wall Torches mounted cleanly on mid-wall pillars */}
          <PixelTorch
            className={`absolute ${
              isPortrait
                ? 'left-0 top-[24%] scale-75 origin-left'
                : 'left-1 sm:left-3 top-[32%]'
            }`}
          />
          <PixelTorch
            mirror
            className={`absolute ${
              isPortrait
                ? 'right-0 top-[24%] scale-75 origin-right'
                : 'right-1 sm:right-3 top-[32%]'
            }`}
          />

          {/* Torch light pools, floor glow & vignette */}
          <DungeonLighting isPortrait={isPortrait} />

          {/* Ambient Rising Embers */}
          <div
            className="absolute left-1/4 bottom-16 sm:bottom-28 w-1.5 h-1.5 bg-amber-400/70 animate-ember pointer-events-none"
            style={{ animationDelay: '0.2s' }}
          />
          <div
            className="absolute right-1/4 bottom-14 sm:bottom-24 w-1.5 h-1.5 bg-orange-400/70 animate-ember pointer-events-none"
            style={{ animationDelay: '1.1s' }}
          />

          {/* Top Monster Bar + Depth Label */}
          <div
            className={`relative z-20 bg-[#10121A]/90 border-b-2 border-[#2A3045] flex items-center justify-between gap-2 ${
              isPortrait ? 'px-2.5 py-1.5' : 'px-3 sm:px-4 py-2.5'
            }`}
          >
            <div className="min-w-0 flex items-center gap-2 flex-wrap">
              <div className="font-pixel text-xs sm:text-sm text-amber-400 truncate">
                {team.stage === 'VICTORY' ? "Dragon's Treasure" : monster.name}
              </div>
              {team.stage !== 'VICTORY' && (
                <span
                  className={`px-1.5 py-0.5 text-xs font-pixel tabular-nums leading-none border ${
                    monster.tier === 'Final Boss'
                      ? 'text-rose-300 border-rose-500/70 bg-rose-950/50'
                      : monster.tier === 'Mini Boss'
                        ? 'text-purple-300 border-purple-500/70 bg-purple-950/50'
                        : 'text-sky-200 border-[#3A415C] bg-[#14161F]'
                  }`}
                  title={monster.tier}
                >
                  {team.encounterIndex + 1}/{room.encounters.length}
                </span>
              )}
              {!isPortrait && (
                <div className="text-xs sm:text-sm font-sans text-[#CBD5E1] truncate">
                  {monster.subtitle}
                </div>
              )}
              {team.shieldCharges > 0 && (
                <span className="text-xs text-purple-300 font-semibold inline-flex items-center gap-1">
                  <PixelUiIcon name="shield" className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Shield</span>
                  <span className="font-pixel tabular-nums">{team.shieldCharges}</span>
                </span>
              )}
            </div>

            {team.stage !== 'VICTORY' && (
              <div className={`${isPortrait ? 'w-28' : 'w-28 sm:w-44'} space-y-0.5 sm:space-y-1 shrink-0`}>
                <div className="flex justify-between text-xs items-center leading-none">
                  <span className="text-rose-300 font-sans font-semibold">HP</span>
                  <span className="text-white font-pixel tabular-nums">
                    {team.monsterHp}/{team.monsterMaxHp}
                  </span>
                </div>
                <div className={`${isPortrait ? 'h-2' : 'h-2.5'} bg-[#14161F] border border-[#3A415C]`}>
                  <div
                    className="h-full bg-rose-500 transition-all duration-200"
                    style={{ width: `${monsterHpPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* CENTER STAGE: 16x16 MONSTER / SMALL CHEST / VICTORY CHEST + VFX */}
          <div
            className={`relative z-10 flex-1 flex flex-col items-center justify-center ${
              isPortrait ? 'py-1 min-h-[54px]' : 'py-2 sm:py-4 min-h-[100px] sm:min-h-[155px]'
            }`}
          >
            <div className="relative flex flex-col items-center justify-center">
              {team.stage === 'VICTORY' ? (
                <div className="relative flex flex-col items-center justify-center">
                  {/* Victory Golden Glow Aura */}
                  <div
                    className={`absolute rounded-full pointer-events-none animate-victory-glow ${
                      isPortrait ? 'w-20 h-20' : 'w-32 h-32 sm:w-40 sm:h-40'
                    }`}
                    style={{
                      background:
                        'radial-gradient(circle, rgba(250,204,21,0.35) 0%, rgba(245,158,11,0) 70%)',
                    }}
                  />
                  {/* Pixel Confetti Sparkles */}
                  <div
                    className="absolute -top-3 -left-8 w-2 h-2 bg-amber-300 animate-victory-confetti pointer-events-none"
                    style={{ animationDelay: '0s' }}
                  />
                  <div
                    className="absolute -top-5 left-3 w-2 h-2 bg-emerald-400 animate-victory-confetti pointer-events-none"
                    style={{ animationDelay: '0.35s' }}
                  />
                  <div
                    className="absolute -top-2 -right-8 w-2 h-2 bg-sky-300 animate-victory-confetti pointer-events-none"
                    style={{ animationDelay: '0.7s' }}
                  />
                  <div
                    className="absolute -top-4 -left-2 w-2 h-2 bg-rose-400 animate-victory-confetti pointer-events-none"
                    style={{ animationDelay: '1.05s' }}
                  />
                  <div
                    className="absolute -top-3 right-2 w-2 h-2 bg-yellow-200 animate-victory-confetti pointer-events-none"
                    style={{ animationDelay: '0.5s' }}
                  />
                  <div className="relative z-10 animate-chest-drop">
                    <PixelSprite
                      slot="open_chest"
                      customSprites={customSprites}
                      pixelScale={pixelScale}
                      alt="Opened Dragon Treasure Chest"
                    />
                  </div>
                </div>
              ) : team.monsterHp <= 0 && !dissolving ? (
                <div className="relative flex flex-col items-center justify-center gap-1 animate-chest-drop">
                  <div
                    className={`absolute rounded-full pointer-events-none animate-victory-glow ${
                      isPortrait ? 'w-16 h-16' : 'w-24 h-24'
                    }`}
                    style={{
                      background:
                        'radial-gradient(circle, rgba(251,191,36,0.28) 0%, rgba(245,158,11,0) 70%)',
                    }}
                  />
                  <PixelSprite
                    slot="small_chest"
                    customSprites={customSprites}
                    pixelScale={pixelScale}
                    alt="Small Chest"
                  />
                  <span className="font-pixel text-xs text-amber-300 leading-none">
                    Small Chest!
                  </span>
                </div>
              ) : (
                <div
                  className={`${
                    dissolving
                      ? 'animate-dissolve'
                      : hitFlash
                        ? 'animate-hit-flash'
                        : 'animate-pixel-idle'
                  }`}
                >
                  {/* Torch rim-light on the monster + soft floor shadow */}
                  <div
                    className="relative"
                    style={{ filter: 'drop-shadow(0 0 10px rgba(251,146,60,0.28))' }}
                  >
                    <PixelSprite
                      slot={monster.id}
                      customSprites={customSprites}
                      pixelScale={pixelScale}
                      alt={monster.name}
                    />
                  </div>
                  <div
                    aria-hidden="true"
                    className={`mx-auto rounded-full bg-black/50 blur-[2px] ${
                      monster.id === 'bat'
                        ? 'w-1/3 h-1.5 sm:h-2 mt-1 opacity-60'
                        : 'w-2/3 h-1.5 sm:h-2.5 -mt-1'
                    }`}
                  />
                </div>
              )}

              {/* Thrown Number/Letter Projectile */}
              {projectileText && (
                <div className="absolute z-20 px-2 py-0.5 bg-amber-400 text-[#14161F] font-pixel text-xs sm:text-sm pixel-border-gold animate-projectile pointer-events-none">
                  {projectileText}
                </div>
              )}

              {/* Pixel Spark Burst VFX */}
              {sparkBurst && (
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div
                    className={`${
                      isPortrait ? 'w-14 h-14' : 'w-24 h-24'
                    } border-4 animate-ping opacity-75 ${
                      sparkBurst === 'gold'
                        ? 'border-amber-400'
                        : sparkBurst === 'emerald'
                          ? 'border-emerald-400'
                          : 'border-rose-500'
                    }`}
                  />
                </div>
              )}

              {/* Floating Damage / Heal Popup */}
              {floatingDmg && (
                <div
                  className={`absolute -top-5 z-30 font-pixel text-xs sm:text-base animate-float-dmg pointer-events-none ${
                    floatingDmg.tone === 'dmg'
                      ? 'text-amber-300'
                      : floatingDmg.tone === 'heal'
                        ? 'text-emerald-300'
                        : 'text-rose-400'
                  }`}
                >
                  {floatingDmg.text}
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM: 8x8 PARTY CHARACTERS + BOTTOM-CENTER CIRCLE HUD */}
          <div
            className={`relative z-10 flex flex-col items-center ${
              isPortrait ? 'px-2.5 pb-1.5 pt-0.5 gap-1' : 'px-3 sm:px-4 pb-3 pt-1 gap-2 sm:gap-2.5'
            }`}
          >
            {/* Party 8x8 Characters Standing on the Dungeon Floor */}
            <div
              className={`flex items-end justify-center ${
                isPortrait ? 'gap-3' : 'gap-3 sm:gap-6'
              } ${marching ? 'animate-march' : ''}`}
            >
              {team.players.map((pl, idx) => {
                const isActiveTurn = activeTurnRole === pl.role;
                const cheerDelay = `${(idx * 0.14).toFixed(2)}s`;
                return (
                  <div
                    key={pl.id}
                    className={`flex flex-col items-center ${
                      isPortrait ? 'gap-0.5' : 'gap-1'
                    } transition-transform duration-200 ${
                      team.stage === 'VICTORY'
                        ? 'animate-victory-cheer'
                        : isActiveTurn
                          ? isPortrait
                            ? '-translate-y-1 scale-105'
                            : '-translate-y-2 scale-110'
                          : ''
                    }`}
                    style={team.stage === 'VICTORY' ? { animationDelay: cheerDelay } : undefined}
                  >
                    <PixelSprite
                      slot={
                        pl.role === 'MINER'
                          ? 'miner'
                          : pl.role === 'ENGINEER'
                            ? 'engineer'
                            : 'knight'
                      }
                      ghostMode={team.isGhost}
                      customSprites={customSprites}
                      pixelScale={pixelScale}
                    />
                    <span
                      className={`text-xs font-sans leading-none ${
                        isActiveTurn ? 'text-amber-300 font-bold' : 'text-[#E2E8F0]'
                      }`}
                    >
                      {pl.name.slice(0, 8)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* BOTTOM-CENTER CIRCLE HUD (Your Character + HP + Team Score) */}
            <div
              className={`flex items-center justify-center bg-[#14161F]/95 border-2 border-[#3A415C] rounded-full ${
                isPortrait ? 'gap-2.5 px-3 py-0.5' : 'gap-3 sm:gap-4 px-3.5 sm:px-4 py-1.5'
              }`}
            >
              <div
                className={`rounded-full flex items-center justify-center border-2 overflow-hidden shrink-0 ${
                  isPortrait ? 'w-8 h-8' : 'w-11 h-11 sm:w-12 sm:h-12'
                } ${
                  team.isGhost
                    ? 'bg-sky-950 border-sky-400'
                    : 'bg-[#1C202E] border-amber-400'
                }`}
              >
                <PixelSprite
                  slot={
                    me.role === 'MINER'
                      ? 'miner'
                      : me.role === 'ENGINEER'
                        ? 'engineer'
                        : 'knight'
                  }
                  ghostMode={team.isGhost}
                  customSprites={customSprites}
                  pixelScale={isPortrait ? 3 : 4}
                />
              </div>

              <div className={`flex items-center ${isPortrait ? 'gap-2.5' : 'gap-3 sm:gap-4'}`}>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-sans font-semibold text-[#CBD5E1] hidden sm:inline">
                    {team.isGhost ? 'GHOST' : 'TEAM HP'}
                  </span>
                  <div className="text-xs sm:text-sm font-pixel text-rose-300 inline-flex items-center gap-1 tabular-nums leading-none">
                    {team.isGhost ? (
                      <>
                        <PixelUiIcon name="ghost" className="w-3.5 h-3.5 text-sky-400" />
                        <span className="text-sky-300">0/{team.maxHp}</span>
                      </>
                    ) : (
                      <>
                        <PixelUiIcon name="heart" className="w-3.5 h-3.5 text-rose-400" />
                        <span>
                          {team.hp}/{team.maxHp}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className={`${isPortrait ? 'h-4' : 'h-7'} w-px bg-[#3A415C]`} />

                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-sans font-semibold text-[#CBD5E1]">
                    {isPortrait ? 'PTS' : 'SCORE'}
                  </span>
                  <div className="text-xs sm:text-sm text-amber-300 font-pixel tabular-nums leading-none">
                    {team.score.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT / LOWER: FOCUSED SINGLE-TURN ACTION PANEL */}
      <div
        className={`${isPortrait ? 'p-2.5 space-y-2' : 'lg:col-span-6 p-3 sm:p-4 space-y-2.5 sm:space-y-4'} pixel-panel`}
      >
        {/* Event Outcome Banner */}
        <div
          className={`px-2.5 py-1 sm:px-3 sm:py-2 text-xs sm:text-sm border-2 flex items-center justify-between gap-2 ${
            team.lastOutcomeType === 'success'
              ? 'bg-emerald-950/50 border-emerald-500/70 text-emerald-200'
              : team.lastOutcomeType === 'counter' || team.lastOutcomeType === 'error'
                ? 'bg-rose-950/60 border-rose-500/70 text-rose-200'
                : team.lastOutcomeType === 'ghost'
                  ? 'bg-sky-950/60 border-sky-400 text-sky-200'
                  : 'bg-[#10121A] border-[#2E354D] text-[#CBD5E1]'
          }`}
        >
          <span className={isPortrait ? 'line-clamp-1' : ''}>{team.lastEventMessage}</span>
          {activeTurnRole && (
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                setGuideRoleModal(activeTurnRole);
              }}
              aria-label="Show role instructions"
              className="min-h-[30px] min-w-[30px] sm:min-h-[36px] sm:min-w-[36px] bg-[#262B3D] hover:bg-[#323850] pixel-btn flex items-center justify-center shrink-0 cursor-pointer"
            >
              <PixelUiIcon name="help" className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />
            </button>
          )}
        </div>

        {/* Scout Clue Banner (when revealed) */}
        {team.scoutHintText && (
          <div className="bg-sky-950/50 border-2 border-sky-400/70 px-2.5 py-1 sm:px-3 sm:py-2 text-xs font-sans text-sky-200 flex items-center gap-2">
            <PixelUiIcon name="eye" className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-400 shrink-0" />
            <span className={isPortrait ? 'line-clamp-1' : ''}>{team.scoutHintText}</span>
          </div>
        )}

        {/* STAGE 1: MATRIX BAG */}
        {team.stage === 'CHOOSE_MATRIX' && (
          <div className={isPortrait ? 'space-y-2' : 'space-y-3 sm:space-y-4'}>
            <div className="flex items-center gap-2">
              <PixelUiIcon name="bag" className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
              <h3 className="font-pixel text-xs sm:text-sm text-amber-400">
                Draw Key From Matrix Bag
              </h3>
            </div>
            {!isPortrait && (
              <p className="text-sm text-[#CBD5E1]">
                Solve on paper IRL and submit only your answers!
              </p>
            )}
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  onChooseMatrix(2);
                }}
                className="min-h-[76px] sm:min-h-[88px] p-2.5 sm:p-4 bg-[#14161F] hover:bg-[#262B3D] pixel-btn text-left flex flex-col justify-between gap-1.5 sm:gap-2 cursor-pointer"
              >
                <div className="flex items-center justify-between w-full gap-1 flex-wrap">
                  <span className="font-pixel text-xs sm:text-sm text-emerald-400">2x2 Key</span>
                  <span className="font-sans text-xs font-semibold text-[#CBD5E1]">
                    <span className="font-pixel tabular-nums">2</span> DMG
                  </span>
                </div>
                <span className="text-xs text-[#E2E8F0] leading-snug">
                  <span className="font-pixel tabular-nums">4</span>-letter word · Fast solve
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  onChooseMatrix(3);
                }}
                className="min-h-[76px] sm:min-h-[88px] p-2.5 sm:p-4 bg-[#14161F] hover:bg-[#262B3D] pixel-panel-gold text-left flex flex-col justify-between gap-1.5 sm:gap-2 cursor-pointer transition-transform active:translate-y-0.5"
              >
                <div className="flex items-center justify-between w-full gap-1 flex-wrap">
                  <span className="font-pixel text-xs sm:text-sm text-amber-400">3x3 Key</span>
                  <span className="font-sans text-xs font-semibold text-amber-300">
                    <span className="font-pixel tabular-nums">3</span> DMG
                  </span>
                </div>
                <span className="text-xs text-[#E2E8F0] leading-snug">
                  <span className="font-pixel tabular-nums">6</span>-letter word · Burst &amp; heal
                </span>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2: GUIDE CHOICE */}
        {team.stage === 'CHOOSE_GUIDE' && (
          <div className={isPortrait ? 'space-y-2' : 'space-y-3 sm:space-y-4'}>
            <div className="flex items-center gap-2">
              <PixelUiIcon name="compass" className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
              <h3 className="font-pixel text-xs sm:text-sm text-amber-400">
                Use Guide&apos;s Help?
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  onChooseGuide(true);
                }}
                className="min-h-[76px] sm:min-h-[88px] p-2.5 sm:p-4 bg-[#14161F] hover:bg-[#262B3D] pixel-btn text-left flex flex-col justify-between gap-1.5 sm:gap-2 cursor-pointer"
              >
                <div className="flex items-center justify-between w-full gap-1 flex-wrap">
                  <span className="font-pixel text-xs sm:text-sm text-emerald-400">Guide ON</span>
                  <span className="font-sans text-xs font-semibold text-[#CBD5E1]">
                    <span className="font-pixel tabular-nums">+0%</span>
                  </span>
                </div>
                <span className="text-xs text-[#E2E8F0] leading-snug">
                  Highlights mistakes safely.
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  onChooseGuide(false);
                }}
                className="min-h-[76px] sm:min-h-[88px] p-2.5 sm:p-4 bg-[#14161F] hover:bg-[#262B3D] pixel-panel-gold text-left flex flex-col justify-between gap-1.5 sm:gap-2 cursor-pointer transition-transform active:translate-y-0.5"
              >
                <div className="flex items-center justify-between w-full gap-1 flex-wrap">
                  <span className="font-pixel text-xs sm:text-sm text-amber-400">No Guide</span>
                  <span className="font-sans text-xs font-semibold text-amber-300">
                    <span className="font-pixel tabular-nums">+15%</span>
                  </span>
                </div>
                <span className="text-xs text-[#E2E8F0] leading-snug">
                  Mistakes deal <span className="font-pixel tabular-nums">-2</span> HP!
                </span>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 3: MINER TURN */}
        {team.stage === 'MINER_MATRIX' && puzzle && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSubmitMiner(
                minerGrid.map((r) => r.map((v) => Number(v))),
                Number(detInput),
              );
            }}
            className={isPortrait ? 'space-y-1.5' : 'space-y-3'}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-pixel text-xs sm:text-sm text-amber-300">
                Turn 1 · Miner
              </h3>
              {team.usedGuide === false && (
                <span className="font-sans text-xs font-semibold text-amber-400">
                  <span className="font-pixel tabular-nums">+15%</span> No-Guide
                </span>
              )}
            </div>

            <div
              className={`flex ${
                isPortrait
                  ? 'flex-row items-center justify-between gap-2'
                  : 'flex-col sm:flex-row items-start sm:items-center gap-4'
              }`}
            >
              <div className={isPortrait ? 'space-y-1' : 'space-y-2'}>
                <div className={`flex items-center ${isPortrait ? 'gap-1' : 'gap-2'}`}>
                  <div
                    className={`grid ${isPortrait ? 'gap-1' : 'gap-2'}`}
                    style={{
                      gridTemplateColumns: `repeat(${puzzle.size}, ${
                        isPortrait
                          ? puzzle.size === 3
                            ? 'minmax(30px, 34px)'
                            : 'minmax(36px, 42px)'
                          : 'minmax(44px, 52px)'
                      })`,
                    }}
                  >
                    {minerGrid.map((row, r) =>
                      row.map((val, c) => {
                        const isAnchor = puzzle.clues.anchors.some(
                          (a) => a.row === r && a.col === c,
                        );
                        const isWrong = team.wrongCells?.includes(`${r},${c}`);
                        return (
                          <input
                            key={`${r}-${c}`}
                            type="number"
                            step={1}
                            inputMode="numeric"
                            required
                            disabled={!canActMiner}
                            value={val}
                            onChange={(e) => {
                              const next = minerGrid.map((rr) => [...rr]);
                              next[r][c] = e.target.value;
                              setMinerGrid(next);
                            }}
                            className={`${
                              isPortrait
                                ? puzzle.size === 3
                                  ? 'h-7 text-xs'
                                  : 'h-8 text-sm'
                                : 'h-[42px] text-base'
                            } w-full text-center font-bold tabular-nums ${
                              isWrong
                                ? 'bg-rose-950 text-rose-200 pixel-border font-pixel'
                                : isAnchor
                                  ? 'pixel-num-tile bg-amber-100 text-[#14161F]'
                                  : 'pixel-num-input'
                            }`}
                          />
                        );
                      }),
                    )}
                  </div>

                  <div className={`flex flex-col ${isPortrait ? 'gap-1' : 'gap-2'}`}>
                    {puzzle.clues.rowSums.map((s, r) => (
                      <div
                        key={`r-${r}`}
                        className={`${
                          isPortrait
                            ? puzzle.size === 3
                              ? 'h-7 px-1'
                              : 'h-8 px-1.5'
                            : 'h-[42px] px-2'
                        } pixel-num-dark text-amber-300 flex items-center justify-center text-xs tabular-nums whitespace-nowrap`}
                      >
                        ={s}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className={`grid ${isPortrait ? 'gap-1' : 'gap-2'}`}
                  style={{
                    gridTemplateColumns: `repeat(${puzzle.size}, ${
                      isPortrait
                        ? puzzle.size === 3
                          ? 'minmax(30px, 34px)'
                          : 'minmax(36px, 42px)'
                        : 'minmax(44px, 52px)'
                    })`,
                  }}
                >
                  {puzzle.clues.colSums.map((s, c) => (
                    <div
                      key={`c-${c}`}
                      className={`${
                        isPortrait ? 'h-4' : 'h-6'
                      } pixel-num-dark flex items-center justify-center text-xs text-emerald-300 tabular-nums`}
                    >
                      Σ{s}
                    </div>
                  ))}
                </div>
              </div>

              <div className={`space-y-1 ${isPortrait ? 'w-24 shrink-0' : 'w-full sm:w-36 space-y-1.5'}`}>
                <label
                  htmlFor="det-input"
                  className="block text-xs sm:text-sm font-sans font-bold text-[#E2E8F0]"
                >
                  det(K)
                </label>
                <input
                  id="det-input"
                  type="number"
                  step={1}
                  inputMode="numeric"
                  required
                  disabled={!canActMiner}
                  value={detInput}
                  onChange={(e) => setDetInput(e.target.value)}
                  placeholder="1"
                  className={`w-full ${
                    isPortrait ? 'min-h-[34px] px-1.5 text-sm text-center' : 'min-h-[42px] px-3 text-base'
                  } font-bold tabular-nums ${
                    team.wrongCells?.includes('det')
                      ? 'bg-rose-950 text-rose-200 pixel-border font-pixel'
                      : 'pixel-num-input'
                  }`}
                />
              </div>
            </div>

            {canActMiner ? (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    const reset = emptyGrid(puzzle.size);
                    for (const anchor of puzzle.clues.anchors) {
                      reset[anchor.row][anchor.col] = String(anchor.value);
                    }
                    setMinerGrid(reset);
                    setDetInput('');
                  }}
                  className={`${
                    isPortrait ? 'min-h-[36px] px-2.5' : 'min-h-[44px] px-3.5'
                  } bg-[#262B3D] hover:bg-[#323850] text-xs sm:text-sm font-sans font-bold pixel-btn flex items-center gap-1.5 cursor-pointer shrink-0`}
                >
                  <PixelUiIcon name="reset" className="w-3.5 h-3.5 text-amber-400" />
                  <span>Reset</span>
                </button>
                <button
                  type="submit"
                  disabled={!detInput.trim()}
                  className={`${
                    isPortrait ? 'min-h-[36px] text-xs px-2' : 'min-h-[44px] text-sm px-4'
                  } flex-1 bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-[#14161F] font-pixel pixel-btn-gold whitespace-nowrap cursor-pointer`}
                >
                  {isPortrait ? 'Lock & Pass Key →' : 'Lock & Pass Key to Engineer'}
                </button>
              </div>
            ) : (
              <div className="text-xs sm:text-sm font-sans text-amber-300">
                Miner is deducing Key Matrix K and det(K)...
              </div>
            )}
          </form>
        )}

        {/* STAGE 4: ENGINEER TURN */}
        {team.stage === 'ENGINEER_INVERSE' && puzzle && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSubmitEngineer(engGrid.map((r) => r.map((v) => Math.trunc(Number(v)))));
            }}
            className={isPortrait ? 'space-y-2' : 'space-y-4'}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="font-pixel text-xs sm:text-sm text-emerald-300">
                Turn 2 · Engineer (mod {puzzle.modulus})
              </h3>
              <span className="text-xs font-sans font-semibold text-[#CBD5E1]">
                Integers only
              </span>
            </div>

            {/* CLEAR DETERMINANT PLAQUE */}
            <div
              className={`pixel-panel-gold bg-[#14161F] flex flex-wrap items-center justify-between gap-2 ${
                isPortrait ? 'px-2.5 py-1.5' : 'p-3 gap-3'
              }`}
            >
              <div className={isPortrait ? 'flex items-center gap-2 flex-wrap' : ''}>
                <div className="text-xs font-sans font-bold tracking-wide text-amber-400">
                  {isPortrait ? 'DET:' : "MINER'S DETERMINANT"}
                </div>
                <div
                  className={`font-pixel text-white tabular-nums ${
                    isPortrait ? 'text-sm' : 'text-base sm:text-lg mt-0.5'
                  }`}
                >
                  det(K) = <span className="text-amber-300">{puzzle.detRaw ?? puzzle.determinant}</span>
                  {puzzle.detRaw !== undefined &&
                    puzzle.determinant !== undefined &&
                    puzzle.detRaw !== puzzle.determinant && (
                      <span className="ml-1.5 text-xs sm:text-sm text-emerald-300">
                        (≡ {puzzle.determinant} mod {puzzle.modulus})
                      </span>
                    )}
                </div>
              </div>
              {!isPortrait && (
                <div className="text-xs font-sans text-[#E2E8F0] bg-[#10121A] pixel-border px-3 py-1.5">
                  All K⁻¹ entries are whole integers (mod <span className="font-pixel tabular-nums">{puzzle.modulus}</span>)
                </div>
              )}
            </div>

            <div className={`grid grid-cols-2 ${isPortrait ? 'gap-2' : 'gap-4'} items-start`}>
              <div className={`bg-[#14161F] pixel-border ${isPortrait ? 'p-2 space-y-1.5' : 'p-3 space-y-2.5'}`}>
                <div className="text-xs font-sans font-bold text-[#CBD5E1]">
                  KEY K
                </div>
                <div
                  className={`grid w-fit ${isPortrait ? 'gap-1.5' : 'gap-2'}`}
                  style={{ gridTemplateColumns: `repeat(${puzzle.size}, ${isPortrait ? '32px' : '42px'})` }}
                >
                  {puzzle.builtMatrix?.flat().map((v, idx) => (
                    <div
                      key={idx}
                      className={`${
                        isPortrait ? 'h-8 text-xs' : 'h-[42px] text-sm'
                      } pixel-num-dark text-amber-300 font-bold flex items-center justify-center tabular-nums`}
                    >
                      {v}
                    </div>
                  ))}
                </div>
              </div>

              <div className={isPortrait ? 'space-y-1.5' : 'space-y-2.5'}>
                <div className="text-xs font-sans font-bold text-emerald-300">
                  INVERSE K⁻¹
                </div>
                <div
                  className={`grid w-fit ${isPortrait ? 'gap-1.5' : 'gap-2.5'}`}
                  style={{
                    gridTemplateColumns: `repeat(${puzzle.size}, ${
                      isPortrait ? 'minmax(36px, 42px)' : 'minmax(48px, 58px)'
                    })`,
                  }}
                >
                  {engGrid.map((row, r) =>
                    row.map((val, c) => {
                      const isWrong = team.wrongCells?.includes(`${r},${c}`);
                      return (
                        <input
                          key={`${r}-${c}`}
                          type="number"
                          step={1}
                          inputMode="numeric"
                          required
                          disabled={!canActEng}
                          value={val}
                          onChange={(e) => {
                            const next = engGrid.map((rr) => [...rr]);
                            next[r][c] = e.target.value;
                            setEngGrid(next);
                          }}
                          className={`${
                            isPortrait ? 'h-9 text-sm' : 'h-[48px] text-base'
                          } w-full text-center font-bold tabular-nums ${
                            isWrong
                              ? 'bg-rose-950 text-rose-200 pixel-border font-pixel'
                              : 'pixel-num-input'
                          }`}
                        />
                      );
                    }),
                  )}
                </div>
              </div>
            </div>

            {canActEng ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    setEngGrid(emptyGrid(puzzle.size));
                  }}
                  className={`${
                    isPortrait ? 'min-h-[42px] px-2.5' : 'min-h-[48px] px-3.5'
                  } bg-[#262B3D] hover:bg-[#323850] text-xs sm:text-sm font-sans font-bold pixel-btn flex items-center gap-1.5 cursor-pointer shrink-0`}
                >
                  <PixelUiIcon name="reset" className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Clear</span>
                </button>
                <button
                  type="submit"
                  className={`${
                    isPortrait ? 'min-h-[42px] text-xs px-2' : 'min-h-[48px] text-sm px-4'
                  } flex-1 bg-emerald-500 hover:bg-emerald-400 text-[#14161F] font-pixel pixel-btn-emerald whitespace-nowrap cursor-pointer`}
                >
                  {isPortrait ? 'Pass K⁻¹ → Knight' : 'Pass Inverse Key to Knight'}
                </button>
              </div>
            ) : (
              <div className="text-xs sm:text-sm font-sans text-emerald-300">
                Engineer is forging the inverse key...
              </div>
            )}
          </form>
        )}

        {/* STAGE 5: KNIGHT TURN */}
        {team.stage === 'KNIGHT_DECODE' && puzzle && (() => {
          const cols = Math.ceil(puzzle.wordLength / puzzle.size);
          const cipherMatrix: number[][] = puzzle.cipherMatrix ?? (() => {
            const m: number[][] = Array.from({ length: puzzle.size }, () =>
              Array.from({ length: cols }, () => 0),
            );
            for (let c = 0; c < cols; c++) {
              for (let r = 0; r < puzzle.size; r++) {
                m[r][c] = puzzle.cipherNumbers?.[c * puzzle.size + r] ?? 0;
              }
            }
            return m;
          })();
          const invMatrix: number[][] = puzzle.inverseMatrix ?? [];
          const combinedPreview =
            puzzle.revealedPlaintext.slice(0, puzzle.decodedCount) + letterBuffer;


          return (
            <div className={isPortrait ? 'space-y-1.5' : 'space-y-3'}>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="font-pixel text-xs sm:text-sm text-rose-300">
                  Turn 3 · Knight
                </h3>
                <span className="text-xs font-sans font-semibold text-amber-300">
                  +<span className="font-pixel tabular-nums">{projectedDmg}</span> DMG · Miss{' '}
                  <span className="font-pixel text-rose-300 tabular-nums">-2</span> HP
                </span>
              </div>

              {/* MATRIX MULTIPLICATION BATTLE PANEL: K^-1 x C = Decoded Word */}
              <div className={`bg-[#14161F] pixel-border ${isPortrait ? 'p-2 space-y-2' : 'p-3 space-y-2.5'}`}>
                <div className="flex items-center justify-between gap-1 border-b border-[#2A3045] pb-1.5">
                  <span className="text-xs font-sans font-bold text-[#E2E8F0]">
                    MULTIPLY: <span className="text-emerald-400 font-pixel">K⁻¹</span> × <span className="text-amber-400 font-pixel">C</span> (mod {puzzle.modulus})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        setShowQuickDict((prev) => !prev);
                      }}
                      className="px-2 py-0.5 bg-[#262B3D] hover:bg-[#3A415C] text-amber-300 text-[10px] sm:text-xs font-sans font-bold pixel-btn"
                    >
                      {showQuickDict ? 'Hide Dict' : 'Cipher Dict'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2 sm:gap-4 flex-wrap">
                  {/* PASSED INVERSE KEY K^-1 */}
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] font-sans font-bold text-emerald-400 mb-1">
                      PASSED K⁻¹
                    </span>
                    <div
                      className={`grid ${isPortrait ? 'gap-1' : 'gap-1.5'}`}
                      style={{
                        gridTemplateColumns: `repeat(${puzzle.size}, ${
                          isPortrait
                            ? puzzle.size === 3
                              ? '24px'
                              : '30px'
                            : '36px'
                        })`,
                      }}
                    >
                      {invMatrix.flat().map((v, idx) => (
                        <div
                          key={`inv-${idx}`}
                          className={`${
                            isPortrait
                              ? puzzle.size === 3
                                ? 'h-6 text-xs'
                                : 'h-7 text-xs'
                              : 'h-8 text-sm'
                          } pixel-num-dark text-emerald-300 font-pixel font-bold flex items-center justify-center tabular-nums`}
                        >
                          {v}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* MULTIPLICATION SIGN */}
                  <div className="font-pixel text-amber-400 font-bold text-sm sm:text-lg">
                    ×
                  </div>

                  {/* GIVEN CIPHER MATRIX C */}
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] font-sans font-bold text-amber-300 mb-1">
                      CIPHER MATRIX C
                    </span>
                    <div
                      className={`grid ${isPortrait ? 'gap-1' : 'gap-1.5'}`}
                      style={{
                        gridTemplateColumns: `repeat(${cols}, ${
                          isPortrait
                            ? puzzle.size === 3
                              ? '24px'
                              : '30px'
                            : '36px'
                        })`,
                      }}
                    >
                      {cipherMatrix.map((row, r) =>
                        row.map((val, c) => (
                          <div
                            key={`c-${r}-${c}`}
                            className={`${
                              isPortrait
                                ? puzzle.size === 3
                                  ? 'h-6 text-xs'
                                  : 'h-7 text-xs'
                                : 'h-8 text-sm'
                            } pixel-num-tile text-[#14161F] font-pixel font-bold flex items-center justify-center tabular-nums`}
                          >
                            {val}
                          </div>
                        )),
                      )}
                    </div>
                  </div>

                  {/* EQUALS SIGN */}
                  <div className="font-pixel text-[#94A3B8] font-bold text-sm sm:text-lg">
                    =
                  </div>

                  {/* DECODED WORD LETTER SLOTS */}
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] font-sans font-bold text-rose-300 mb-1">
                      DECODED WORD
                    </span>
                    <div className="flex items-center gap-1 flex-wrap">
                      {Array.from({ length: puzzle.wordLength }).map((_, idx) => {
                        const ch = combinedPreview[idx] ?? '';
                        const isPreRevealed = idx < puzzle.decodedCount;
                        const c = Math.floor(idx / puzzle.size) + 1;
                        const r = (idx % puzzle.size) + 1;
                        return (
                          <div key={idx} className="flex flex-col items-center gap-0.5">
                            <div
                              className={`${
                                isPortrait
                                  ? puzzle.size === 3
                                    ? 'w-6 h-6 text-xs'
                                    : 'w-7 h-7 text-xs'
                                  : 'w-8 h-8 text-sm'
                              } flex items-center justify-center font-pixel font-bold ${
                                isPreRevealed
                                  ? 'pixel-num-dark text-emerald-300'
                                  : ch
                                    ? 'pixel-num-tile text-[#14161F]'
                                    : 'bg-[#10121A] border-2 border-[#3A415C] text-[#64748B]'
                              }`}
                            >
                              {ch || '_'}
                            </div>
                            <span className="text-[9px] font-sans text-[#94A3B8]">
                              C{c}R{r}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>



                {/* QUICK CIPHER DICTIONARY STRIP */}
                {showQuickDict && (
                  <div className="p-2 bg-[#10121A] border border-[#2E354D] space-y-1">
                    <div className="font-pixel text-[11px] text-amber-400">
                      Cipher Dictionary (Letter ↔ Code):
                    </div>
                    <div className="flex items-center gap-1 overflow-x-auto py-1 scrollbar-thin">
                      {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch, idx) => {
                        const val = puzzle.cipherMode === 'simple1to26' ? idx + 1 : idx;
                        return (
                          <div
                            key={ch}
                            className="flex flex-col items-center bg-[#1A1E2C] border border-[#2E354D] px-1.5 py-0.5 shrink-0"
                          >
                            <span className="font-pixel font-bold text-amber-300 text-xs">{ch}</span>
                            <span className="font-mono text-[10px] text-[#94A3B8]">{val}</span>
                          </div>
                        );
                      })}
                      {puzzle.cipherMode === 'mod27' && (
                        <div className="flex flex-col items-center bg-[#1A1E2C] border border-[#2E354D] px-1.5 py-0.5 shrink-0">
                          <span className="font-pixel font-bold text-amber-300 text-xs">_</span>
                          <span className="font-mono text-[10px] text-[#94A3B8]">26</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {canActKnight ? (
                <div className={isPortrait ? 'space-y-1.5' : 'space-y-2.5'}>
                  <div
                    className={`grid ${
                      isPortrait ? 'grid-cols-10 gap-1' : 'grid-cols-7 sm:grid-cols-9 gap-1'
                    }`}
                  >
                    {alphabetKeys.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => handleKeyTap(ch)}
                        className={`${
                          isPortrait ? 'min-h-[34px] text-xs' : 'min-h-[40px] text-sm'
                        } bg-[#262B3D] hover:bg-[#3A415C] active:bg-amber-500 active:text-[#14161F] text-white font-pixel font-bold pixel-btn cursor-pointer`}
                      >
                        {ch}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        setLetterBuffer((prev) => prev.slice(0, -1));
                      }}
                      aria-label="Backspace"
                      className={`${
                        isPortrait ? 'min-h-[34px]' : 'min-h-[40px]'
                      } bg-rose-950/70 hover:bg-rose-900 text-rose-200 pixel-btn flex items-center justify-center cursor-pointer`}
                    >
                      <PixelUiIcon name="delete" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        setLetterBuffer('');
                      }}
                      aria-label="Clear letters"
                      className={`${
                        isPortrait ? 'min-h-[34px]' : 'min-h-[40px]'
                      } bg-[#14161F] hover:bg-[#262B3D] text-[#94A3B8] pixel-btn flex items-center justify-center cursor-pointer`}
                    >
                      <PixelUiIcon name="reset" className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={letterBuffer.length !== remainingLetters}
                    onClick={() => {
                      onSubmitKnight(letterBuffer);
                      setLetterBuffer('');
                    }}
                    className={`w-full ${
                      isPortrait ? 'min-h-[40px] text-xs' : 'min-h-[46px] text-sm'
                    } bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-[#14161F] font-pixel pixel-btn-gold flex items-center justify-center gap-2 cursor-pointer`}
                  >
                    <PixelUiIcon name="sword" className="w-4 h-4" />
                    <span>
                      Decode &amp; Strike ({letterBuffer.length}/{remainingLetters})
                    </span>
                  </button>
                </div>
              ) : (
                <div className="text-xs font-sans text-rose-300">
                  Knight is decoding the encrypted message...
                </div>
              )}
            </div>
          );
        })()}

        {/* STAGE 6: POST-MONSTER 3-ITEM VOTE */}
        {team.stage === 'ITEM_VOTE' && (
          <div className={isPortrait ? 'space-y-2' : 'space-y-3.5'}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PixelUiIcon name="sparkles" className="w-4 h-4 text-amber-400" />
                <h3 className="font-pixel text-xs sm:text-sm text-amber-400">
                  Vote For 1 Relic
                </h3>
              </div>
              <span className="font-pixel text-xs text-[#CBD5E1] tabular-nums">
                {Object.keys(team.votes).length}/{team.players.length}
              </span>
            </div>

            <div className={isPortrait ? 'space-y-1.5' : 'space-y-2.5'}>
              {team.itemChoices.map((id) => {
                const item = ITEMS_CATALOG.find((i) => i.id === id);
                if (!item) return null;
                const voteCount = Object.values(team.votes).filter((v) => v === id).length;
                const iVoted = team.votes[me.id] === id;

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      onVoteItem(id);
                    }}
                    className={`w-full ${
                      isPortrait ? 'min-h-[54px] p-2' : 'min-h-[72px] p-3'
                    } text-left flex flex-col justify-between gap-0.5 sm:gap-1 cursor-pointer ${
                      iVoted
                        ? 'bg-amber-500/20 pixel-border-gold'
                        : 'bg-[#14161F] hover:bg-[#262B3D] pixel-border'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-pixel text-xs" style={{ color: item.badgeColor }}>
                        {item.name}
                      </span>
                      <span className="font-sans text-xs text-white">
                        <span className="font-pixel tabular-nums">{voteCount}</span> vote{voteCount === 1 ? '' : 's'}
                      </span>
                    </div>
                    <p className="text-xs text-[#CBD5E1] leading-snug">{item.effectText}</p>
                  </button>
                );
              })}
            </div>

            {Object.keys(team.votes).length > 0 &&
              Object.keys(team.votes).length < team.players.length && (
                <button
                  type="button"
                  onClick={onFinalizeVote}
                  className={`${
                    isPortrait ? 'min-h-[40px]' : 'min-h-[44px]'
                  } w-full bg-[#262B3D] hover:bg-[#323850] text-xs sm:text-sm font-sans font-bold pixel-btn cursor-pointer`}
                >
                  Lock Votes &amp; Advance
                </button>
              )}
          </div>
        )}

        {/* STAGE 6B: SMALL CHEST STAGE CLEAR (WHEN RELICS ARE OFF) */}
        {team.stage === 'STAGE_CLEAR' && (
          <div className={`bg-[#14161F] pixel-panel-gold text-center ${isPortrait ? 'p-3 space-y-2.5' : 'p-4 space-y-3.5'}`}>
            <div className="flex items-center justify-center gap-2 text-amber-400">
              <PixelUiIcon name="sparkles" className="w-5 h-5" />
              <h3 className="font-pixel text-sm sm:text-base">
                Small Chest Found!
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#E2E8F0]">
              Monster defeated! Open the small chest to restore{' '}
              <span className="font-pixel text-emerald-300 tabular-nums">+1</span> HP and advance deeper into the cavern.
            </p>
            <button
              type="button"
              onClick={() => {
                soundFX.healPulse();
                onAdvanceStage();
              }}
              className={`w-full ${
                isPortrait ? 'min-h-[44px] text-xs' : 'min-h-[48px] text-sm'
              } px-5 bg-amber-500 hover:bg-amber-400 text-[#14161F] font-pixel pixel-btn-gold flex items-center justify-center gap-2 cursor-pointer`}
            >
              <PixelUiIcon name="play" className="w-4 h-4" />
              <span>Open Chest (+1 HP) &amp; March Deeper</span>
            </button>
          </div>
        )}

        {/* STAGE 7: VICTORY */}
        {team.stage === 'VICTORY' && (
          <div className={`text-center ${isPortrait ? 'py-3 space-y-2.5' : 'py-6 space-y-4'}`}>
            <div className="flex items-center justify-center gap-2 text-amber-400">
              <PixelUiIcon name="trophy" className="w-5 h-5 sm:w-6 sm:h-6" />
              <h3 className="font-pixel text-sm sm:text-lg">
                {team.isGhost
                  ? 'Ghost Raid Complete!'
                  : "Dragon's Treasure Claimed!"}
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#CBD5E1]">
              Score:{' '}
              <strong className="font-pixel text-amber-300 tabular-nums">
                {team.score}
              </strong>{' '}
              · Damage:{' '}
              <strong className="font-pixel tabular-nums">
                {team.damageDealt}
              </strong>
            </p>
            {isHost && (
              <button
                type="button"
                onClick={onReturnLobby}
                className={`${
                  isPortrait ? 'min-h-[42px] text-xs' : 'min-h-[48px] text-sm'
                } px-6 bg-amber-500 hover:bg-amber-400 text-[#14161F] font-pixel pixel-btn-gold cursor-pointer`}
              >
                Play Again in Lobby
              </button>
            )}
          </div>
        )}

        {/* PARTY TACTICAL ACTIONS */}
        {team.stage !== 'VICTORY' && team.stage !== 'ITEM_VOTE' && team.stage !== 'STAGE_CLEAR' && (
          <div className={`${isPortrait ? 'pt-2 space-y-1.5' : 'pt-3 space-y-2.5'} border-t-2 border-[#2A3045]`}>
            <div className="flex items-center justify-between text-xs font-sans font-semibold text-[#CBD5E1]">
              <span>
                TACTICS (<span className="font-pixel tabular-nums">1</span>× / MONSTER)
              </span>
              <span>
                <span className="font-pixel tabular-nums">{team.shieldCharges}</span> Shield
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              <button
                type="button"
                disabled={Boolean(team.tacticalUsed?.rally)}
                onClick={() => {
                  soundFX.tap();
                  onRally();
                }}
                className={`${
                  isPortrait ? 'min-h-[36px]' : 'min-h-[42px]'
                } px-2 bg-[#14161F] hover:bg-[#262B3D] disabled:opacity-40 pixel-btn text-xs sm:text-sm font-sans font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap`}
              >
                <PixelUiIcon name="flame" className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Rally</span>
              </button>

              <button
                type="button"
                disabled={Boolean(team.tacticalUsed?.brace)}
                onClick={() => {
                  soundFX.tap();
                  onBrace();
                }}
                className={`${
                  isPortrait ? 'min-h-[36px]' : 'min-h-[42px]'
                } px-2 bg-[#14161F] hover:bg-[#262B3D] disabled:opacity-40 pixel-btn text-xs sm:text-sm font-sans font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap`}
              >
                <PixelUiIcon name="shield" className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Brace</span>
              </button>

              <button
                type="button"
                disabled={Boolean(team.tacticalUsed?.scout)}
                onClick={() => {
                  soundFX.tap();
                  onScout();
                }}
                className={`${
                  isPortrait ? 'min-h-[36px]' : 'min-h-[42px]'
                } px-2 bg-[#14161F] hover:bg-[#262B3D] disabled:opacity-40 pixel-btn text-xs sm:text-sm font-sans font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap`}
              >
                <PixelUiIcon name="eye" className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>Scout</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* TURN-BASED POP-OUT ROLE GUIDE MODAL */}
      {guideRoleModal && (
        <div
          className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Role Instructions"
        >
          <div className="pixel-panel-gold max-w-md w-full p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#10121A] pixel-border">
                <PixelSprite
                  slot={
                    guideRoleModal === 'MINER'
                      ? 'miner'
                      : guideRoleModal === 'ENGINEER'
                        ? 'engineer'
                        : 'knight'
                  }
                  customSprites={customSprites}
                  pixelScale={5}
                />
              </div>
              <div>
                <h2
                  className="font-pixel text-sm sm:text-base"
                  style={{ color: ROLE_GUIDES[guideRoleModal].accent }}
                >
                  {ROLE_GUIDES[guideRoleModal].title}
                </h2>
                <span className="text-xs font-sans text-[#CBD5E1]">
                  Turn <span className="font-pixel tabular-nums">{team.turnNumber}</span> Briefing
                </span>
              </div>
            </div>

            <p className="text-sm text-[#F3EAD8] leading-relaxed bg-[#10121A] p-3.5 border border-[#2E354D]">
              {ROLE_GUIDES[guideRoleModal].message}
            </p>

            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                setGuideRoleModal(null);
              }}
              className="w-full min-h-[48px] bg-amber-500 hover:bg-amber-400 text-[#14161F] font-pixel text-sm pixel-btn-gold cursor-pointer"
            >
              Start My Turn
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
