import React from 'react';
import { ITEMS_CATALOG, PublicRoomState, PublicTeamState } from '../shared/types';
import { soundFX } from '../utils/sound';
import { CustomSpritesMap } from '../utils/spriteStore';
import { PixelSprite } from './PixelSprite';
import { PixelTorch } from './PixelTorch';
import { PixelUiIcon } from './PixelUiIcon';

interface VictoryCutsceneProps {
  room: PublicRoomState;
  highlightTeam?: PublicTeamState;
  isHost: boolean;
  customSprites: CustomSpritesMap;
  onInspectArena: () => void;
  onReturnLobby: () => void;
}

export function getRankedTeams(teams: PublicTeamState[]): Array<{
  team: PublicTeamState;
  rank: number | null;
}> {
  const sorted = [...teams].sort((a, b) => {
    if (a.isGhost !== b.isGhost) return a.isGhost ? 1 : -1;
    if (a.stage === 'VICTORY' && b.stage !== 'VICTORY') return -1;
    if (b.stage === 'VICTORY' && a.stage !== 'VICTORY') return 1;
    return b.score - a.score;
  });
  let rankCounter = 0;
  return sorted.map((team) => ({
    team,
    rank: team.isGhost ? null : ++rankCounter,
  }));
}

function getPlaceLabel(rank: number | null): string {
  if (rank === null) return 'GHOST FINISHER';
  if (rank === 1) return '#1 PLACE · CHAMPION';
  if (rank === 2) return '#2 PLACE · RUNNER-UP';
  if (rank === 3) return '#3 PLACE · BRONZE';
  return `#${rank} PLACE`;
}

export const VictoryCutscene: React.FC<VictoryCutsceneProps> = ({
  room,
  highlightTeam,
  isHost,
  customSprites,
  onInspectArena,
  onReturnLobby,
}) => {
  const ranked = getRankedTeams(room.teams);
  const featured = highlightTeam ?? ranked[0]?.team;
  const featuredEntry = ranked.find((r) => r.team.id === featured?.id);
  const placeRank = featuredEntry?.rank ?? null;

  if (!featured) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#07080D]/92 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Dungeon Victory Cutscene and Leaderboard"
    >
      <div className="pixel-panel-gold max-w-3xl w-full overflow-hidden my-auto">
        {/* Top Celebratory Pixel Diorama */}
        <div className="relative bg-[#10121A] border-b-2 border-[#2E354D] px-4 pt-5 pb-6 flex flex-col items-center justify-center overflow-hidden">
          {/* Stepped Pixel Victory Aura */}
          <div
            className="absolute pointer-events-none animate-victory-glow"
            style={{
              width: '140px',
              height: '140px',
              backgroundColor: 'rgba(250, 204, 21, 0.14)',
              boxShadow: '0 0 0 6px rgba(245, 158, 11, 0.1)',
            }}
          />
          <PixelTorch className="hidden sm:block absolute left-5 top-1/2 -translate-y-1/2" />
          <PixelTorch className="hidden sm:block absolute right-5 top-1/2 -translate-y-1/2" />

          {/* Pixel Confetti */}
          <div className="absolute top-6 left-1/4 w-1.5 h-1.5 bg-amber-300 animate-victory-confetti pointer-events-none" />
          <div
            className="absolute top-10 right-1/4 w-1.5 h-1.5 bg-emerald-400 animate-victory-confetti pointer-events-none"
            style={{ animationDelay: '0.35s' }}
          />
          <div
            className="absolute top-5 left-1/2 w-1.5 h-1.5 bg-sky-300 animate-victory-confetti pointer-events-none"
            style={{ animationDelay: '0.7s' }}
          />
          <div
            className="absolute top-12 left-1/3 w-1.5 h-1.5 bg-rose-400 animate-victory-confetti pointer-events-none"
            style={{ animationDelay: '1.05s' }}
          />

          {/* Place & Title Header */}
          <div className="relative z-10 text-center space-y-1.5 mb-4">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 border-2 font-pixel text-xs ${
                placeRank === 1
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : placeRank === null
                    ? 'bg-sky-950/80 border-sky-400 text-sky-300'
                    : 'bg-[#1C202E] border-emerald-400 text-emerald-300'
              }`}
            >
              <PixelUiIcon name="trophy" className="w-3.5 h-3.5" />
              <span>{getPlaceLabel(placeRank)}</span>
            </div>
            <h2 className="font-pixel text-base sm:text-xl text-amber-400">
              {featured.isGhost
                ? `${featured.name} Cleared the Hoard!`
                : `${featured.name} Claimed the Dragon's Treasure!`}
            </h2>
          </div>

          {/* Open Chest + Jumping Team Heroes */}
          <div className="relative z-10 flex items-end justify-center gap-4 sm:gap-7 flex-wrap">
            {featured.players.map((pl, idx) => (
              <div
                key={pl.id}
                className="flex flex-col items-center gap-1"
              >
                <div
                  className="animate-victory-cheer"
                  style={{ animationDelay: `${(idx * 0.14).toFixed(2)}s` }}
                >
                  <PixelSprite
                    slot={
                      pl.role === 'MINER'
                        ? 'miner'
                        : pl.role === 'ENGINEER'
                          ? 'engineer'
                          : 'knight'
                    }
                    skinId={pl.skins?.[pl.role]}
                    ghostMode={featured.isGhost}
                    customSprites={customSprites}
                    pixelScale={5}
                  />
                </div>
                <span className="text-xs font-sans font-bold text-[#F3EAD8]">
                  {pl.name.slice(0, 10)}
                </span>
              </div>
            ))}

            <div className="animate-chest-drop pl-2 sm:pl-4 border-l-2 border-[#3A415C]">
              <PixelSprite
                slot="open_chest"
                customSprites={customSprites}
                pixelScale={5}
                alt="Opened Dragon Treasure Chest"
              />
            </div>
          </div>
        </div>

        {/* Bottom Stats & Full Room Leaderboard */}
        <div className="p-4 sm:p-5 bg-[#1C202E] space-y-4">
          {/* Team Final Scoreboard Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-[#10121A] border-2 border-[#2E354D] p-2.5 text-center">
              <div className="text-[11px] font-sans font-bold text-[#CBD5E1]">FINAL SCORE</div>
              <div className="font-pixel text-base sm:text-lg text-amber-300 tabular-nums mt-0.5">
                {featured.isGhost ? 'GHOST' : featured.score.toLocaleString()}
              </div>
            </div>
            <div className="bg-[#10121A] border-2 border-[#2E354D] p-2.5 text-center">
              <div className="text-[11px] font-sans font-bold text-[#CBD5E1]">DAMAGE DEALT</div>
              <div className="font-pixel text-base sm:text-lg text-rose-300 tabular-nums mt-0.5">
                {featured.damageDealt}
              </div>
            </div>
            <div className="bg-[#10121A] border-2 border-[#2E354D] p-2.5 text-center">
              <div className="text-[11px] font-sans font-bold text-[#CBD5E1]">MONSTERS SLAIN</div>
              <div className="font-pixel text-base sm:text-lg text-emerald-300 tabular-nums mt-0.5">
                {featured.monstersDefeated}/{featured.totalMonsters}
              </div>
            </div>
            <div className="bg-[#10121A] border-2 border-[#2E354D] p-2.5 text-center">
              <div className="text-[11px] font-sans font-bold text-[#CBD5E1]">REMAINING HP</div>
              <div className="font-pixel text-base sm:text-lg text-sky-300 tabular-nums mt-0.5">
                {featured.hp}/{featured.maxHp}
              </div>
            </div>
          </div>

          {featured.items.length > 0 && (
            <div className="bg-[#10121A] border border-[#2E354D] px-3 py-2 text-xs font-sans text-emerald-300">
              <strong className="text-amber-300">Relics Claimed:</strong>{' '}
              {featured.items
                .map((id) => ITEMS_CATALOG.find((i) => i.id === id)?.name ?? id)
                .join(' · ')}
            </div>
          )}

          {/* Room Leaderboard Standings */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-pixel text-xs text-amber-400">Final Leaderboard</span>
              <span className="text-xs font-sans text-[#CBD5E1]">
                {ranked.length} Squad{ranked.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
              {ranked.map(({ team, rank }) => {
                const isMine = team.id === featured.id;
                return (
                  <div
                    key={team.id}
                    className={`px-3 py-2 flex items-center justify-between gap-2 bg-[#10121A] border-2 ${
                      isMine
                        ? 'border-amber-400'
                        : team.isGhost
                          ? 'border-sky-500/50 opacity-85'
                          : 'border-[#2E354D]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`font-pixel text-xs tabular-nums shrink-0 ${
                          rank === 1
                            ? 'text-amber-400'
                            : rank === null
                              ? 'text-sky-400'
                              : 'text-emerald-300'
                        }`}
                      >
                        {rank === null ? 'GHOST' : `#${rank}`}
                      </span>
                      <span className="text-sm font-sans font-bold text-white truncate">
                        {team.name}
                      </span>
                      {team.stage === 'VICTORY' && (
                        <span className="text-[11px] font-sans font-semibold text-emerald-300 hidden sm:inline">
                          · Cleared
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs font-sans tabular-nums shrink-0">
                      <span className="text-[#CBD5E1] hidden sm:inline">
                        {team.damageDealt} DMG · {team.hp}/{team.maxHp} HP
                      </span>
                      <span className="font-pixel text-amber-300">
                        {team.isGhost ? '—' : team.score.toLocaleString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer CTAs */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                onInspectArena();
              }}
              className="min-h-[44px] px-4 bg-[#262B3D] hover:bg-[#323850] text-[#F3EAD8] text-xs sm:text-sm font-sans font-bold pixel-btn cursor-pointer"
            >
              View Arena
            </button>
            {isHost && (
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  onReturnLobby();
                }}
                className="min-h-[44px] px-5 bg-amber-500 hover:bg-amber-400 text-[#14161F] font-pixel text-xs sm:text-sm pixel-btn-gold cursor-pointer"
              >
                Play Again in Lobby
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
