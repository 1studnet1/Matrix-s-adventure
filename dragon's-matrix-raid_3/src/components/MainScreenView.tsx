import React, { useState } from 'react';
import { PublicRoomState } from '../shared/types';
import { CustomSpritesMap } from '../utils/spriteStore';
import { DungeonMap } from './DungeonMap';
import { LeaderboardPanel } from './LeaderboardPanel';
import { PixelUiIcon } from './PixelUiIcon';
import { VictoryCutscene } from './VictoryCutscene';

interface MainScreenViewProps {
  room: PublicRoomState;
  playerId: string;
  customSprites: CustomSpritesMap;
  muted: boolean;
  onToggleMute: () => void;
  musicMuted?: boolean;
  onToggleMusicMute?: () => void;
  onOpenMusicSettings?: () => void;
  onLeaveRoom: () => void;
  onReturnLobby: () => void;
}

export const MainScreenView: React.FC<MainScreenViewProps> = ({
  room,
  playerId,
  customSprites,
  muted,
  onToggleMute,
  musicMuted = false,
  onToggleMusicMute,
  onOpenMusicSettings,
  onLeaveRoom,
  onReturnLobby,
}) => {
  const isHost = room.hostPlayerId === playerId;
  const [cutsceneDismissed, setCutsceneDismissed] = useState(false);

  const winnerTeam =
    room.teams.find((t) => t.id === room.winnerTeamId) ??
    room.teams.find((t) => t.stage === 'VICTORY');
  const showVictoryCutscene = room.status === 'FINISHED' && Boolean(winnerTeam) && !cutsceneDismissed;

  return (
    <div className="min-h-screen pixel-brick-bg text-[#F3EAD8] flex flex-col">
      <header className="h-14 bg-[#1C202E]/95 border-b-2 border-[#3A415C] px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onLeaveRoom}
            aria-label="Leave room"
            className="min-h-[40px] min-w-[40px] bg-[#262B3D] hover:bg-[#323850] pixel-btn flex items-center justify-center cursor-pointer"
          >
            <PixelUiIcon name="arrow-left" className="w-4 h-4 text-amber-400" />
          </button>
          <PixelUiIcon name="monitor" className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <div className="font-pixel text-xs sm:text-sm text-amber-400 truncate">
              {room.name} · Main Screen
            </div>
            <div className="text-xs font-sans text-[#CBD5E1]">
              Code {room.code} · {room.cipherMode}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {room.status === 'FINISHED' && winnerTeam && cutsceneDismissed && (
            <button
              type="button"
              onClick={() => setCutsceneDismissed(false)}
              className="min-h-[40px] px-3 bg-amber-500 hover:bg-amber-400 text-[#14161F] pixel-btn-gold text-xs font-pixel cursor-pointer"
            >
              Results
            </button>
          )}
          {isHost && (
            <button
              type="button"
              onClick={onReturnLobby}
              className="min-h-[40px] px-3 bg-[#262B3D] hover:bg-[#323850] pixel-btn text-xs sm:text-sm font-sans font-bold cursor-pointer"
            >
              End &amp; Lobby
            </button>
          )}
          {onOpenMusicSettings ? (
            <button
              type="button"
              onClick={onOpenMusicSettings}
              aria-label="Music Settings"
              className="min-h-[40px] px-2.5 bg-[#262B3D] hover:bg-[#323850] pixel-btn text-xs font-sans font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <PixelUiIcon
                name="music"
                className={`w-3.5 h-3.5 ${musicMuted || muted ? 'text-slate-400' : 'text-emerald-400'}`}
              />
              <span className={musicMuted || muted ? 'text-slate-400' : 'text-emerald-300'}>
                {musicMuted ? 'BGM OFF' : 'Music'}
              </span>
            </button>
          ) : (
            onToggleMusicMute && (
              <button
                type="button"
                onClick={onToggleMusicMute}
                aria-label={musicMuted ? 'Enable music' : 'Mute music'}
                className="min-h-[40px] px-2.5 bg-[#262B3D] hover:bg-[#323850] pixel-btn text-xs font-sans font-semibold flex items-center gap-1 cursor-pointer"
              >
                <span>{musicMuted ? 'BGM OFF' : 'BGM'}</span>
              </button>
            )
          )}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="min-h-[40px] min-w-[40px] bg-[#262B3D] hover:bg-[#323850] pixel-btn flex items-center justify-center cursor-pointer"
          >
            {muted ? (
              <PixelUiIcon name="volume-off" className="w-4 h-4 text-slate-400" />
            ) : (
              <PixelUiIcon name="volume-on" className="w-4 h-4 text-amber-400" />
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          <DungeonMap teams={room.teams} customSprites={customSprites} />

          {/* Live Room Quotes & Event Ticker */}
          <section className="pixel-panel p-4 space-y-3">
            <div className="flex items-center gap-2">
              <PixelUiIcon name="chat" className="w-4 h-4 text-emerald-400" />
              <h2 className="font-pixel text-xs text-emerald-400">
                Live Dungeon Feed
              </h2>
            </div>
            <div className="space-y-2">
              {room.teams.map((t) => (
                <div
                  key={t.id}
                  className="bg-[#10121A] border-2 border-[#2E354D] p-3 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between text-xs sm:text-sm font-sans">
                    <span className="text-amber-300 font-bold">{t.name}</span>
                    <span className="text-[#CBD5E1]">
                      Turn <span className="font-pixel tabular-nums">{t.turnNumber}</span>
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm text-[#F3EAD8]">{t.lastEventMessage}</div>
                  <div className="text-xs sm:text-sm italic text-amber-200">
                    “{t.activeQuote.text}” — {t.activeQuote.speaker}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="lg:col-span-5">
          <LeaderboardPanel teams={room.teams} customSprites={customSprites} />
        </div>
      </main>

      {showVictoryCutscene && winnerTeam && (
        <VictoryCutscene
          room={room}
          highlightTeam={winnerTeam}
          isHost={isHost}
          customSprites={customSprites}
          onInspectArena={() => setCutsceneDismissed(true)}
          onReturnLobby={onReturnLobby}
        />
      )}
    </div>
  );
};
