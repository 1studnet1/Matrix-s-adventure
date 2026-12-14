import React, { useCallback, useEffect, useState } from 'react';
import { ArenaScreen } from './components/ArenaScreen';
import { DeveloperDebugModal } from './components/DeveloperDebugModal';
import { LobbyScreen } from './components/LobbyScreen';
import { MusicSettingsModal } from './components/MusicSettingsModal';
import { SkinSelectorModal } from './components/SkinSelectorModal';
import { OrientationPref, TitleScreen } from './components/TitleScreen';
import { getWebSocketUrl, useGameSocket } from './hooks/useGameSocket';
import { useSecretDevTrigger } from './hooks/useSecretDevTrigger';
import { downloadGodotProjectBundle } from './utils/godotExporter';
import {
  MusicPacePref,
  MusicTrackPref,
  soundFX,
} from './utils/sound';
import {
  SkipRoleGuidesMap,
  loadSkipRoleGuides,
  saveSkipRoleGuides,
} from './utils/roleGuidePrefs';
import { loadRoleSkins, saveRoleSkins } from './utils/roleSkins';
import { Role, RoleSkinsMap } from './shared/types';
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
  const [musicMuted, setMusicMuted] = useState(() => soundFX.isMusicMuted());
  const [musicVolume, setMusicVolume] = useState(() => soundFX.getMusicVolume());
  const [sfxVolume, setSfxVolume] = useState(() => soundFX.getSfxVolume());
  const [musicPacePref, setMusicPacePref] = useState<MusicPacePref>(() =>
    soundFX.getMusicPacePref(),
  );
  const [musicTrackPref, setMusicTrackPref] = useState<MusicTrackPref>(() =>
    soundFX.getMusicTrackPref(),
  );
  const [musicModalOpen, setMusicModalOpen] = useState(false);
  const [skipRoleGuides, setSkipRoleGuides] = useState<SkipRoleGuidesMap>(() =>
    loadSkipRoleGuides(),
  );
  const [roleSkins, setRoleSkins] = useState<RoleSkinsMap>(() => loadRoleSkins());
  const [skinModalOpen, setSkinModalOpen] = useState(false);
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

  // Adaptive Chiptune Music Pace & Track Synchronization
  useEffect(() => {
    const room = socket.room;
    if (!room || room.status === 'LOBBY') {
      soundFX.setIntensity(0);
      soundFX.setPace('calm');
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

    const activeMonster =
      myTeam?.activeMonsters?.[myTeam.targetMonsterIndex] ?? myTeam?.activeMonsters?.[0];
    const isBossFight =
      activeMonster?.tier === 'Mini Boss' ||
      activeMonster?.tier === 'Final Boss' ||
      (myTeam ? myTeam.encounterIndex >= myTeam.totalEncounters - 1 : false);

    const intensity: 0 | 1 | 2 =
      monsterLow || teamDanger || activeMonster?.tier === 'Final Boss'
        ? 2
        : highStreak || (myTeam?.encounterIndex ?? 0) >= 1
          ? 1
          : 0;
    soundFX.setIntensity(intensity);

    const pace =
      room.status === 'FINISHED' || myTeam?.stage === 'VICTORY'
        ? 'focused'
        : isBossFight || teamDanger
          ? 'intense'
          : myTeam?.stage === 'KNIGHT_DECODE' || (myTeam?.encounterIndex ?? 0) >= 1
            ? 'focused'
            : 'calm';
    soundFX.setPace(pace);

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

  const handleToggleMusicMute = () => {
    const next = !musicMuted;
    soundFX.setMusicMuted(next);
    setMusicMuted(next);
    if (!next && !muted) {
      soundFX.unlock();
      soundFX.tap();
    }
  };

  const handleOpenMusicSettings = useCallback(() => {
    soundFX.unlock();
    soundFX.tap();
    setMusicModalOpen(true);
  }, []);

  const handleChangeMusicVolume = useCallback((val: number) => {
    soundFX.setMusicVolume(val);
    setMusicVolume(soundFX.getMusicVolume());
  }, []);

  const handleChangeSfxVolume = useCallback((val: number) => {
    soundFX.setSfxVolume(val);
    setSfxVolume(soundFX.getSfxVolume());
  }, []);

  const handleChangeMusicPacePref = useCallback((pref: MusicPacePref) => {
    soundFX.setMusicPacePref(pref);
    setMusicPacePref(pref);
  }, []);

  const handleChangeMusicTrackPref = useCallback((pref: MusicTrackPref) => {
    soundFX.setMusicTrackPref(pref);
    setMusicTrackPref(pref);
  }, []);

  const handleResetAudioDefaults = useCallback(() => {
    soundFX.setMuted(false);
    soundFX.setMusicMuted(false);
    soundFX.setMusicVolume(0.24);
    soundFX.setSfxVolume(1);
    soundFX.setMusicPacePref('auto');
    soundFX.setMusicTrackPref('auto');
    setMuted(false);
    setMusicMuted(false);
    setMusicVolume(0.24);
    setSfxVolume(1);
    setMusicPacePref('auto');
    setMusicTrackPref('auto');
    soundFX.unlock();
  }, []);

  const handleToggleSkipRoleGuide = useCallback((role: Role) => {
    setSkipRoleGuides((prev) => {
      const next = { ...prev, [role]: !prev[role] };
      saveSkipRoleGuides(next);
      return next;
    });
  }, []);

  const handleSetAllSkipRoleGuides = useCallback((skip: boolean) => {
    const next: SkipRoleGuidesMap = {
      MINER: skip,
      ENGINEER: skip,
      KNIGHT: skip,
    };
    saveSkipRoleGuides(next);
    setSkipRoleGuides(next);
  }, []);

  const handleSelectSkin = useCallback(
    (role: Role, skinId: string) => {
      setRoleSkins((prev) => {
        const next = { ...prev, [role]: skinId };
        saveRoleSkins(next);
        if (socket.room) {
          socket.updateSkins(next);
        }
        return next;
      });
    },
    [socket],
  );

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
          musicMuted={musicMuted}
          onToggleMusicMute={handleToggleMusicMute}
          onOpenMusicSettings={handleOpenMusicSettings}
          skipRoleGuides={skipRoleGuides}
          onToggleSkipRoleGuide={handleToggleSkipRoleGuide}
          onSetAllSkipRoleGuides={handleSetAllSkipRoleGuides}
          onLeaveRoom={() => {
            socket.leaveRoom();
            setScreen('lobby');
          }}
          onChooseMatrix={socket.chooseMatrix}
          onChooseGuide={socket.chooseGuide}
          onSubmitMiner={socket.submitMiner}
          onSubmitEngineer={socket.submitEngineer}
          onSubmitKnight={socket.submitKnight}
          onSelectTarget={socket.selectTarget}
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
          onCreateRoom={(
            pName,
            rName,
            vis,
            cipher,
            mode,
            bots,
            relics,
            asMain,
            mCount,
            sHp,
            tEnabled,
            m2x2Limit,
          ) =>
            socket.createRoom(
              pName,
              rName,
              vis,
              cipher,
              mode,
              bots,
              relics,
              asMain,
              mCount,
              sHp,
              tEnabled,
              roleSkins,
              m2x2Limit,
            )
          }
          onJoinRoom={(code, pName, asMain) =>
            socket.joinRoom(code, pName, asMain, roleSkins)
          }
          onLeaveRoom={socket.leaveRoom}
          onUpdateSettings={socket.updateSettings}
          onToggleMainScreen={socket.toggleMainScreen}
          onCreateTeam={socket.createTeam}
          onJoinTeam={socket.joinTeam}
          onPickRole={socket.pickRole}
          onStartMatch={socket.startMatch}
          customSprites={customSprites}
          roleSkins={roleSkins}
          onOpenSkins={() => setSkinModalOpen(true)}
          onOpenMusicSettings={handleOpenMusicSettings}
          musicMuted={musicMuted}
          muted={muted}
          skipRoleGuides={skipRoleGuides}
          onToggleSkipRoleGuide={handleToggleSkipRoleGuide}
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
        onOpenSkins={() => {
          soundFX.unlock();
          soundFX.tap();
          setSkinModalOpen(true);
        }}
        onOpenMusicSettings={handleOpenMusicSettings}
        orientationPref={orientationPref}
        onCycleOrientation={handleCycleOrientation}
        muted={muted}
        onToggleMute={handleToggleMute}
        musicMuted={musicMuted}
        onToggleMusicMute={handleToggleMusicMute}
        customSprites={customSprites}
        roleSkins={roleSkins}
      />
    );
  };

  const inActiveMatch = Boolean(
    socket.room && socket.room.status === 'PLAYING',
  );

  return (
    <>
      {renderScreen()}

      <MusicSettingsModal
        open={musicModalOpen}
        onClose={() => setMusicModalOpen(false)}
        muted={muted}
        onToggleMute={handleToggleMute}
        musicMuted={musicMuted}
        onToggleMusicMute={handleToggleMusicMute}
        musicVolume={musicVolume}
        onChangeMusicVolume={handleChangeMusicVolume}
        sfxVolume={sfxVolume}
        onChangeSfxVolume={handleChangeSfxVolume}
        musicPacePref={musicPacePref}
        onChangeMusicPacePref={handleChangeMusicPacePref}
        musicTrackPref={musicTrackPref}
        onChangeMusicTrackPref={handleChangeMusicTrackPref}
        onResetDefaults={handleResetAudioDefaults}
      />

      <SkinSelectorModal
        open={skinModalOpen}
        onClose={() => setSkinModalOpen(false)}
        roleSkins={roleSkins}
        onSelectSkin={handleSelectSkin}
        customSprites={customSprites}
        onUpdateSprite={handleUpdateSprite}
      />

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
      />
    </>
  );
}
