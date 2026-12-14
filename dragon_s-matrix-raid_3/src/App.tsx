import React, { useCallback, useEffect, useState } from 'react';
import { ArenaScreen } from './components/ArenaScreen';
import { DeveloperDebugModal } from './components/DeveloperDebugModal';
import { LobbyScreen } from './components/LobbyScreen';
import { OrientationPref, TitleScreen } from './components/TitleScreen';
import { MONSTERS } from './shared/types';
import { getWebSocketUrl, useGameSocket } from './hooks/useGameSocket';
import { useSecretDevTrigger } from './hooks/useSecretDevTrigger';
import { downloadGodotProjectBundle } from './utils/godotExporter';
import { soundFX } from './utils/sound';
import {
  CustomSpritesMap,
  SpriteSlotId,
  loadCustomSprites,
  saveCustomSprites,
} from './utils/spriteStore';

export default function App() {
  const [screen, setScreen] = useState<'title' | 'lobby'>('title');
  const [orientationPref, setOrientationPref] = useState<OrientationPref>('auto');
  const [muted, setMuted] = useState(() => soundFX.isMuted());
  const [customSprites, setCustomSprites] = useState<CustomSpritesMap>(() =>
    loadCustomSprites(),
  );
  const [debugModalOpen, setDebugModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const socket = useGameSocket();

  const openDebugMenu = useCallback(() => {
    setDebugModalOpen(true);
  }, []);

  const { requestMotionPermission } = useSecretDevTrigger(openDebugMenu);

  // Adaptive Chiptune Music State Synchronization
  useEffect(() => {
    const room = socket.room;
    if (!room || room.status === 'LOBBY') {
      soundFX.setIntensity(0);
      soundFX.setMusicTrack('title');
      return;
    }
    const myTeam =
      room.teams.find((t) => t.players.some((p) => p.id === socket.playerId)) ??
      room.teams[0];

    const monsterLow =
      myTeam && myTeam.monsterMaxHp > 0
        ? myTeam.monsterHp / myTeam.monsterMaxHp <= 0.4
        : false;
    const teamDanger =
      myTeam && myTeam.maxHp > 0 && !myTeam.isGhost
        ? myTeam.hp / myTeam.maxHp <= 0.35
        : false;
    const highStreak = (myTeam?.streak ?? 0) >= 3;
    const curMonster = MONSTERS[myTeam?.monsterIndex ?? 0];
    const isFinalBoss = curMonster?.tier === 'Final Boss';
    const isBossFight = curMonster ? curMonster.tier !== 'Base Monster' : false;

    const intensity: 0 | 1 | 2 =
      monsterLow || teamDanger || isFinalBoss
        ? 2
        : highStreak || (myTeam?.encounterIndex ?? 0) >= 1
          ? 1
          : 0;
    soundFX.setIntensity(intensity);

    if (room.status === 'FINISHED' || myTeam?.stage === 'VICTORY') {
      soundFX.setMusicTrack('victory');
    } else if (myTeam?.isGhost) {
      soundFX.setMusicTrack('ghost');
    } else if (isBossFight) {
      soundFX.setMusicTrack('boss');
    } else {
      soundFX.setMusicTrack('battle');
    }
  }, [socket.room, socket.playerId]);

  const handleCycleOrientation = () => {
    soundFX.unlock();
    soundFX.tap();
    setOrientationPref((prev) =>
      prev === 'auto' ? 'portrait' : prev === 'portrait' ? 'landscape' : 'auto',
    );
  };

  const handleToggleMute = () => {
    const next = !muted;
    soundFX.setMuted(next);
    setMuted(next);
    if (!next) {
      soundFX.unlock();
      soundFX.tap();
    }
  };

  const handleUpdateSprite = (slot: SpriteSlotId, dataUrl: string | null) => {
    setCustomSprites((prev) => {
      const next = { ...prev };
      if (dataUrl) {
        next[slot] = dataUrl;
      } else {
        delete next[slot];
      }
      saveCustomSprites(next);
      return next;
    });
  };

  const handleResetSprites = () => {
    setCustomSprites({});
    saveCustomSprites({});
  };

  const handleExportGodot = async () => {
    setIsExporting(true);
    try {
      await downloadGodotProjectBundle(customSprites, getWebSocketUrl());
      soundFX.minerLock();
    } finally {
      setIsExporting(false);
    }
  };

  const renderScreen = () => {
    if (
      socket.room &&
      socket.playerId &&
      (socket.room.status === 'PLAYING' || socket.room.status === 'FINISHED')
    ) {
      return (
        <ArenaScreen
          room={socket.room}
          playerId={socket.playerId}
          customSprites={customSprites}
          orientationPref={orientationPref}
          onCycleOrientation={handleCycleOrientation}
          muted={muted}
          onToggleMute={handleToggleMute}
          onLeaveRoom={() => {
            socket.leaveRoom();
            setScreen('lobby');
          }}
          onChooseMatrix={socket.chooseMatrix}
          onChooseGuide={socket.chooseGuide}
          onSubmitMiner={socket.submitMiner}
          onSubmitEngineer={socket.submitEngineer}
          onSubmitKnight={socket.submitKnight}
          onVoteItem={socket.voteItem}
          onFinalizeVote={socket.finalizeVote}
          onAdvanceStage={socket.advanceStage}
          onRally={socket.rally}
          onBrace={socket.brace}
          onScout={socket.scout}
          onSendEmote={socket.sendEmote}
          onReturnLobby={socket.returnToLobby}
        />
      );
    }

    if (screen === 'lobby' || socket.room) {
      return (
        <LobbyScreen
          connected={socket.connected}
          playerId={socket.playerId}
          room={socket.room}
          errorMessage={socket.errorMessage}
          onClearError={socket.clearError}
          onBackToTitle={() => setScreen('title')}
          onCreateRoom={socket.createRoom}
          onJoinRoom={socket.joinRoom}
          onLeaveRoom={socket.leaveRoom}
          onUpdateSettings={socket.updateSettings}
          onToggleMainScreen={socket.toggleMainScreen}
          onCreateTeam={socket.createTeam}
          onJoinTeam={socket.joinTeam}
          onPickRole={socket.pickRole}
          onStartMatch={socket.startMatch}
          customSprites={customSprites}
        />
      );
    }

    return (
      <TitleScreen
        onEnterLobby={() => {
          soundFX.unlock();
          soundFX.tap();
          void requestMotionPermission();
          setScreen('lobby');
        }}
        orientationPref={orientationPref}
        onCycleOrientation={handleCycleOrientation}
        muted={muted}
        onToggleMute={handleToggleMute}
        customSprites={customSprites}
      />
    );
  };

  const inActiveMatch = Boolean(
    socket.room && socket.room.status === 'PLAYING',
  );

  return (
    <>
      {renderScreen()}

      <DeveloperDebugModal
        open={debugModalOpen}
        onClose={() => setDebugModalOpen(false)}
        customSprites={customSprites}
        onUpdateSprite={handleUpdateSprite}
        onResetSprites={handleResetSprites}
        onExportGodot={() => void handleExportGodot()}
        isExporting={isExporting}
        inActiveMatch={inActiveMatch}
        onSendDebugAction={socket.sendDebugAction}
        debugPeekResult={socket.debugPeekResult}
        onClearDebugPeek={socket.clearDebugPeek}
        encounters={socket.room?.encounters}
      />
    </>
  );
}
