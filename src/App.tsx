import { useCallback, useEffect, useRef, useState } from 'react';
import type { PrivatePlayerSecret, PublicRoomState, RoomSettings } from './shared/types';
import {
  getOrCreatePlayerId,
  getSavedActiveRoom,
  getSavedAvatar,
  getSavedName,
  getSocket,
  savePlayerProfile,
  setSavedActiveRoom,
} from './lib/socket';
import {
  isSoundMuted,
  playJoinSound,
  playRevealResultSound,
  playTurnChime,
  setSoundMuted,
} from './lib/sound';
import { LandingView } from './components/LandingView';
import { LobbyView } from './components/LobbyView';
import { GamePlayView } from './components/GamePlayView';

function getRoomCodeFromUrl(): string {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('room') || '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
}

export default function App() {
  const [playerId] = useState(() => getOrCreatePlayerId());
  const [initialRoomCode] = useState(() => getRoomCodeFromUrl());
  const [room, setRoom] = useState<PublicRoomState | null>(null);
  const [secret, setSecret] = useState<PrivatePlayerSecret | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());

  const prevPlayerCountRef = useRef<number>(0);
  const prevPhaseRef = useRef<string | null>(null);
  const prevTurnIdxRef = useRef<number>(-1);
  const pendingCategoryRef = useRef<string | null>(null);

  const syncUrlRoom = useCallback((code: string | null) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (code) {
      url.searchParams.set('room', code);
    } else {
      url.searchParams.delete('room');
    }
    window.history.replaceState({}, '', url.pathname + url.search);
  }, []);

  useEffect(() => {
    const socket = getSocket();

    const attemptAutoReconnect = () => {
      const savedRoom = getSavedActiveRoom();
      const savedName = getSavedName();
      if (!savedRoom || !savedName) return;

      // Only auto-rejoin if URL matches saved room or URL has no conflicting room code
      const urlCode = getRoomCodeFromUrl();
      if (urlCode && urlCode !== savedRoom) return;

      socket.emit(
        'room:join',
        {
          code: savedRoom,
          playerId,
          name: savedName,
          avatarIndex: getSavedAvatar(),
        },
        (res: { ok: boolean; code?: string }) => {
          if (!res?.ok) {
            setSavedActiveRoom(null);
          }
        }
      );
    };

    const handleConnect = () => {
      attemptAutoReconnect();
    };

    const handleRoomState = (nextState: PublicRoomState) => {
      // Apply pending preferred category when host just created a room
      if (pendingCategoryRef.current && nextState.phase === 'LOBBY') {
        const catId = pendingCategoryRef.current;
        pendingCategoryRef.current = null;
        if (catId !== 'all') {
          socket.emit('room:update_settings', { categoryId: catId });
        }
      }

      // Audio cues on real state transitions
      if (
        prevPlayerCountRef.current > 0 &&
        nextState.players.length > prevPlayerCountRef.current
      ) {
        playJoinSound();
      }
      prevPlayerCountRef.current = nextState.players.length;

      if (prevPhaseRef.current !== nextState.phase) {
        if (nextState.phase === 'RESULT' && nextState.lastResult) {
          playRevealResultSound(nextState.lastResult.winner === 'civilians');
        } else if (nextState.phase === 'DISCUSS' || nextState.phase === 'VOTE') {
          playTurnChime();
        }
        prevPhaseRef.current = nextState.phase;
      }

      if (
        nextState.phase === 'DISCUSS' &&
        nextState.currentTurnIndex !== prevTurnIdxRef.current &&
        nextState.turnOrder[nextState.currentTurnIndex] === playerId
      ) {
        playTurnChime();
      }
      prevTurnIdxRef.current = nextState.currentTurnIndex;

      setRoom(nextState);
      setSavedActiveRoom(nextState.code);
      syncUrlRoom(nextState.code);
    };

    const handlePrivateSecret = (nextSecret: PrivatePlayerSecret | null) => {
      setSecret(nextSecret);
    };

    const handleKicked = (payload: { reason?: string }) => {
      setRoom(null);
      setSecret(null);
      setSavedActiveRoom(null);
      syncUrlRoom(null);
      setErrorMessage(payload?.reason || 'You were removed from the room.');
    };

    socket.on('connect', handleConnect);
    socket.on('room:state', handleRoomState);
    socket.on('player:secret', handlePrivateSecret);
    socket.on('room:kicked', handleKicked);

    if (socket.connected) {
      attemptAutoReconnect();
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('room:state', handleRoomState);
      socket.off('player:secret', handlePrivateSecret);
      socket.off('room:kicked', handleKicked);
    };
  }, [playerId, syncUrlRoom]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const handleCreateRoom = (
    name: string,
    avatarIndex: number,
    preferredCategoryId?: string
  ) => {
    setErrorMessage(null);
    setIsSubmitting(true);
    savePlayerProfile(name, avatarIndex);
    pendingCategoryRef.current = preferredCategoryId || null;

    const socket = getSocket();
    socket.emit(
      'room:create',
      { playerId, name, avatarIndex },
      (res: { ok: boolean; code?: string; error?: string }) => {
        setIsSubmitting(false);
        if (!res?.ok) {
          pendingCategoryRef.current = null;
          setErrorMessage(res?.error || 'Could not create room. Please try again.');
        } else if (res.code) {
          setSavedActiveRoom(res.code);
          syncUrlRoom(res.code);
          playJoinSound();
        }
      }
    );
  };

  const handleJoinRoom = (code: string, name: string, avatarIndex: number) => {
    setErrorMessage(null);
    setIsSubmitting(true);
    savePlayerProfile(name, avatarIndex);

    const socket = getSocket();
    socket.emit(
      'room:join',
      { code, playerId, name, avatarIndex },
      (res: { ok: boolean; code?: string; error?: string }) => {
        setIsSubmitting(false);
        if (!res?.ok) {
          setErrorMessage(res?.error || 'Could not join room.');
        } else if (res.code) {
          setSavedActiveRoom(res.code);
          syncUrlRoom(res.code);
          playJoinSound();
        }
      }
    );
  };

  const handleLeaveRoom = () => {
    const socket = getSocket();
    socket.emit('room:leave');
    setRoom(null);
    setSecret(null);
    setSavedActiveRoom(null);
    syncUrlRoom(null);
    prevPlayerCountRef.current = 0;
    prevPhaseRef.current = null;
  };

  const handleUpdateSettings = (partial: Partial<RoomSettings>) => {
    getSocket().emit('room:update_settings', partial);
  };

  const handleKickPlayer = (targetId: string) => {
    getSocket().emit('room:kick_player', targetId);
  };

  const handleStartGame = () => {
    getSocket().emit('game:start');
  };

  const handleReturnLobby = () => {
    getSocket().emit('game:return_lobby');
  };

  const handleConfirmCard = () => {
    getSocket().emit('game:confirm_card');
  };

  const handleStartDiscuss = () => {
    getSocket().emit('game:start_discuss');
  };

  const handleSubmitClue = (text: string) => {
    getSocket().emit('game:submit_clue', text);
  };

  const handleNextSpeaker = () => {
    getSocket().emit('game:next_speaker');
  };

  const handleStartVote = () => {
    getSocket().emit('game:start_vote');
  };

  const handleCastVote = (targetId: string) => {
    getSocket().emit('game:cast_vote', targetId);
  };

  const handleCloseVote = () => {
    getSocket().emit('game:close_vote');
  };

  const handleSubmitImposterGuess = (guess: string) => {
    getSocket().emit('game:imposter_guess', guess);
  };

  const handleSkipImposterGuess = () => {
    getSocket().emit('game:skip_imposter_guess');
  };

  if (!room) {
    return (
      <LandingView
        initialRoomCode={initialRoomCode}
        initialName={getSavedName()}
        initialAvatar={getSavedAvatar()}
        errorMessage={errorMessage}
        isSubmitting={isSubmitting}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        onClearError={() => setErrorMessage(null)}
      />
    );
  }

  if (room.phase === 'LOBBY') {
    return (
      <LobbyView
        room={room}
        currentPlayerId={playerId}
        muted={muted}
        onToggleMute={handleToggleMute}
        onUpdateSettings={handleUpdateSettings}
        onKickPlayer={handleKickPlayer}
        onStartGame={handleStartGame}
        onLeaveRoom={handleLeaveRoom}
      />
    );
  }

  return (
    <GamePlayView
      room={room}
      secret={secret}
      currentPlayerId={playerId}
      muted={muted}
      onToggleMute={handleToggleMute}
      onConfirmCard={handleConfirmCard}
      onStartDiscuss={handleStartDiscuss}
      onSubmitClue={handleSubmitClue}
      onNextSpeaker={handleNextSpeaker}
      onStartVote={handleStartVote}
      onCastVote={handleCastVote}
      onCloseVote={handleCloseVote}
      onSubmitImposterGuess={handleSubmitImposterGuess}
      onSkipImposterGuess={handleSkipImposterGuess}
      onNextRound={handleStartGame}
      onReturnLobby={handleReturnLobby}
      onLeaveRoom={handleLeaveRoom}
    />
  );
}
