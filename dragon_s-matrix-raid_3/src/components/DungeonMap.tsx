import React from 'react';
import { MONSTERS, PublicTeamState } from '../shared/types';
import { CustomSpritesMap } from '../utils/spriteStore';
import { PixelSprite } from './PixelSprite';
import { PixelUiIcon } from './PixelUiIcon';

interface DungeonMapProps {
  teams: PublicTeamState[];
  /** Ordered monster indexes (into MONSTERS) for this match. */
  encounters: number[];
  myTeamId?: string;
  customSprites: CustomSpritesMap;
}

export const DungeonMap: React.FC<DungeonMapProps> = ({
  teams,
  encounters,
  myTeamId,
  customSprites,
}) => {
  return (
    <section
      aria-label="Dungeon Treasure Map"
      className="bg-[#1C202E] pixel-border p-3 space-y-3"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <PixelUiIcon name="flag" className="w-4 h-4 text-amber-400" />
          <h2 className="font-pixel text-xs text-amber-400">
            Treasure Raid Map
          </h2>
        </div>
        <span className="text-xs font-sans text-[#CBD5E1]">
          <span className="font-pixel tabular-nums">{encounters.length}</span> Monsters → Hoard
        </span>
      </div>

      <div className="relative bg-[#14161F] p-3 border border-[#3A415C]">
        <div
          className="grid gap-2 items-start"
          style={{ gridTemplateColumns: `repeat(${encounters.length + 1}, minmax(0, 1fr))` }}
        >
          {encounters.map((monsterIdx, pos) => {
            const m = MONSTERS[monsterIdx];
            const teamsHere = teams.filter(
              (t) => t.stage !== 'VICTORY' && t.encounterIndex === pos,
            );
            return (
              <div key={`${m.id}-${pos}`} className="flex flex-col items-center text-center gap-1.5">
                <div className="p-1.5 bg-[#262B3D] border border-[#3A415C]">
                  <PixelSprite
                    slot={m.id}
                    customSprites={customSprites}
                    pixelScale={2}
                    alt={m.name}
                  />
                </div>
                <span className="text-xs font-sans font-bold text-[#E2E8F0] leading-tight">
                  {m.tier === 'Mini Boss'
                    ? 'MINI'
                    : m.tier === 'Final Boss'
                      ? 'BOSS'
                      : `M${pos + 1}`}
                </span>
                <div className="flex flex-wrap justify-center gap-1 min-h-[24px]">
                  {teamsHere.map((t) => {
                    const isMine = t.id === myTeamId;
                    return (
                      <div
                        key={t.id}
                        title={`${t.name} (${t.hp} HP)`}
                        className={`p-0.5 ${
                          t.isGhost
                            ? 'bg-sky-950/90 border border-sky-400'
                            : isMine
                              ? 'bg-amber-500/25 border border-amber-400'
                              : 'bg-[#262B3D] border border-[#475569]'
                        }`}
                      >
                        <PixelSprite
                          slot="knight"
                          customSprites={customSprites}
                          ghostMode={t.isGhost}
                          pixelScale={2}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="flex flex-col items-center text-center gap-1.5">
            <div className="p-1.5 bg-amber-500/15 border border-amber-500">
              <PixelSprite
                slot="treasure"
                customSprites={customSprites}
                pixelScale={2}
                alt="Dragon's Treasure"
              />
            </div>
            <span className="text-xs font-sans font-bold text-amber-300 leading-tight">
              HOARD
            </span>
            <div className="flex flex-wrap justify-center gap-1 min-h-[24px]">
              {teams
                .filter((t) => t.stage === 'VICTORY')
                .map((t) => (
                  <div
                    key={t.id}
                    title={`${t.name} claimed treasure!`}
                    className="p-0.5 bg-amber-500/30 border border-amber-400"
                  >
                    <PixelSprite
                      slot="knight"
                      customSprites={customSprites}
                      ghostMode={t.isGhost}
                      pixelScale={2}
                    />
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
