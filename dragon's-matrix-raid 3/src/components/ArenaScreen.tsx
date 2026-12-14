import React, { useEffect, useState } from 'react';
import { ItemId, MatrixSize, PublicRoomState, Role } from '../shared/types';
import { soundFX } from '../utils/sound';
import { SkipRoleGuidesMap } from '../utils/roleGuidePrefs';
import { CustomSpritesMap } from '../utils/spriteStore';
import { CipherDictionaryPanel } from './CipherDictionaryPanel';
import { CombatStage } from './CombatStage';
import { MainScreenView } from './MainScreenView';
import { MatchIntroModal } from './MatchIntroModal';
import { PixelUiIcon } from './PixelUiIcon';
import { OrientationPref } from './TitleScreen';

interface ArenaScreenProps {
  room: PublicRoomState;
  playerId: string;
  customSprites: CustomSpritesMap;
  orientationPref: OrientationPref;
  onCycleOrientation: () => void;
  muted: boolean;
  onToggleMute: () => void;
  musicMuted: boolean;
  onToggleMusicMute: () => void;
  onOpenMusicSettings: () => void;
  skipRoleGuides: SkipRoleGuidesMap;
  onToggleSkipRoleGuide: (role: Role) => void;
  onSetAllSkipRoleGuides: (skip: boolean) => void;
  onLeaveRoom: () => void;
  onChooseMatrix: (size: MatrixSize) => void;
  onChooseGuide: (useGuide: boolean) => void;
  onSubmitMiner: (matrix: number[][], determinant: number) => void;
  onSubmitEngineer: (inverseMatrix: number[][]) => void;
  onSubmitKnight: (letters: string) => void;
  onSelectTarget: (targetIndex: number) => void;
  onVoteItem: (itemId: ItemId) => void;
  onFinalizeVote: () => void;
  onAdvanceStage: () => void;
  onRally: () => void;
  onBrace: () => void;
  onScout: () => void;
  onSendEmote: (text: string) => void;
  onReturnLobby: () => void;
}

export const ArenaScreen: React.FC<ArenaScreenProps> = ({
  room,
  playerId,
  customSprites,
  orientationPref,
  onCycleOrientation,
  muted,
  onToggleMute,
  musicMuted,
  onToggleMusicMute,
  onOpenMusicSettings,
  skipRoleGuides,
  onToggleSkipRoleGuide,
  onSetAllSkipRoleGuides,
  onLeaveRoom,
  onChooseMatrix,
  onChooseGuide,
  onSubmitMiner,
  onSubmitEngineer,
  onSubmitKnight,
  onSelectTarget,
  onVoteItem,
  onFinalizeVote,
  onAdvanceStage,
  onRally,
  onBrace,
  onScout,
  onSendEmote,
  onReturnLobby,
}) => {
  const [autoPortrait, setAutoPortrait] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false,
  );
  const [dictOpen, setDictOpen] = useState(false);
  const [quotesOpen, setQuotesOpen] = useState(false);
  const [dismissedIntroKey, setDismissedIntroKey] = useState<string | null>(null);

  useEffect(() => {
    const onResize = () => {
      setAutoPortrait(window.innerHeight > window.innerWidth);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // MAIN SCREEN MODE (Dedicated Map + Leaderboard Projector View)
  if (room.mainScreenViewerIds.includes(playerId)) {
    return (
      <MainScreenView
        room={room}
        playerId={playerId}
        customSprites={customSprites}
        muted={muted}
        onToggleMute={onToggleMute}
        musicMuted={musicMuted}
        onToggleMusicMute={onToggleMusicMute}
        onOpenMusicSettings={onOpenMusicSettings}
        onLeaveRoom={onLeaveRoom}
        onReturnLobby={onReturnLobby}
      />
    );
  }

  const isPortrait =
    orientationPref === 'portrait'
      ? true
      : orientationPref === 'landscape'
        ? false
        : autoPortrait;

  const isHost = room.hostPlayerId === playerId;
  const myTeam =
    room.teams.find((t) => t.players.some((p) => p.id === playerId)) ??
    room.teams[0];
  const me =
    myTeam?.players.find((p) => p.id === playerId) ??
    myTeam?.players[0];

  if (!myTeam || !me) {
    return (
      <div className="min-h-screen pixel-brick-bg text-white flex flex-col items-center justify-center p-6 gap-4">
        <p className="text-sm text-[#CBD5E1]">Joining match...</p>
        <button
          type="button"
          onClick={onLeaveRoom}
          className="min-h-[44px] px-4 bg-[#262B3D] pixel-btn text-sm cursor-pointer"
        >
          Leave Room
        </button>
      </div>
    );
  }

  const introKey = `${room.code}-${myTeam.id}`;
  const shouldShowIntro =
    room.status === 'PLAYING' &&
    myTeam.encounterIndex === 0 &&
    myTeam.turnNumber === 1 &&
    myTeam.stage === 'CHOOSE_MATRIX' &&
    myTeam.damageDealt === 0 &&
    dismissedIntroKey !== introKey;

  // PLAYERS MODE: Clean Battle Screen + On-Demand Cipher Dictionary Button (No Map/Leaderboard)
  return (
    <div className="min-h-[100dvh] pixel-brick-bg text-[#F3EAD8] flex flex-col">
      <header className="sticky top-0 z-30 h-12 sm:h-14 bg-[#1C202E]/95 border-b-2 border-[#3A415C] px-2.5 sm:px-5 flex items-center justify-between gap-1.5 sm:gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onLeaveRoom();
            }}
            aria-label="Leave room"
            className="min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] bg-[#262B3D] hover:bg-[#323850] pixel-btn flex items-center justify-center cursor-pointer"
          >
            <PixelUiIcon name="arrow-left" className="w-4 h-4 text-amber-400" />
          </button>
          <div className="font-pixel text-xs sm:text-sm text-amber-400 truncate">
            {room.name}
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* On-Demand Quotes Button */}
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              setQuotesOpen(true);
            }}
            className="min-h-[36px] sm:min-h-[40px] px-2 sm:px-3 bg-[#262B3D] hover:bg-[#323850] text-amber-300 font-sans font-bold text-xs sm:text-sm pixel-btn flex items-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <PixelUiIcon name="chat" className="w-3.5 h-3.5" />
            <span>Quotes</span>
          </button>

          {/* On-Demand Cipher Dictionary Button */}
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              setDictOpen(true);
            }}
            className="min-h-[36px] sm:min-h-[40px] px-2 sm:px-3 bg-amber-500 hover:bg-amber-400 text-[#14161F] font-sans font-bold text-xs sm:text-sm pixel-btn-gold flex items-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <PixelUiIcon name="book" className="w-3.5 h-3.5" />
            <span className="sm:hidden">Cipher</span>
            <span className="hidden sm:inline">Cipher Dictionary</span>
          </button>

          <button
            type="button"
            onClick={onCycleOrientation}
            aria-label="Switch Orientation"
            className="min-h-[36px] sm:min-h-[40px] px-2 sm:px-2.5 bg-[#262B3D] hover:bg-[#323850] pixel-btn text-xs sm:text-sm font-sans font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <PixelUiIcon name="device" className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">{isPortrait ? 'Vertical' : 'Horizontal'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenMusicSettings}
            aria-label="Music Settings"
            className="min-h-[36px] sm:min-h-[40px] px-2 bg-[#262B3D] hover:bg-[#323850] pixel-btn text-xs font-sans font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <PixelUiIcon
              name="music"
              className={`w-3.5 h-3.5 ${musicMuted || muted ? 'text-slate-400' : 'text-emerald-400'}`}
            />
            <span className={musicMuted || muted ? 'text-slate-400' : 'text-emerald-300'}>
              {musicMuted ? 'BGM OFF' : 'Music'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] bg-[#262B3D] hover:bg-[#323850] pixel-btn flex items-center justify-center cursor-pointer"
          >
            {muted ? (
              <PixelUiIcon name="volume-off" className="w-4 h-4 text-slate-400" />
            ) : (
              <PixelUiIcon name="volume-on" className="w-4 h-4 text-amber-400" />
            )}
          </button>
        </div>
      </header>

      <main
        className={`flex-1 w-full mx-auto px-2 py-1.5 sm:p-5 ${
          isPortrait ? 'max-w-md' : 'max-w-6xl'
        }`}
      >
        <CombatStage
          room={room}
          team={myTeam}
          me={me}
          isHost={isHost}
          isPortrait={isPortrait}
          customSprites={customSprites}
          skipRoleGuides={skipRoleGuides}
          onToggleSkipRoleGuide={onToggleSkipRoleGuide}
          onSetAllSkipRoleGuides={onSetAllSkipRoleGuides}
          onChooseMatrix={onChooseMatrix}
          onChooseGuide={onChooseGuide}
          onSubmitMiner={onSubmitMiner}
          onSubmitEngineer={onSubmitEngineer}
          onSubmitKnight={onSubmitKnight}
          onSelectTarget={onSelectTarget}
          onVoteItem={onVoteItem}
          onFinalizeVote={onFinalizeVote}
          onAdvanceStage={onAdvanceStage}
          onRally={onRally}
          onBrace={onBrace}
          onScout={onScout}
          onReturnLobby={onReturnLobby}
        />
      </main>

      {/* CINEMATIC MATCH INTRO STORY OVERLAY */}
      {shouldShowIntro && (
        <MatchIntroModal
          roomName={room.name}
          teamName={myTeam.name}
          customSprites={customSprites}
          onComplete={() => setDismissedIntroKey(introKey)}
        />
      )}

      {/* ON-DEMAND BATTLE QUOTES MODAL */}
      {quotesOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Battle Quotes"
        >
          <div className="pixel-panel-gold max-w-lg w-full p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b-2 border-[#2A3045]">
              <div className="flex items-center gap-2">
                <PixelUiIcon name="chat" className="w-4 h-4 text-amber-400" />
                <span className="font-pixel text-sm text-amber-400">
                  Battle Quotes
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  setQuotesOpen(false);
                }}
                aria-label="Close Quotes"
                className="min-h-[40px] min-w-[40px] bg-[#262B3D] hover:bg-[#323850] pixel-btn flex items-center justify-center cursor-pointer"
              >
                <PixelUiIcon name="x" className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#10121A] border-2 border-[#2E354D] p-4 space-y-1.5">
              <div
                className={`text-xs sm:text-sm font-sans font-bold ${
                  myTeam.activeQuote.tone === 'monster'
                    ? 'text-rose-300'
                    : 'text-emerald-300'
                }`}
              >
                {myTeam.activeQuote.speaker}
              </div>
              <p className="text-sm sm:text-base font-sans text-[#F3EAD8] leading-relaxed">
                “{myTeam.activeQuote.text}”
              </p>
            </div>

            {myTeam.stage !== 'VICTORY' && (
              <div className="space-y-2">
                <div className="text-xs font-sans font-semibold text-[#CBD5E1]">
                  Send Party Quote
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {['Focus!', 'Nice math!', 'Hold steady!', 'Strike!'].map((quip) => (
                    <button
                      key={quip}
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        onSendEmote(quip);
                      }}
                      className="min-h-[42px] px-3 bg-[#262B3D] hover:bg-[#323850] pixel-btn text-xs sm:text-sm font-sans font-bold text-[#F3EAD8] cursor-pointer"
                    >
                      {quip}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ON-DEMAND CIPHER DICTIONARY MODAL */}
      {dictOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Matrix Cipher Dictionary"
        >
          <div className="pixel-panel-gold max-w-2xl w-full p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b-2 border-[#2A3045]">
              <span className="font-pixel text-sm text-amber-400">
                Matrix Cipher Dictionary
              </span>
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  setDictOpen(false);
                }}
                aria-label="Close Dictionary"
                className="min-h-[40px] min-w-[40px] bg-[#262B3D] hover:bg-[#323850] pixel-btn flex items-center justify-center cursor-pointer"
              >
                <PixelUiIcon name="x" className="w-4 h-4" />
              </button>
            </div>
            <CipherDictionaryPanel cipherMode={room.cipherMode} />
          </div>
        </div>
      )}
    </div>
  );
};
