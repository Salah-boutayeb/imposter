import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Eye,
  EyeOff,
  LogOut,
  MessageSquare,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Trophy,
  Vote,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { PrivatePlayerSecret, PublicRoomState } from '../shared/types';
import { getAvatarStyle, getInitials } from '../lib/avatars';
import { playVoteSound } from '../lib/sound';
import { SecretCard } from './SecretCard';

interface GamePlayViewProps {
  room: PublicRoomState;
  secret: PrivatePlayerSecret | null;
  currentPlayerId: string;
  muted: boolean;
  onToggleMute: () => void;
  onConfirmCard: () => void;
  onStartDiscuss: () => void;
  onSubmitClue: (text: string) => void;
  onNextSpeaker: () => void;
  onStartVote: () => void;
  onCastVote: (targetId: string) => void;
  onCloseVote: () => void;
  onSubmitImposterGuess: (guess: string) => void;
  onSkipImposterGuess: () => void;
  onNextRound: () => void;
  onReturnLobby: () => void;
  onLeaveRoom: () => void;
}

function formatSeconds(totalSec: number): string {
  const clamped = Math.max(0, Math.ceil(totalSec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

const PHASE_LABELS: Record<PublicRoomState['phase'], string> = {
  LOBBY: 'Lobby',
  REVEAL: 'Secret Card',
  DISCUSS: 'Clues & Discussion',
  VOTE: 'Voting',
  IMPOSTER_GUESS: 'Final Guess',
  RESULT: 'Round Result',
};

export function GamePlayView({
  room,
  secret,
  currentPlayerId,
  muted,
  onToggleMute,
  onConfirmCard,
  onStartDiscuss,
  onSubmitClue,
  onNextSpeaker,
  onStartVote,
  onCastVote,
  onCloseVote,
  onSubmitImposterGuess,
  onSkipImposterGuess,
  onNextRound,
  onReturnLobby,
  onLeaveRoom,
}: GamePlayViewProps) {
  const me = room.players.find((p) => p.id === currentPlayerId);
  const isHost = Boolean(me?.isHost);
  const isSpectator = Boolean(me?.isSpectator || !room.activePlayerIds.includes(currentPlayerId));

  const [peekModalOpen, setPeekModalOpen] = useState(false);
  const [clueInput, setClueInput] = useState('');
  const [selectedVoteTarget, setSelectedVoteTarget] = useState<string | null>(null);
  const [imposterGuessInput, setImposterGuessInput] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [hasPeekedCard, setHasPeekedCard] = useState(false);

  // Reset per-phase local drafts
  useEffect(() => {
    setClueInput('');
    setSelectedVoteTarget(null);
    setImposterGuessInput('');
    setPeekModalOpen(false);
    if (room.phase === 'REVEAL') {
      setHasPeekedCard(false);
    }
  }, [room.phase, room.roundNumber]);

  // Synchronized countdown timer
  useEffect(() => {
    if (!room.phaseEndsAt) {
      setRemainingSeconds(null);
      return;
    }
    const update = () => {
      const diff = (room.phaseEndsAt! - Date.now()) / 1000;
      setRemainingSeconds(Math.max(0, diff));
    };
    update();
    const timer = window.setInterval(update, 250);
    return () => window.clearInterval(timer);
  }, [room.phaseEndsAt]);

  const activePlayers = room.activePlayerIds
    .map((id) => room.players.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const playerMap = new Map(room.players.map((p) => [p.id, p]));

  const currentSpeakerId =
    room.currentTurnIndex < room.turnOrder.length
      ? room.turnOrder[room.currentTurnIndex]
      : null;
  const currentSpeaker = currentSpeakerId ? playerMap.get(currentSpeakerId) : null;
  const isMyTurn = currentSpeakerId === currentPlayerId;

  const handleClueSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = clueInput.trim();
    if (!text) return;
    onSubmitClue(text);
    setClueInput('');
  };

  const handleVoteSelect = (targetId: string) => {
    if (isSpectator || targetId === currentPlayerId) return;
    playVoteSound();
    setSelectedVoteTarget(targetId);
    onCastVote(targetId);
  };

  const handleGuessSubmit = (e: FormEvent) => {
    e.preventDefault();
    const guess = imposterGuessInput.trim();
    if (!guess) return;
    onSubmitImposterGuess(guess);
  };

  const showQuickPeekButton =
    !isSpectator && (room.phase === 'DISCUSS' || room.phase === 'VOTE');

  return (
    <div className="min-h-screen bg-[#111318] text-[#F3F4F6] pb-16">
      {/* Compact Game Top Bar */}
      <header className="sticky top-0 z-30 bg-[#111318]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono text-sm font-semibold text-white tracking-wider tabular-nums shrink-0">
              {room.code}
            </span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-xs sm:text-sm text-slate-300 truncate">
              Round {room.roundNumber} · {PHASE_LABELS[room.phase]}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {showQuickPeekButton && (
              <button
                type="button"
                onClick={() => setPeekModalOpen(true)}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#1A1E26] border border-white/15 text-slate-200 hover:text-white hover:border-white/30 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Eye className="w-3.5 h-3.5" />
                My card
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMute}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
              aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-white/10 text-slate-400 hover:text-white hover:bg-white/5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              aria-label="Leave room"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Leave</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 sm:px-6 pt-6 sm:pt-8">
        {/* PHASE 1: SECRET CARD REVEAL */}
        {room.phase === 'REVEAL' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 flex flex-col items-center space-y-6">
              <div className="text-center space-y-1">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  Inspect your secret card
                </h1>
                <p className="text-sm text-slate-400">
                  Make sure nobody else can see your screen before pressing and holding.
                </p>
              </div>

              <SecretCard secret={secret} onFirstReveal={() => setHasPeekedCard(true)} />

              {!isSpectator && (
                <div className="w-full max-w-sm">
                  {me?.hasSeenCard ? (
                    <div className="min-h-[48px] rounded-xl bg-emerald-500/15 border border-emerald-500/35 px-4 py-3 text-center text-sm font-medium text-emerald-300 inline-flex items-center justify-center gap-2 w-full">
                      <Check className="w-4 h-4" />
                      Ready — waiting for the rest of the table
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={onConfirmCard}
                      className={`w-full min-h-[50px] px-5 py-3 rounded-xl font-semibold text-base transition-colors inline-flex items-center justify-center gap-2 ${
                        hasPeekedCard
                          ? 'bg-[#E11D48] hover:bg-[#BE123C] text-white'
                          : 'bg-[#1A1E26] border border-white/15 hover:bg-white/10 text-slate-200'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      I&apos;ve seen my card
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-[#1A1E26] border border-white/10 rounded-2xl p-6 space-y-5">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-base font-semibold text-white">Table readiness</h2>
                <span className="text-xs text-slate-400 tabular-nums">
                  {activePlayers.filter((p) => p.hasSeenCard).length} of {activePlayers.length}{' '}
                  ready
                </span>
              </div>

              <ul className="divide-y divide-white/8">
                {activePlayers.map((player) => {
                  const style = getAvatarStyle(player.avatarIndex);
                  return (
                    <li
                      key={player.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center font-display text-xs font-bold shrink-0 ${style.bg} ${style.text}`}
                        >
                          {getInitials(player.name)}
                        </div>
                        <span className="text-sm text-white truncate">{player.name}</span>
                      </div>
                      <span
                        className={`text-xs font-medium shrink-0 ${
                          player.hasSeenCard ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        {player.hasSeenCard ? 'Ready' : 'Peeking…'}
                      </span>
                    </li>
                  );
                })}
              </ul>

              {isHost && (
                <div className="pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={onStartDiscuss}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-white/15 hover:bg-white/5 text-slate-200 text-sm font-medium transition-colors inline-flex items-center justify-center gap-2"
                  >
                    Start discussion now
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PHASE 2: CLUES & DISCUSSION */}
        {room.phase === 'DISCUSS' && (
          <div className="space-y-6">
            {/* Phase Header + Timer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  Give clues and spot the outlier
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Go in speaking order with a short clue—either aloud at the table or typed below.
                </p>
              </div>

              {remainingSeconds !== null && (
                <div
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border shrink-0 ${
                    remainingSeconds <= 30
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                      : 'bg-[#1A1E26] border-white/10 text-white'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span className="font-mono text-xl font-bold tabular-nums">
                    {formatSeconds(remainingSeconds)}
                  </span>
                  {remainingSeconds <= 30 && (
                    <span className="text-xs font-medium">Final seconds</span>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Turn Spotlight & Speaking Order */}
              <div className="lg:col-span-6 space-y-6">
                <section className="bg-[#1A1E26] border border-white/10 rounded-2xl p-6 space-y-5">
                  {currentSpeaker ? (
                    <>
                      <div>
                        <p className="text-xs text-slate-400">
                          Current speaker · Turn {room.currentTurnIndex + 1} of{' '}
                          {room.turnOrder.length}
                        </p>
                        <h2 className="font-display text-2xl font-bold text-white mt-1">
                          {isMyTurn
                            ? 'Your turn to give a clue'
                            : `${currentSpeaker.name} is up next`}
                        </h2>
                      </div>

                      {!isSpectator && (isMyTurn || isHost) && (
                        <div className="space-y-3">
                          {isMyTurn && (
                            <form onSubmit={handleClueSubmit} className="flex gap-2">
                              <input
                                type="text"
                                maxLength={48}
                                placeholder="Optional: type a one-word clue…"
                                value={clueInput}
                                onChange={(e) => setClueInput(e.target.value)}
                                className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#111318] border border-white/15 text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-[#E11D48]"
                              />
                              <button
                                type="submit"
                                disabled={!clueInput.trim()}
                                className="min-h-[46px] px-4 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-40 text-white text-sm font-medium inline-flex items-center gap-1.5 shrink-0"
                              >
                                <Send className="w-4 h-4" />
                                Post
                              </button>
                            </form>
                          )}

                          <button
                            type="button"
                            onClick={onNextSpeaker}
                            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-white/15 hover:bg-white/5 text-slate-200 text-sm font-medium transition-colors inline-flex items-center justify-center gap-2"
                          >
                            {isMyTurn ? 'I gave my clue aloud · Next speaker' : 'Advance to next speaker'}
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs text-emerald-400 font-medium">All turns completed</p>
                      <h2 className="font-display text-2xl font-bold text-white">
                        Open table debate
                      </h2>
                      <p className="text-sm text-slate-400">
                        Everyone has given a clue. Discuss any suspicious answers and start the vote
                        whenever the table is ready.
                      </p>
                    </div>
                  )}

                  {/* Speaking Order List */}
                  <div className="pt-4 border-t border-white/10">
                    <p className="text-xs text-slate-400 mb-3">Speaking order</p>
                    <ol className="space-y-2">
                      {room.turnOrder.map((pid, idx) => {
                        const p = playerMap.get(pid);
                        if (!p) return null;
                        const done = idx < room.currentTurnIndex;
                        const active = idx === room.currentTurnIndex;
                        const style = getAvatarStyle(p.avatarIndex);
                        return (
                          <li
                            key={pid}
                            className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl ${
                              active
                                ? 'bg-[#262C37] border border-white/15'
                                : 'bg-transparent'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-mono text-xs text-slate-500 w-4 tabular-nums">
                                {idx + 1}.
                              </span>
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center font-display text-xs font-bold shrink-0 ${style.bg} ${style.text}`}
                              >
                                {getInitials(p.name)}
                              </div>
                              <span
                                className={`text-sm truncate ${
                                  active ? 'text-white font-semibold' : 'text-slate-300'
                                }`}
                              >
                                {p.name}
                              </span>
                            </div>
                            <span
                              className={`text-xs shrink-0 ${
                                active
                                  ? 'text-amber-300 font-medium'
                                  : done
                                    ? 'text-emerald-400'
                                    : 'text-slate-500'
                              }`}
                            >
                              {active ? 'Speaking' : done ? 'Done' : 'Waiting'}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                </section>
              </div>

              {/* Right Column: Clue Log & Start Vote */}
              <div className="lg:col-span-6 space-y-6">
                <section className="bg-[#1A1E26] border border-white/10 rounded-2xl p-6 space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-slate-400" />
                      <h2 className="text-base font-semibold text-white">Table clues</h2>
                    </div>
                    <span className="text-xs text-slate-400 tabular-nums">
                      {room.clues.length} logged
                    </span>
                  </div>

                  {room.clues.length === 0 ? (
                    <div className="py-8 text-center text-sm text-slate-400">
                      Typed clues appear here for everyone. Playing in person? Simply speak your
                      clues aloud and advance turns.
                    </div>
                  ) : (
                    <ul className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                      {room.clues.map((entry, idx) => {
                        const p = playerMap.get(entry.playerId);
                        const style = getAvatarStyle(p?.avatarIndex ?? 0);
                        return (
                          <li
                            key={`${entry.playerId}-${idx}`}
                            className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-[#111318] border border-white/8"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-7 h-7 rounded-md flex items-center justify-center font-display text-[11px] font-bold shrink-0 ${style.bg} ${style.text}`}
                              >
                                {getInitials(entry.playerName)}
                              </div>
                              <span className="text-xs text-slate-400 truncate">
                                {entry.playerName}
                              </span>
                            </div>
                            <span className="font-display text-base font-semibold text-white text-right">
                              &ldquo;{entry.text}&rdquo;
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {!isSpectator && !isMyTurn && (
                    <form
                      onSubmit={handleClueSubmit}
                      className="flex gap-2 pt-3 border-t border-white/10"
                    >
                      <input
                        type="text"
                        maxLength={48}
                        placeholder="Add a typed clue to the board…"
                        value={clueInput}
                        onChange={(e) => setClueInput(e.target.value)}
                        className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#111318] border border-white/15 text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-[#E11D48]"
                      />
                      <button
                        type="submit"
                        disabled={!clueInput.trim()}
                        className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-40 text-white text-sm font-medium shrink-0"
                      >
                        Send
                      </button>
                    </form>
                  )}
                </section>

                {/* Move to Vote Action */}
                <section className="bg-[#1A1E26] border border-white/10 rounded-2xl p-6">
                  {isHost ? (
                    <div className="space-y-3">
                      <p className="text-sm text-slate-300">
                        Ready to accuse the Imposter? Moving to voting opens private ballots on
                        every player&apos;s device.
                      </p>
                      <button
                        type="button"
                        onClick={onStartVote}
                        className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white font-semibold text-base transition-colors inline-flex items-center justify-center gap-2"
                      >
                        <Vote className="w-4 h-4" />
                        Start Voting
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400 text-center">
                      The host will open voting once discussion wraps up.
                    </p>
                  )}
                </section>
              </div>
            </div>
          </div>
        )}

        {/* PHASE 3: PRIVATE VOTING */}
        {room.phase === 'VOTE' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="text-center space-y-2">
              <p className="text-xs text-slate-400 tabular-nums">
                {activePlayers.filter((p) => p.hasVoted).length} of {activePlayers.length} ballots
                cast
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
                Vote for the Imposter
              </h1>
              <p className="text-sm text-slate-400">
                {isSpectator
                  ? 'Players are casting their private votes now.'
                  : 'Select who you suspect. Votes stay hidden until everyone submits.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activePlayers.map((player) => {
                const isSelf = player.id === currentPlayerId;
                const isSelected = selectedVoteTarget === player.id;
                const style = getAvatarStyle(player.avatarIndex);

                return (
                  <button
                    key={player.id}
                    type="button"
                    disabled={isSpectator || isSelf}
                    onClick={() => handleVoteSelect(player.id)}
                    className={`min-h-[64px] p-4 rounded-xl border text-left flex items-center justify-between gap-3 transition-all ${
                      isSelected
                        ? 'bg-[#E11D48]/15 border-[#E11D48] text-white'
                        : isSelf || isSpectator
                          ? 'bg-[#1A1E26]/60 border-white/8 opacity-55 cursor-not-allowed'
                          : 'bg-[#1A1E26] border-white/10 hover:border-white/30 text-white active:scale-[0.99]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-display text-sm font-bold shrink-0 ${style.bg} ${style.text}`}
                      >
                        {getInitials(player.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {player.name}
                        </p>
                        <p className="text-xs text-slate-400">
                          {isSelf
                            ? 'Cannot vote for yourself'
                            : player.hasVoted
                              ? 'Voted'
                              : 'Choosing…'}
                        </p>
                      </div>
                    </div>

                    {isSelected && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300 shrink-0">
                        <Check className="w-4 h-4" />
                        Selected
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {me?.hasVoted && (
              <p className="text-center text-sm text-emerald-400">
                Your ballot is recorded. You can tap another player to change it until voting closes.
              </p>
            )}

            {isHost && (
              <div className="pt-4 border-t border-white/10 flex justify-center">
                <button
                  type="button"
                  onClick={onCloseVote}
                  className="min-h-[46px] px-6 py-2.5 rounded-xl border border-white/15 hover:bg-white/5 text-slate-200 text-sm font-medium transition-colors"
                >
                  Close voting &amp; reveal results
                </button>
              </div>
            )}
          </div>
        )}

        {/* PHASE 4: IMPOSTER LAST-CHANCE WORD GUESS */}
        {room.phase === 'IMPOSTER_GUESS' && (
          <div className="max-w-xl mx-auto bg-[#1A1E26] border border-[#E11D48]/50 rounded-2xl p-6 sm:p-8 text-center space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-medium text-rose-300">
                Imposter caught · Last-chance steal
              </p>
              <h1 className="font-display text-3xl font-bold text-white">
                {playerMap.get(room.caughtImposterId || '')?.name || 'The Imposter'} was unmasked
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Before the Civilians take the point, the Imposter gets one final shot to name the
                secret word and steal the round.
              </p>
            </div>

            {remainingSeconds !== null && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#111318] border border-white/10 font-mono text-2xl font-bold text-amber-300 tabular-nums">
                <Clock className="w-5 h-5" />
                {formatSeconds(remainingSeconds)}
              </div>
            )}

            {room.caughtImposterId === currentPlayerId ? (
              <form onSubmit={handleGuessSubmit} className="space-y-4 text-left">
                <div>
                  <label
                    htmlFor="imposter-guess-input"
                    className="block text-sm font-medium text-slate-200 mb-1.5"
                  >
                    What is the table&apos;s secret word?
                  </label>
                  <input
                    id="imposter-guess-input"
                    type="text"
                    autoFocus
                    maxLength={48}
                    placeholder="Type your final guess…"
                    value={imposterGuessInput}
                    onChange={(e) => setImposterGuessInput(e.target.value)}
                    className="w-full min-h-[50px] px-4 rounded-xl bg-[#111318] border border-white/20 text-white placeholder:text-slate-500 text-base focus:outline-none focus:border-[#E11D48]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="submit"
                    disabled={!imposterGuessInput.trim()}
                    className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-40 text-white font-semibold text-sm transition-colors"
                  >
                    Submit Final Guess
                  </button>
                  <button
                    type="button"
                    onClick={onSkipImposterGuess}
                    className="min-h-[48px] px-5 py-3 rounded-xl border border-white/15 hover:bg-white/5 text-slate-300 font-medium text-sm transition-colors"
                  >
                    Give up
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-slate-400">
                  Waiting for{' '}
                  <span className="text-white font-medium">
                    {playerMap.get(room.caughtImposterId || '')?.name || 'the Imposter'}
                  </span>{' '}
                  to submit their guess…
                </p>
                {isHost && (
                  <button
                    type="button"
                    onClick={onSkipImposterGuess}
                    className="min-h-[42px] px-4 py-2 rounded-lg border border-white/15 hover:bg-white/5 text-xs text-slate-300"
                  >
                    Skip guess &amp; end round
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* PHASE 5: DRAMATIC RESULT & SCOREBOARD */}
        {room.phase === 'RESULT' && room.lastResult && (
          <div className="space-y-8">
            {/* Winner Banner */}
            <section
              className={`rounded-2xl border p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 ${
                room.lastResult.winner === 'civilians'
                  ? 'bg-emerald-500/10 border-emerald-500/35'
                  : 'bg-[#E11D48]/12 border-[#E11D48]/45'
              }`}
            >
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-sm font-semibold">
                  {room.lastResult.winner === 'civilians' ? (
                    <>
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                      <span className="text-emerald-300">Civilians win Round {room.lastResult.roundNumber}</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-5 h-5 text-rose-400" />
                      <span className="text-rose-300">Imposter wins Round {room.lastResult.roundNumber}</span>
                    </>
                  )}
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
                  {room.lastResult.reason}
                </h1>
              </div>

              <div className="bg-[#F7F5F0] text-[#111318] rounded-xl px-6 py-4 text-center shrink-0 min-w-[190px]">
                <p className="text-xs font-medium text-slate-600">
                  {room.lastResult.categoryName}
                </p>
                <p className="font-display text-2xl sm:text-3xl font-bold mt-0.5">
                  {room.lastResult.secretWord}
                </p>
              </div>
            </section>

            {/* Imposter Reveal + Vote Breakdown + Scoreboard */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-6 space-y-6">
                {/* Imposter Identity */}
                <section className="bg-[#1A1E26] border border-white/10 rounded-2xl p-6 space-y-4">
                  <h2 className="text-base font-semibold text-white">
                    {room.lastResult.imposterIds.length === 1
                      ? 'The Imposter was'
                      : 'The Imposters were'}
                  </h2>
                  <div className="space-y-3">
                    {room.lastResult.imposterIds.map((impId) => {
                      const imp = playerMap.get(impId);
                      if (!imp) return null;
                      const style = getAvatarStyle(imp.avatarIndex);
                      return (
                        <div
                          key={impId}
                          className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#111318] border border-[#E11D48]/35"
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center font-display text-sm font-bold ${style.bg} ${style.text}`}
                            >
                              {getInitials(imp.name)}
                            </div>
                            <div>
                              <p className="font-semibold text-white text-base">{imp.name}</p>
                              <p className="text-xs text-rose-300">Imposter</p>
                            </div>
                          </div>
                          {room.lastResult?.imposterGuess && (
                            <div className="text-right">
                              <p className="text-xs text-slate-400">Final guess</p>
                              <p className="text-sm font-medium text-white">
                                &ldquo;{room.lastResult.imposterGuess}&rdquo;
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Vote Breakdown */}
                <section className="bg-[#1A1E26] border border-white/10 rounded-2xl p-6 space-y-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="text-base font-semibold text-white">Vote tally</h2>
                    {room.lastResult.wasTie && (
                      <span className="text-xs text-amber-300 font-medium">Tie vote</span>
                    )}
                  </div>

                  {room.lastResult.tallies.length === 0 ? (
                    <p className="text-sm text-slate-400">No votes were cast this round.</p>
                  ) : (
                    <ul className="divide-y divide-white/8">
                      {room.lastResult.tallies.map((tally) => {
                        const target = playerMap.get(tally.targetId);
                        const voterNames = tally.voterIds
                          .map((vid) => playerMap.get(vid)?.name || 'Player')
                          .join(', ');
                        const isImp = room.lastResult?.imposterIds.includes(tally.targetId);
                        return (
                          <li
                            key={tally.targetId}
                            className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white">
                                {target?.name || 'Player'}
                                {isImp && (
                                  <span className="text-xs font-normal text-rose-300 ml-2">
                                    Imposter
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-slate-400 mt-0.5">
                                Voted by: {voterNames}
                              </p>
                            </div>
                            <span className="font-mono text-sm font-bold text-white tabular-nums shrink-0">
                              {tally.count} {tally.count === 1 ? 'vote' : 'votes'}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              </div>

              {/* Right Column: Scoreboard + Next Round Actions */}
              <div className="lg:col-span-6 space-y-6">
                <section className="bg-[#1A1E26] border border-white/10 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <h2 className="text-base font-semibold text-white">Table standings</h2>
                  </div>

                  <ul className="divide-y divide-white/8">
                    {[...room.players]
                      .sort((a, b) => b.score - a.score)
                      .map((player, idx) => {
                        const style = getAvatarStyle(player.avatarIndex);
                        const delta = room.lastResult?.scoreDeltas[player.id] || 0;
                        return (
                          <li
                            key={player.id}
                            className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-mono text-xs text-slate-500 w-5 tabular-nums">
                                #{idx + 1}
                              </span>
                              <div
                                className={`w-9 h-9 rounded-lg flex items-center justify-center font-display text-xs font-bold shrink-0 ${style.bg} ${style.text}`}
                              >
                                {getInitials(player.name)}
                              </div>
                              <span className="text-sm font-medium text-white truncate">
                                {player.name}
                              </span>
                            </div>

                            <div className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
                              {delta > 0 && (
                                <span className="text-xs font-semibold text-emerald-400">
                                  +{delta}
                                </span>
                              )}
                              <span className="text-sm font-bold text-white">
                                {player.score} pts
                              </span>
                            </div>
                          </li>
                        );
                      })}
                  </ul>
                </section>

                {/* Next Round / Lobby Controls */}
                <section className="bg-[#1A1E26] border border-white/10 rounded-2xl p-6">
                  {isHost ? (
                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        type="button"
                        disabled={room.players.filter((p) => p.connected).length < 3}
                        onClick={onNextRound}
                        className="flex-1 min-h-[50px] px-5 py-3 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-40 text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        Deal Next Round
                      </button>
                      <button
                        type="button"
                        onClick={onReturnLobby}
                        className="min-h-[50px] px-5 py-3 rounded-xl border border-white/15 hover:bg-white/5 text-slate-200 font-medium text-sm transition-colors inline-flex items-center justify-center gap-2"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Lobby &amp; QR
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400 text-center">
                      Waiting for the host to deal the next round…
                    </p>
                  )}
                </section>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Quick Peek Secret Card Modal during Discussion or Voting */}
      {peekModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Peek your secret card"
          onClick={() => setPeekModalOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-[#1A1E26] border border-white/15 rounded-2xl p-6 relative space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">Your secret card</h3>
              <button
                type="button"
                onClick={() => setPeekModalOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
                aria-label="Close card preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <SecretCard secret={secret} compact />
          </div>
        </div>
      )}
    </div>
  );
}
