import React from 'react';
import { DungeonStageSummary, PublicTeamState } from '../shared/types';
import { CustomSpritesMap } from '../utils/spriteStore';
import { PixelSprite } from './PixelSprite';
import { PixelUiIcon } from './PixelUiIcon';

interface DungeonMapProps {
  teams: PublicTeamState[];
  myTeamId?: string;
  customSprites: CustomSpritesMap;
}

const FALLBACK_STAGES: DungeonStageSummary[] = [
  { encounterIndex: 0, monsterIds: ['kobold', 'slime'], names: ['Cave Kobold', 'Acidic Slime'], isBossWave: false },
  { encounterIndex: 1, monsterIds: ['golem', 'dragon'], names: ['Iron Rune Golem', 'Pyre Elder Dragon'], isBossWave: true },
];

export const DungeonMap: React.FC<DungeonMapProps> = ({
  teams,
  myTeamId,
  customSprites,
}) => {
  const stages = teams[0]?.dungeonStages?.length ? teams[0].dungeonStages : FALLBACK_STAGES;
  const totalMonsters = teams[0]?.totalMonsters ?? stages.reduce((acc, s) => acc + s.monsterIds.length, 0);

  return (
    <section
      aria-label="Dungeon Treasure Map"
      className="bg-[#1C202E] pixel-border p-3 space-y-3"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <PixelUiIcon name="flag" className="w-4 h-4 text-amber-400" />
          <h2 className="font-pixel text-xs text-amber-400">
            Treasure Raid Map
          </h2>
        </div>
        <span className="text-xs font-sans text-[#CBD5E1]">
          <span className="font-pixel tabular-nums">{stages.length}</span> Waves ({totalMonsters} Monsters) → Hoard
        </span>
      </div>

      <div className="relative bg-[#14161F] p-3 border border-[#3A415C] overflow-x-auto">
        <div className="flex items-start justify-between gap-2 min-w-max">
          {stages.map((stage) => {
            const teamsHere = teams.filter(
              (t) => t.stage !== 'VICTORY' && t.encounterIndex === stage.encounterIndex,
            );
            return (
              <div
                key={stage.encounterIndex}
                className="flex flex-col items-center text-center gap-1.5 min-w-[74px]"
              >
                <div className="p-1.5 bg-[#262B3D] border border-[#3A415C] flex items-center justify-center gap-0.5 flex-wrap">
                  {stage.monsterIds.map((id, mIdx) => (
                    <PixelSprite
                      key={`${stage.encounterIndex}-${id}-${mIdx}`}
                      slot={id}
                      customSprites={customSprites}
                      pixelScale={2}
                      alt={stage.names[mIdx] ?? id}
                    />
                  ))}
                </div>
                <span className="text-xs font-sans font-bold text-[#E2E8F0] leading-tight">
                  {stage.isBossWave ? 'BOSS' : `W${stage.encounterIndex + 1}`}
                </span>
                <div className="flex flex-wrap justify-center gap-1 min-h-[24px]">
                  {teamsHere.map((t) => {
                    const isMine = t.id === myTeamId;
                    const knightPl = t.players.find((p) => p.role === 'KNIGHT') ?? t.players[0];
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
                          skinId={knightPl?.skins?.KNIGHT}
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

          <div className="flex flex-col items-center text-center gap-1.5 min-w-[68px]">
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
                .map((t) => {
                  const knightPl = t.players.find((p) => p.role === 'KNIGHT') ?? t.players[0];
                  return (
                    <div
                      key={t.id}
                      title={`${t.name} claimed treasure!`}
                      className="p-0.5 bg-amber-500/30 border border-amber-400"
                    >
                      <PixelSprite
                        slot="knight"
                        skinId={knightPl?.skins?.KNIGHT}
                        customSprites={customSprites}
                        ghostMode={t.isGhost}
                        pixelScale={2}
                      />
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
