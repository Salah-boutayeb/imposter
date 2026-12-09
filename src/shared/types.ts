export type GamePhase =
  | 'LOBBY'
  | 'REVEAL'
  | 'DISCUSS'
  | 'VOTE'
  | 'IMPOSTER_GUESS'
  | 'RESULT';

export type PlayerRole = 'civilian' | 'imposter' | 'spectator';

export interface Player {
  id: string;
  name: string;
  avatarIndex: number;
  isHost: boolean;
  connected: boolean;
  score: number;
  isSpectator: boolean;
  hasSeenCard: boolean;
  hasVoted: boolean;
}

export interface RoomSettings {
  categoryId: string;
  customWords: string[];
  imposterCount: number;
  imposterGetsCategory: boolean;
  discussionSeconds: number; // 0 = untimed
  allowImposterGuess: boolean;
}

export interface ClueEntry {
  playerId: string;
  playerName: string;
  text: string;
  round: number;
  timestamp: number;
}

export interface VoteTally {
  targetId: string;
  voterIds: string[];
  count: number;
}

export interface RoundResult {
  roundNumber: number;
  secretWord: string;
  categoryName: string;
  imposterIds: string[];
  accusedId: string | null;
  wasTie: boolean;
  imposterCaught: boolean;
  imposterGuess: string | null;
  imposterGuessedCorrectly: boolean;
  winner: 'civilians' | 'imposter';
  reason: string;
  votes: Record<string, string>; // voterId -> targetId
  tallies: VoteTally[];
  scoreDeltas: Record<string, number>;
}

export interface PublicRoomState {
  code: string;
  phase: GamePhase;
  roundNumber: number;
  players: Player[];
  settings: RoomSettings;
  activePlayerIds: string[];
  turnOrder: string[];
  currentTurnIndex: number;
  clues: ClueEntry[];
  phaseEndsAt: number | null; // epoch ms for synced timer
  caughtImposterId: string | null;
  imposterGuessDraft: string | null;
  lastResult: RoundResult | null;
  usedWordCount: number;
}

export interface PrivatePlayerSecret {
  roundNumber: number;
  role: PlayerRole;
  word: string | null;
  categoryName: string | null;
  fellowImposters: string[]; // names of other imposters if imposterCount > 1
}

export interface WordCategoryMeta {
  id: string;
  name: string;
  description: string;
  wordCount: number;
}
