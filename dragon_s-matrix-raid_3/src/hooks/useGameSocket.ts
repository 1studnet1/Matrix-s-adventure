import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CipherMode,
  ItemId,
  MatrixSize,
  PublicRoomState,
  Role,
  RoomVisibility,
  TeamSizeMode,
} from '../shared/types';

export function getWebSocketUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

export function useGameSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [room, setRoom] = useState<PublicRoomState | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [debugPeekResult, setDebugPeekResult] = useState<Record<string, unknown> | null>(null);

  const lastSessionRef = useRef<{
    code: string;
    playerId: string;
    playerName: string;
  } | null>(null);

  const connect = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const ws = new WebSocket(getWebSocketUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      if (lastSessionRef.current) {
        ws.send(
          JSON.stringify({
            type: 'room:join',
            code: lastSessionRef.current.code,
            playerId: lastSessionRef.current.playerId,
            playerName: lastSessionRef.current.playerName,
          }),
        );
      }
    };

    ws.onmessage = (evt) => {
      try {
        const data = JSON.parse(evt.data);
        if (data.type === 'room:joined') {
          setPlayerId(data.playerId);
          setRoom(data.room);
          setErrorMessage(null);
          const me = [
            ...(data.room.unassignedPlayers || []),
            ...(data.room.teams || []).flatMap(
              (t: { players: Array<{ id: string; name: string }> }) => t.players,
            ),
          ].find((p: { id: string }) => p.id === data.playerId);
          lastSessionRef.current = {
            code: data.room.code,
            playerId: data.playerId,
            playerName: me?.name || 'Raider',
          };
        } else if (data.type === 'room:state') {
          setRoom(data.room);
        } else if (data.type === 'dev:peek_result') {
          setDebugPeekResult(data.data || null);
        } else if (data.type === 'error') {
          setErrorMessage(data.message || 'Action rejected.');
        }
      } catch {
        // ignore
      }
    };

    ws.onclose = () => {
      setConnected(false);
      setTimeout(() => {
        connect();
      }, 1600);
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [connect]);

  const send = useCallback((payload: Record<string, unknown>) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      setErrorMessage('Reconnecting to game server...');
      return;
    }
    setErrorMessage(null);
    wsRef.current.send(JSON.stringify(payload));
  }, []);

  const createRoom = useCallback(
    (
      playerName: string,
      roomName: string,
      visibility: RoomVisibility,
      cipherMode: CipherMode,
      teamSizeMode: TeamSizeMode,
      botsEnabled: boolean,
      relicsEnabled: boolean,
      asMainScreen: boolean,
      matchLength?: number,
    ) => {
      send({
        type: 'room:create',
        playerName,
        roomName,
        visibility,
        cipherMode,
        teamSizeMode,
        botsEnabled,
        relicsEnabled,
        asMainScreen,
        matchLength,
      });
    },
    [send],
  );

  const joinRoom = useCallback(
    (code: string, playerName: string, asMainScreen = false) => {
      send({
        type: 'room:join',
        code: code.trim().toUpperCase(),
        playerName,
        asMainScreen,
      });
    },
    [send],
  );

  const leaveRoom = useCallback(() => {
    lastSessionRef.current = null;
    setRoom(null);
    setPlayerId(null);
    setErrorMessage(null);
    setDebugPeekResult(null);
    if (wsRef.current) {
      wsRef.current.close();
    }
  }, []);

  const updateSettings = useCallback(
    (
      visibility: RoomVisibility,
      cipherMode: CipherMode,
      teamSizeMode: TeamSizeMode,
      botsEnabled: boolean,
      relicsEnabled: boolean,
      matchLength?: number,
    ) => {
      send({
        type: 'lobby:update_settings',
        visibility,
        cipherMode,
        teamSizeMode,
        botsEnabled,
        relicsEnabled,
        matchLength,
      });
    },
    [send],
  );

  const toggleMainScreen = useCallback(() => {
    send({ type: 'lobby:toggle_main_screen' });
  }, [send]);

  const createTeam = useCallback(
    (teamName: string) => {
      send({ type: 'lobby:create_team', teamName });
    },
    [send],
  );

  const joinTeam = useCallback(
    (teamId: string) => {
      send({ type: 'lobby:join_team', teamId });
    },
    [send],
  );

  const pickRole = useCallback(
    (role: Role) => {
      send({ type: 'lobby:pick_role', role });
    },
    [send],
  );

  const startMatch = useCallback(() => {
    send({ type: 'lobby:start_match' });
  }, [send]);

  const returnToLobby = useCallback(() => {
    send({ type: 'room:return_lobby' });
  }, [send]);

  const chooseMatrix = useCallback(
    (size: MatrixSize) => {
      send({ type: 'game:choose_matrix', size });
    },
    [send],
  );

  const chooseGuide = useCallback(
    (useGuide: boolean) => {
      send({ type: 'game:choose_guide', useGuide });
    },
    [send],
  );

  const submitMiner = useCallback(
    (matrix: number[][], determinant: number) => {
      send({ type: 'game:submit_miner', matrix, determinant });
    },
    [send],
  );

  const submitEngineer = useCallback(
    (inverseMatrix: number[][]) => {
      send({ type: 'game:submit_engineer', inverseMatrix });
    },
    [send],
  );

  const submitKnight = useCallback(
    (letters: string) => {
      send({ type: 'game:submit_knight', letters });
    },
    [send],
  );

  const voteItem = useCallback(
    (itemId: ItemId) => {
      send({ type: 'game:vote_item', itemId });
    },
    [send],
  );

  const finalizeVote = useCallback(() => {
    send({ type: 'game:finalize_vote' });
  }, [send]);

  const advanceStage = useCallback(() => {
    send({ type: 'game:advance_stage' });
  }, [send]);

  const rally = useCallback(() => {
    send({ type: 'game:rally' });
  }, [send]);

  const brace = useCallback(() => {
    send({ type: 'game:brace' });
  }, [send]);

  const scout = useCallback(() => {
    send({ type: 'game:scout' });
  }, [send]);

  const sendEmote = useCallback(
    (text: string) => {
      send({ type: 'game:emote', text });
    },
    [send],
  );

  const sendDebugAction = useCallback(
    (token: string, action: string, extra?: Record<string, unknown>) => {
      send({ type: 'dev:debug_action', token, action, ...extra });
    },
    [send],
  );

  return {
    connected,
    playerId,
    room,
    errorMessage,
    debugPeekResult,
    clearDebugPeek: () => setDebugPeekResult(null),
    clearError: () => setErrorMessage(null),
    createRoom,
    joinRoom,
    leaveRoom,
    updateSettings,
    toggleMainScreen,
    createTeam,
    joinTeam,
    pickRole,
    startMatch,
    returnToLobby,
    chooseMatrix,
    chooseGuide,
    submitMiner,
    submitEngineer,
    submitKnight,
    voteItem,
    finalizeVote,
    advanceStage,
    rally,
    brace,
    scout,
    sendEmote,
    sendDebugAction,
  };
}
