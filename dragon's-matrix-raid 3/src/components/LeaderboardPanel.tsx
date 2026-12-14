import React from 'react';
import { ITEMS_CATALOG, MONSTERS, PublicTeamState } from '../shared/types';
import { CustomSpritesMap } from '../utils/spriteStore';
import { PixelSprite } from './PixelSprite';
import { PixelUiIcon } from './PixelUiIcon';

interface LeaderboardPanelProps {
  teams: PublicTeamState[];
  myTeamId?: string;
  customSprites: CustomSpritesMap;
}

export const LeaderboardPanel: React.FC<LeaderboardPanelProps> = ({
  teams,
  myTeamId,
  customSprites,
}) => {
  const ranked = [...teams].sort((a, b) => {
    if (a.isGhost !== b.isGhost) return a.isGhost ? 1 : -1;
    if (a.stage === 'VICTORY' && b.stage !== 'VICTORY') return -1;
    if (b.stage === 'VICTORY' && a.stage !== 'VICTORY') return 1;
    return b.score - a.score;
  });

  let competitiveRank = 0;

  return (
    <section
      aria-label="Team Leaderboard"
      className="bg-[#1C202E] pixel-border p-3 space-y-2.5"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <PixelUiIcon name="trophy" className="w-4 h-4 text-amber-400" />
          <h2 className="font-pixel text-xs text-amber-400">Leaderboard</h2>
        </div>
        <span className="text-xs font-sans text-[#CBD5E1]">
          Ghosts excluded
        </span>
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto pr-0.5">
        {ranked.map((t) => {
          const rankLabel = t.isGhost ? 'GHOST' : `#${++competitiveRank}`;
          const isMine = t.id === myTeamId;
          const monster =
            t.activeMonsters?.[t.targetMonsterIndex] ??
            t.activeMonsters?.[0] ??
            MONSTERS[t.monsterIndex];

          return (
            <div
              key={t.id}
              className={`p-2.5 bg-[#14161F] ${
                t.isGhost
                  ? 'border border-sky-500/60 opacity-85'
                  : isMine
                    ? 'border border-amber-400'
                    : 'border border-[#3A415C]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`font-pixel text-xs font-bold tabular-nums ${
                      t.isGhost ? 'text-sky-400' : 'text-amber-400'
                    }`}
                  >
                    {rankLabel}
                  </span>
                  <span className="text-sm font-sans font-bold text-white truncate">
                    {t.name}
                  </span>
                  {t.isGhost && <PixelUiIcon name="ghost" className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                </div>
                <span className="font-pixel text-sm font-bold text-amber-300 tabular-nums shrink-0">
                  {t.isGhost ? '—' : t.score}
                </span>
              </div>

              <div className="mt-1.5 flex items-center flex-wrap gap-x-3 gap-y-1 text-xs font-sans tabular-nums text-[#E2E8F0]">
                <span className="inline-flex items-center gap-1 text-rose-300">
                  <PixelUiIcon name="heart" className="w-3.5 h-3.5" />
                  <span className="font-pixel">{t.hp}/{t.maxHp}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-amber-200">
                  <PixelUiIcon name="sword" className="w-3.5 h-3.5" />
                  <span className="font-pixel">{t.damageDealt}</span> DMG
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <PixelUiIcon name="zap" className="w-3.5 h-3.5" />
                  Streak <span className="font-pixel">{t.streak}</span>
                </span>
                <span className="text-[#CBD5E1]">
                  {t.stage === 'VICTORY'
                    ? 'Hoard Claimed'
                    : monster
                      ? `${t.monstersDefeated}/${t.totalMonsters} · ${monster.name}`
                      : ''}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap gap-x-2.5 gap-y-1 text-xs font-sans text-[#CBD5E1]">
                {t.players.map((pl) => (
                  <span key={pl.id} className="inline-flex items-center gap-1">
                    <PixelSprite
                      slot={
                        pl.role === 'MINER'
                          ? 'miner'
                          : pl.role === 'ENGINEER'
                            ? 'engineer'
                            : 'knight'
                      }
                      skinId={pl.skins?.[pl.role]}
                      ghostMode={t.isGhost}
                      customSprites={customSprites}
                      pixelScale={2}
                    />
                    <span className="text-[#F3EAD8]">{pl.name}</span>
                    <span className="font-sans text-xs font-semibold text-amber-300">
                      ({pl.role.slice(0, 3)})
                    </span>
                  </span>
                ))}
              </div>

              {t.items.length > 0 && (
                <div className="mt-1.5 text-xs font-sans text-emerald-300">
                  Relics:{' '}
                  {t.items
                    .map((id) => ITEMS_CATALOG.find((i) => i.id === id)?.name ?? id)
                    .join(' · ')}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
