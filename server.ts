import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server as SocketIOServer } from 'socket.io';
import type { Socket } from 'socket.io';
import type {
  ClueEntry,
  GamePhase,
  Player,
  PrivatePlayerSecret,
  PublicRoomState,
  RoomSettings,
  RoundResult,
  VoteTally,
} from './src/shared/types.ts';
import { pickRandomWord } from './src/shared/wordPacks.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Unambiguous uppercase letters for easy reading across a room
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

interface InternalPlayer extends Player {
  socketId: string | null;
  disconnectedAt: number | null;
}

interface InternalRoom {
  code: string;
  phase: GamePhase;
  roundNumber: number;
  players: Map<string, InternalPlayer>;
  settings: RoomSettings;
  activePlayerIds: string[];
  turnOrder: string[];
  currentTurnIndex: number;
  clues: ClueEntry[];
  votes: Map<string, string>; // voterId -> targetId
  secretWord: string | null;
  secretCategory: string | null;
  imposterIds: Set<string>;
  caughtImposterId: string | null;
  imposterGuessDraft: string | null;
  phaseEndsAt: number | null;
  phaseTimer: ReturnType<typeof setTimeout> | null;
  lastResult: RoundResult | null;
  usedWords: Set<string>;
  lastActivity: number;
}

const rooms = new Map<string, InternalRoom>();
const socketToMember = new Map<string, { roomCode: string; playerId: string }>();

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 100; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function normalizeWord(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ');
}

function isGuessMatch(guess: string, secret: string): boolean {
  const g = normalizeWord(guess);
  const s = normalizeWord(secret);
  if (!g || !s) return false;
  if (g === s) return true;
  // Allow simple plural / trailing s match
  if (g + 's' === s || s + 's' === g) return true;
  if (g + 'es' === s || s + 'es' === g) return true;
  return false;
}

function sanitizeName(raw: string): string {
  const trimmed = String(raw || '').trim().replace(/\s+/g, ' ');
  return trimmed.slice(0, 20);
}

function clearRoomTimer(room: InternalRoom) {
  if (room.phaseTimer) {
    clearTimeout(room.phaseTimer);
    room.phaseTimer = null;
  }
  room.phaseEndsAt = null;
}

function toPublicState(room: InternalRoom): PublicRoomState {
  const players: Player[] = Array.from(room.players.values()).map((p) => ({
    id: p.id,
    name: p.name,
    avatarIndex: p.avatarIndex,
    isHost: p.isHost,
    connected: p.connected,
    score: p.score,
    isSpectator: p.isSpectator,
    hasSeenCard: p.hasSeenCard,
    hasVoted: room.votes.has(p.id),
  }));

  return {
    code: room.code,
    phase: room.phase,
    roundNumber: room.roundNumber,
    players,
    settings: { ...room.settings },
    activePlayerIds: [...room.activePlayerIds],
    turnOrder: [...room.turnOrder],
    currentTurnIndex: room.currentTurnIndex,
    clues: [...room.clues],
    phaseEndsAt: room.phaseEndsAt,
    caughtImposterId: room.caughtImposterId,
    imposterGuessDraft: room.imposterGuessDraft,
    lastResult: room.lastResult,
    usedWordCount: room.usedWords.size,
  };
}

function buildSecretForPlayer(
  room: InternalRoom,
  playerId: string
): PrivatePlayerSecret | null {
  if (room.phase === 'LOBBY' || !room.secretWord) return null;
  const player = room.players.get(playerId);
  if (!player) return null;

  if (player.isSpectator || !room.activePlayerIds.includes(playerId)) {
    return {
      roundNumber: room.roundNumber,
      role: 'spectator',
      word: null,
      categoryName: room.secretCategory,
      fellowImposters: [],
    };
  }

  const isImposter = room.imposterIds.has(playerId);
  if (isImposter) {
    const fellowImposters = Array.from(room.imposterIds)
      .filter((id) => id !== playerId)
      .map((id) => room.players.get(id)?.name || 'Unknown');

    return {
      roundNumber: room.roundNumber,
      role: 'imposter',
      word: null,
      categoryName: room.settings.imposterGetsCategory ? room.secretCategory : null,
      fellowImposters,
    };
  }

  return {
    roundNumber: room.roundNumber,
    role: 'civilian',
    word: room.secretWord,
    categoryName: room.secretCategory,
    fellowImposters: [],
  };
}

function ensureHostExists(room: InternalRoom) {
  const all = Array.from(room.players.values());
  if (all.length === 0) return;

  const currentHost = all.find((p) => p.isHost && p.connected);
  if (currentHost) return;

  // Transfer host to first connected player if host disconnected
  const nextConnected = all.find((p) => p.connected);
  if (nextConnected) {
    for (const p of all) p.isHost = false;
    nextConnected.isHost = true;
  }
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);

  const io = new SocketIOServer(httpServer, {
    cors: { origin: '*' },
    pingTimeout: 30000,
    pingInterval: 10000,
  });

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  app.get('/api/rooms/:code/exists', (req, res) => {
    const code = String(req.params.code || '').toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) {
      res.json({ exists: false });
      return;
    }
    res.json({
      exists: true,
      phase: room.phase,
      playerCount: room.players.size,
    });
  });

  function broadcastRoom(room: InternalRoom) {
    room.lastActivity = Date.now();
    io.to(room.code).emit('room:state', toPublicState(room));
  }

  function sendPrivateSecretToPlayer(room: InternalRoom, player: InternalPlayer) {
    if (!player.socketId) return;
    const secret = buildSecretForPlayer(room, player.id);
    io.to(player.socketId).emit('player:secret', secret);
  }

  function sendAllPrivateSecrets(room: InternalRoom) {
    for (const player of room.players.values()) {
      sendPrivateSecretToPlayer(room, player);
    }
  }

  function transitionToDiscuss(room: InternalRoom) {
    clearRoomTimer(room);
    room.phase = 'DISCUSS';
    room.currentTurnIndex = 0;
    room.clues = [];

    if (room.settings.discussionSeconds > 0) {
      const durationMs = room.settings.discussionSeconds * 1000;
      room.phaseEndsAt = Date.now() + durationMs;
      room.phaseTimer = setTimeout(() => {
        if (room.phase === 'DISCUSS') {
          transitionToVote(room);
        }
      }, durationMs);
    }

    broadcastRoom(room);
  }

  function transitionToVote(room: InternalRoom) {
    clearRoomTimer(room);
    room.phase = 'VOTE';
    room.votes.clear();
    broadcastRoom(room);
  }

  function finalizeRound(
    room: InternalRoom,
    accusedId: string | null,
    wasTie: boolean,
    imposterGuess: string | null,
    imposterGuessedCorrectly: boolean
  ) {
    clearRoomTimer(room);
    room.phase = 'RESULT';

    const tallyMap = new Map<string, string[]>();
    for (const [voterId, targetId] of room.votes.entries()) {
      const list = tallyMap.get(targetId) || [];
      list.push(voterId);
      tallyMap.set(targetId, list);
    }

    const tallies: VoteTally[] = Array.from(tallyMap.entries())
      .map(([targetId, voterIds]) => ({
        targetId,
        voterIds,
        count: voterIds.length,
      }))
      .sort((a, b) => b.count - a.count);

    const imposterIds = Array.from(room.imposterIds);
    const imposterCaught = Boolean(accusedId && room.imposterIds.has(accusedId));

    let winner: 'civilians' | 'imposter';
    let reason: string;

    if (wasTie || !accusedId) {
      winner = 'imposter';
      reason = 'The vote ended in a tie — the Imposter slipped away.';
    } else if (!imposterCaught) {
      const accusedName = room.players.get(accusedId)?.name || 'An innocent player';
      winner = 'imposter';
      reason = `${accusedName} was voted out, but they were innocent.`;
    } else if (imposterGuessedCorrectly) {
      winner = 'imposter';
      reason = 'The Imposter was caught, but guessed the secret word to steal the round.';
    } else {
      winner = 'civilians';
      reason = imposterGuess
        ? `The Imposter was caught and missed the word guess ("${imposterGuess}").`
        : 'The table unmasked the Imposter.';
    }

    const scoreDeltas: Record<string, number> = {};
    for (const pid of room.activePlayerIds) {
      const player = room.players.get(pid);
      if (!player) continue;
      const isImp = room.imposterIds.has(pid);
      let delta = 0;

      if (winner === 'civilians' && !isImp) {
        delta = 1;
        const voteTarget = room.votes.get(pid);
        if (voteTarget && room.imposterIds.has(voteTarget)) {
          delta += 1; // Bonus point for voting accurately
        }
      } else if (winner === 'imposter' && isImp) {
        delta = 2;
      }

      player.score += delta;
      scoreDeltas[pid] = delta;
    }

    const votesRecord: Record<string, string> = {};
    for (const [k, v] of room.votes.entries()) {
      votesRecord[k] = v;
    }

    room.lastResult = {
      roundNumber: room.roundNumber,
      secretWord: room.secretWord || '',
      categoryName: room.secretCategory || '',
      imposterIds,
      accusedId,
      wasTie,
      imposterCaught,
      imposterGuess,
      imposterGuessedCorrectly,
      winner,
      reason,
      votes: votesRecord,
      tallies,
      scoreDeltas,
    };

    room.caughtImposterId = null;
    room.imposterGuessDraft = null;
    broadcastRoom(room);
  }

  function tallyAndResolveVotes(room: InternalRoom) {
    const counts = new Map<string, number>();
    for (const targetId of room.votes.values()) {
      counts.set(targetId, (counts.get(targetId) || 0) + 1);
    }

    let highest = 0;
    let leaders: string[] = [];
    for (const [targetId, count] of counts.entries()) {
      if (count > highest) {
        highest = count;
        leaders = [targetId];
      } else if (count === highest) {
        leaders.push(targetId);
      }
    }

    const wasTie = leaders.length !== 1 || highest === 0;
    const accusedId = wasTie ? null : leaders[0];
    const imposterCaught = Boolean(accusedId && room.imposterIds.has(accusedId));

    if (imposterCaught && accusedId && room.settings.allowImposterGuess) {
      clearRoomTimer(room);
      room.phase = 'IMPOSTER_GUESS';
      room.caughtImposterId = accusedId;
      room.imposterGuessDraft = null;
      const guessWindowMs = 35 * 1000;
      room.phaseEndsAt = Date.now() + guessWindowMs;
      room.phaseTimer = setTimeout(() => {
        if (room.phase === 'IMPOSTER_GUESS') {
          finalizeRound(room, accusedId, false, null, false);
        }
      }, guessWindowMs);
      broadcastRoom(room);
      return;
    }

    finalizeRound(room, accusedId, wasTie, null, false);
  }

  function startNewRound(room: InternalRoom) {
    clearRoomTimer(room);

    // Promote any connected spectators to active players for the new round
    const eligiblePlayers = Array.from(room.players.values()).filter((p) => p.connected);
    if (eligiblePlayers.length < 3) return;

    for (const p of room.players.values()) {
      p.isSpectator = !p.connected;
      p.hasSeenCard = false;
    }

    const activeIds = eligiblePlayers.map((p) => p.id);
    const maxImposters = Math.max(1, Math.min(2, Math.floor((activeIds.length - 1) / 2)));
    const imposterCount = Math.min(room.settings.imposterCount, maxImposters);

    const picked = pickRandomWord(
      room.settings.categoryId,
      room.settings.customWords,
      room.usedWords
    );
    if (picked.resetUsed) {
      room.usedWords.clear();
    }
    room.usedWords.add(picked.word.toLowerCase());

    const shuffledForRole = shuffleArray(activeIds);
    const chosenImposters = new Set(shuffledForRole.slice(0, imposterCount));

    room.roundNumber += 1;
    room.phase = 'REVEAL';
    room.activePlayerIds = activeIds;
    room.turnOrder = shuffleArray(activeIds);
    room.currentTurnIndex = 0;
    room.clues = [];
    room.votes.clear();
    room.secretWord = picked.word;
    room.secretCategory = picked.categoryName;
    room.imposterIds = chosenImposters;
    room.caughtImposterId = null;
    room.imposterGuessDraft = null;
    room.lastResult = null;

    broadcastRoom(room);
    sendAllPrivateSecrets(room);
  }

  function leaveCurrentRoom(socket: Socket, explicitLeave: boolean) {
    const membership = socketToMember.get(socket.id);
    if (!membership) return;
    socketToMember.delete(socket.id);

    const room = rooms.get(membership.roomCode);
    if (!room) return;

    const player = room.players.get(membership.playerId);
    if (!player) return;

    // Ignore stale socket disconnect if player already reconnected on another socket
    if (player.socketId && player.socketId !== socket.id) return;

    socket.leave(room.code);

    if (explicitLeave) {
      room.players.delete(player.id);
      room.votes.delete(player.id);
      room.activePlayerIds = room.activePlayerIds.filter((id) => id !== player.id);
      room.turnOrder = room.turnOrder.filter((id) => id !== player.id);
    } else {
      player.connected = false;
      player.socketId = null;
      player.disconnectedAt = Date.now();
    }

    if (room.players.size === 0) {
      clearRoomTimer(room);
      rooms.delete(room.code);
      return;
    }

    ensureHostExists(room);

    // If during vote all remaining connected active players have voted, check resolution
    if (room.phase === 'VOTE') {
      const connectedActive = room.activePlayerIds.filter(
        (id) => room.players.get(id)?.connected
      );
      if (
        connectedActive.length > 0 &&
        connectedActive.every((id) => room.votes.has(id))
      ) {
        tallyAndResolveVotes(room);
        return;
      }
    }

    broadcastRoom(room);
  }

  io.on('connection', (socket) => {
    socket.on(
      'room:create',
      (
        payload: { playerId: string; name: string; avatarIndex?: number },
        ack?: (res: { ok: boolean; code?: string; error?: string }) => void
      ) => {
        const name = sanitizeName(payload?.name);
        const playerId = String(payload?.playerId || '').trim();
        if (!name || name.length < 1) {
          ack?.({ ok: false, error: 'Please enter your name.' });
          return;
        }
        if (!playerId) {
          ack?.({ ok: false, error: 'Missing player session.' });
          return;
        }

        leaveCurrentRoom(socket, true);

        const code = generateRoomCode();
        const hostPlayer: InternalPlayer = {
          id: playerId,
          name,
          avatarIndex: Number(payload?.avatarIndex || 0) % 8,
          isHost: true,
          connected: true,
          score: 0,
          isSpectator: false,
          hasSeenCard: false,
          hasVoted: false,
          socketId: socket.id,
          disconnectedAt: null,
        };

        const room: InternalRoom = {
          code,
          phase: 'LOBBY',
          roundNumber: 0,
          players: new Map([[playerId, hostPlayer]]),
          settings: {
            categoryId: 'all',
            customWords: [],
            imposterCount: 1,
            imposterGetsCategory: true,
            discussionSeconds: 180,
            allowImposterGuess: true,
          },
          activePlayerIds: [],
          turnOrder: [],
          currentTurnIndex: 0,
          clues: [],
          votes: new Map(),
          secretWord: null,
          secretCategory: null,
          imposterIds: new Set(),
          caughtImposterId: null,
          imposterGuessDraft: null,
          phaseEndsAt: null,
          phaseTimer: null,
          lastResult: null,
          usedWords: new Set(),
          lastActivity: Date.now(),
        };

        rooms.set(code, room);
        socketToMember.set(socket.id, { roomCode: code, playerId });
        socket.join(code);

        ack?.({ ok: true, code });
        broadcastRoom(room);
      }
    );

    socket.on(
      'room:join',
      (
        payload: {
          code: string;
          playerId: string;
          name: string;
          avatarIndex?: number;
        },
        ack?: (res: { ok: boolean; code?: string; error?: string }) => void
      ) => {
        const code = String(payload?.code || '').toUpperCase().trim();
        const name = sanitizeName(payload?.name);
        const playerId = String(payload?.playerId || '').trim();

        const room = rooms.get(code);
        if (!room) {
          ack?.({ ok: false, error: `Room "${code}" was not found.` });
          return;
        }

        const existing = room.players.get(playerId);
        if (existing) {
          // Seamless reconnect
          existing.socketId = socket.id;
          existing.connected = true;
          existing.disconnectedAt = null;
          if (name) existing.name = name;
          if (typeof payload?.avatarIndex === 'number') {
            existing.avatarIndex = payload.avatarIndex % 8;
          }

          socketToMember.set(socket.id, { roomCode: code, playerId });
          socket.join(code);
          ensureHostExists(room);
          ack?.({ ok: true, code });
          broadcastRoom(room);
          sendPrivateSecretToPlayer(room, existing);
          return;
        }

        if (!name || name.length < 1) {
          ack?.({ ok: false, error: 'Please enter your name.' });
          return;
        }

        if (room.players.size >= 16) {
          ack?.({ ok: false, error: 'This room is full (max 16 players).' });
          return;
        }

        // Prevent duplicate nicknames (case-insensitive)
        const nameTaken = Array.from(room.players.values()).some(
          (p) => p.name.toLowerCase() === name.toLowerCase() && p.id !== playerId
        );
        if (nameTaken) {
          ack?.({ ok: false, error: `"${name}" is already taken in this room.` });
          return;
        }

        leaveCurrentRoom(socket, true);

        const isMidGame = room.phase !== 'LOBBY' && room.phase !== 'RESULT';
        const newPlayer: InternalPlayer = {
          id: playerId,
          name,
          avatarIndex: Number(payload?.avatarIndex || 0) % 8,
          isHost: room.players.size === 0,
          connected: true,
          score: 0,
          isSpectator: isMidGame,
          hasSeenCard: false,
          hasVoted: false,
          socketId: socket.id,
          disconnectedAt: null,
        };

        room.players.set(playerId, newPlayer);
        socketToMember.set(socket.id, { roomCode: code, playerId });
        socket.join(code);
        ensureHostExists(room);

        ack?.({ ok: true, code });
        broadcastRoom(room);
        sendPrivateSecretToPlayer(room, newPlayer);
      }
    );

    socket.on('room:leave', () => {
      leaveCurrentRoom(socket, true);
    });

    socket.on('room:update_settings', (partial: Partial<RoomSettings>) => {
      const m = socketToMember.get(socket.id);
      if (!m) return;
      const room = rooms.get(m.roomCode);
      if (!room) return;
      const player = room.players.get(m.playerId);
      if (!player?.isHost) return;

      if (typeof partial.categoryId === 'string') {
        room.settings.categoryId = partial.categoryId;
      }
      if (Array.isArray(partial.customWords)) {
        room.settings.customWords = partial.customWords
          .map((w) => String(w).trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 100);
      }
      if (typeof partial.imposterCount === 'number') {
        room.settings.imposterCount = Math.max(1, Math.min(2, Math.floor(partial.imposterCount)));
      }
      if (typeof partial.imposterGetsCategory === 'boolean') {
        room.settings.imposterGetsCategory = partial.imposterGetsCategory;
      }
      if (typeof partial.discussionSeconds === 'number') {
        const allowed = [0, 120, 180, 300];
        room.settings.discussionSeconds = allowed.includes(partial.discussionSeconds)
          ? partial.discussionSeconds
          : 180;
      }
      if (typeof partial.allowImposterGuess === 'boolean') {
        room.settings.allowImposterGuess = partial.allowImposterGuess;
      }

      broadcastRoom(room);
    });

    socket.on('room:kick_player', (targetPlayerId: string) => {
      const m = socketToMember.get(socket.id);
      if (!m) return;
      const room = rooms.get(m.roomCode);
      if (!room) return;
      const host = room.players.get(m.playerId);
      if (!host?.isHost || targetPlayerId === host.id) return;

      const target = room.players.get(targetPlayerId);
      if (!target) return;

      if (target.socketId) {
        io.to(target.socketId).emit('room:kicked', {
          reason: 'You were removed from the room by the host.',
        });
        const targetSocket = io.sockets.sockets.get(target.socketId);
        targetSocket?.leave(room.code);
        socketToMember.delete(target.socketId);
      }

      room.players.delete(targetPlayerId);
      room.activePlayerIds = room.activePlayerIds.filter((id) => id !== targetPlayerId);
      room.turnOrder = room.turnOrder.filter((id) => id !== targetPlayerId);
      room.votes.delete(targetPlayerId);
      broadcastRoom(room);
    });

    socket.on('game:start', () => {
      const m = socketToMember.get(socket.id);
      if (!m) return;
      const room = rooms.get(m.roomCode);
      if (!room) return;
      const host = room.players.get(m.playerId);
      if (!host?.isHost) return;

      startNewRound(room);
    });

    socket.on('game:return_lobby', () => {
      const m = socketToMember.get(socket.id);
      if (!m) return;
      const room = rooms.get(m.roomCode);
      if (!room) return;
      const host = room.players.get(m.playerId);
      if (!host?.isHost) return;

      clearRoomTimer(room);
      room.phase = 'LOBBY';
      room.secretWord = null;
      room.secretCategory = null;
      room.imposterIds.clear();
      room.votes.clear();
      room.clues = [];
      room.caughtImposterId = null;
      room.imposterGuessDraft = null;
      for (const p of room.players.values()) {
        p.isSpectator = false;
        p.hasSeenCard = false;
      }

      broadcastRoom(room);
      sendAllPrivateSecrets(room);
    });

    socket.on('game:confirm_card', () => {
      const m = socketToMember.get(socket.id);
      if (!m) return;
      const room = rooms.get(m.roomCode);
      if (!room || room.phase !== 'REVEAL') return;

      const player = room.players.get(m.playerId);
      if (!player || player.isSpectator) return;

      player.hasSeenCard = true;

      const connectedActive = room.activePlayerIds.filter(
        (id) => room.players.get(id)?.connected
      );
      const everyoneReady =
        connectedActive.length > 0 &&
        connectedActive.every((id) => room.players.get(id)?.hasSeenCard);

      if (everyoneReady) {
        transitionToDiscuss(room);
      } else {
        broadcastRoom(room);
      }
    });

    socket.on('game:start_discuss', () => {
      const m = socketToMember.get(socket.id);
      if (!m) return;
      const room = rooms.get(m.roomCode);
      if (!room || room.phase !== 'REVEAL') return;
      const host = room.players.get(m.playerId);
      if (!host?.isHost) return;

      transitionToDiscuss(room);
    });

    socket.on('game:submit_clue', (rawText: string) => {
      const m = socketToMember.get(socket.id);
      if (!m) return;
      const room = rooms.get(m.roomCode);
      if (!room || room.phase !== 'DISCUSS') return;

      const player = room.players.get(m.playerId);
      if (!player || player.isSpectator) return;

      const text = String(rawText || '').trim().replace(/\s+/g, ' ').slice(0, 48);
      if (!text) return;

      const currentSpeakerId = room.turnOrder[room.currentTurnIndex];
      const entry: ClueEntry = {
        playerId: player.id,
        playerName: player.name,
        text,
        round: room.roundNumber,
        timestamp: Date.now(),
      };
      room.clues.push(entry);

      if (currentSpeakerId === player.id && room.currentTurnIndex < room.turnOrder.length) {
        room.currentTurnIndex += 1;
      }

      broadcastRoom(room);
    });

    socket.on('game:next_speaker', () => {
      const m = socketToMember.get(socket.id);
      if (!m) return;
      const room = rooms.get(m.roomCode);
      if (!room || room.phase !== 'DISCUSS') return;

      const player = room.players.get(m.playerId);
      if (!player) return;

      const currentSpeakerId = room.turnOrder[room.currentTurnIndex];
      if (!player.isHost && currentSpeakerId !== player.id) return;

      if (room.currentTurnIndex < room.turnOrder.length) {
        room.currentTurnIndex += 1;
      }
      broadcastRoom(room);
    });

    socket.on('game:start_vote', () => {
      const m = socketToMember.get(socket.id);
      if (!m) return;
      const room = rooms.get(m.roomCode);
      if (!room || room.phase !== 'DISCUSS') return;
      const host = room.players.get(m.playerId);
      if (!host?.isHost) return;

      transitionToVote(room);
    });

    socket.on('game:cast_vote', (targetId: string) => {
      const m = socketToMember.get(socket.id);
      if (!m) return;
      const room = rooms.get(m.roomCode);
      if (!room || room.phase !== 'VOTE') return;

      const voter = room.players.get(m.playerId);
      if (!voter || voter.isSpectator || !room.activePlayerIds.includes(voter.id)) return;
      if (targetId === voter.id || !room.activePlayerIds.includes(targetId)) return;

      room.votes.set(voter.id, targetId);

      const connectedActive = room.activePlayerIds.filter(
        (id) => room.players.get(id)?.connected
      );
      if (
        connectedActive.length > 0 &&
        connectedActive.every((id) => room.votes.has(id))
      ) {
        tallyAndResolveVotes(room);
      } else {
        broadcastRoom(room);
      }
    });

    socket.on('game:close_vote', () => {
      const m = socketToMember.get(socket.id);
      if (!m) return;
      const room = rooms.get(m.roomCode);
      if (!room || room.phase !== 'VOTE') return;
      const host = room.players.get(m.playerId);
      if (!host?.isHost) return;

      tallyAndResolveVotes(room);
    });

    socket.on('game:imposter_guess', (rawGuess: string) => {
      const m = socketToMember.get(socket.id);
      if (!m) return;
      const room = rooms.get(m.roomCode);
      if (!room || room.phase !== 'IMPOSTER_GUESS') return;

      if (m.playerId !== room.caughtImposterId) return;

      const guess = String(rawGuess || '').trim().slice(0, 48);
      if (!guess || !room.secretWord) return;

      const correct = isGuessMatch(guess, room.secretWord);
      finalizeRound(room, room.caughtImposterId, false, guess, correct);
    });

    socket.on('game:skip_imposter_guess', () => {
      const m = socketToMember.get(socket.id);
      if (!m) return;
      const room = rooms.get(m.roomCode);
      if (!room || room.phase !== 'IMPOSTER_GUESS') return;

      const player = room.players.get(m.playerId);
      if (!player?.isHost && m.playerId !== room.caughtImposterId) return;

      finalizeRound(room, room.caughtImposterId, false, null, false);
    });

    socket.on('disconnect', () => {
      leaveCurrentRoom(socket, false);
    });
  });

  // Periodic cleanup of stale rooms (inactive > 30 minutes)
  setInterval(() => {
    const cutoff = Date.now() - 30 * 60 * 1000;
    for (const [code, room] of rooms.entries()) {
      const anyConnected = Array.from(room.players.values()).some((p) => p.connected);
      if (!anyConnected && room.lastActivity < cutoff) {
        clearRoomTimer(room);
        rooms.delete(code);
      }
    }
  }, 60 * 1000);

  // Mount Vite middleware in dev or serve static build in production
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*splat', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Outlier server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
