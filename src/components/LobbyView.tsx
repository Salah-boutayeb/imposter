import { useState } from 'react';
import {
  Crown,
  LogOut,
  Play,
  SlidersHorizontal,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { PublicRoomState, RoomSettings } from '../shared/types';
import { CATEGORY_METAS } from '../shared/wordPacks';
import { getAvatarStyle, getInitials } from '../lib/avatars';
import { QrCodePanel } from './QrCodePanel';

interface LobbyViewProps {
  room: PublicRoomState;
  currentPlayerId: string;
  muted: boolean;
  onToggleMute: () => void;
  onUpdateSettings: (partial: Partial<RoomSettings>) => void;
  onKickPlayer: (targetId: string) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
}

export function LobbyView({
  room,
  currentPlayerId,
  muted,
  onToggleMute,
  onUpdateSettings,
  onKickPlayer,
  onStartGame,
  onLeaveRoom,
}: LobbyViewProps) {
  const me = room.players.find((p) => p.id === currentPlayerId);
  const isHost = Boolean(me?.isHost);
  const connectedPlayers = room.players.filter((p) => p.connected);
  const canStart = connectedPlayers.length >= 3;
  const maxImposters = connectedPlayers.length >= 5 ? 2 : 1;

  const [customDraft, setCustomDraft] = useState(room.settings.customWords.join(', '));
  const [customSaved, setCustomSaved] = useState(false);

  const selectedPackMeta =
    CATEGORY_METAS.find((c) => c.id === room.settings.categoryId) || CATEGORY_METAS[0];

  const handleSaveCustomWords = () => {
    const words = customDraft
      .split(/[\n,]+/)
      .map((w) => w.trim())
      .filter((w) => w.length >= 2);
    onUpdateSettings({ categoryId: 'custom', customWords: words });
    setCustomSaved(true);
    window.setTimeout(() => setCustomSaved(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#111318] text-[#F3F4F6] pb-24 lg:pb-12">
      {/* Compact Room Header */}
      <header className="sticky top-0 z-30 bg-[#111318]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display text-lg font-bold text-white whitespace-nowrap shrink-0">
              Outlier
            </span>
            <span className="text-slate-600" aria-hidden="true">
              /
            </span>
            <span className="font-mono text-sm font-semibold tracking-wider text-slate-200 tabular-nums whitespace-nowrap shrink-0">
              Room {room.code}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
              aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
              title={muted ? 'Unmute sounds' : 'Mute sounds'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-white/10 text-slate-300 hover:text-white hover:bg-white/5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Leave
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 sm:px-6 pt-6 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Scannable QR Code + Game Settings */}
          <div className="lg:col-span-7 space-y-6">
            <QrCodePanel roomCode={room.code} playerCount={connectedPlayers.length} />

            {/* Game Settings */}
            <section className="bg-[#1A1E26] border border-white/10 rounded-2xl p-6 space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <SlidersHorizontal className="w-4 h-4 text-slate-400" />
                  <h2 className="text-lg font-semibold text-white">Round settings</h2>
                </div>
                <span className="text-xs text-slate-400">
                  {isHost ? 'Host controls' : 'Configured by host'}
                </span>
              </div>

              {/* Word Pack Picker */}
              <div className="space-y-2.5">
                <label
                  htmlFor="category-select"
                  className="block text-sm font-medium text-slate-300"
                >
                  Word category
                </label>
                {isHost ? (
                  <select
                    id="category-select"
                    value={room.settings.categoryId}
                    onChange={(e) => onUpdateSettings({ categoryId: e.target.value })}
                    className="w-full min-h-[46px] px-4 rounded-xl bg-[#111318] border border-white/15 text-white text-sm focus:outline-none focus:border-[#E11D48]"
                  >
                    {CATEGORY_METAS.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                        {cat.wordCount > 0 ? ` (${cat.wordCount} words)` : ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-sm text-white font-medium">
                    {selectedPackMeta.name}
                    <span className="text-slate-400 font-normal">
                      {' '}
                      · {selectedPackMeta.description}
                    </span>
                  </p>
                )}

                {room.settings.categoryId === 'custom' && isHost && (
                  <div className="pt-2 space-y-2">
                    <textarea
                      rows={3}
                      value={customDraft}
                      onChange={(e) => setCustomDraft(e.target.value)}
                      placeholder="Enter secret words separated by commas or new lines (e.g. Submarine, Croissant, Lighthouse)"
                      className="w-full p-3.5 rounded-xl bg-[#111318] border border-white/15 text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-[#E11D48]"
                    />
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-400 tabular-nums">
                        {room.settings.customWords.length} custom words active
                      </span>
                      <button
                        type="button"
                        onClick={handleSaveCustomWords}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white text-[#111318] text-xs font-semibold hover:bg-slate-200 transition-colors"
                      >
                        {customSaved ? 'Saved' : 'Save word list'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Imposter count & Discussion timer */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-white/10">
                <div className="space-y-2">
                  <span className="block text-sm font-medium text-slate-300">
                    Imposters per round
                  </span>
                  {isHost ? (
                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#111318] rounded-xl">
                      {[1, 2].map((count) => {
                        const disabled = count > maxImposters;
                        const active = Math.min(room.settings.imposterCount, maxImposters) === count;
                        return (
                          <button
                            key={count}
                            type="button"
                            disabled={disabled}
                            onClick={() => onUpdateSettings({ imposterCount: count })}
                            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-[#262C37] text-white'
                                : 'text-slate-400 hover:text-white disabled:opacity-35 disabled:pointer-events-none'
                            }`}
                          >
                            {count === 1 ? '1 Imposter' : '2 Imposters (5+)'}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-white">
                      {Math.min(room.settings.imposterCount, maxImposters)}{' '}
                      {Math.min(room.settings.imposterCount, maxImposters) === 1
                        ? 'Imposter'
                        : 'Imposters'}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <span className="block text-sm font-medium text-slate-300">
                    Discussion timer
                  </span>
                  {isHost ? (
                    <div className="grid grid-cols-4 gap-1 p-1 bg-[#111318] rounded-xl">
                      {[
                        { sec: 0, label: 'Off' },
                        { sec: 120, label: '2m' },
                        { sec: 180, label: '3m' },
                        { sec: 300, label: '5m' },
                      ].map((opt) => (
                        <button
                          key={opt.sec}
                          type="button"
                          onClick={() => onUpdateSettings({ discussionSeconds: opt.sec })}
                          className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-medium tabular-nums transition-colors ${
                            room.settings.discussionSeconds === opt.sec
                              ? 'bg-[#262C37] text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-white tabular-nums">
                      {room.settings.discussionSeconds === 0
                        ? 'Untimed'
                        : `${Math.round(room.settings.discussionSeconds / 60)} minutes`}
                    </p>
                  )}
                </div>
              </div>

              {/* Rule Toggles */}
              <div className="space-y-3 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-200">
                      Show category hint to imposter
                    </p>
                    <p className="text-xs text-slate-400">
                      Helps the imposter blend in when playing across mixed categories.
                    </p>
                  </div>
                  {isHost ? (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={room.settings.imposterGetsCategory}
                      onClick={() =>
                        onUpdateSettings({
                          imposterGetsCategory: !room.settings.imposterGetsCategory,
                        })
                      }
                      className={`w-12 h-7 rounded-full transition-colors relative shrink-0 ${
                        room.settings.imposterGetsCategory ? 'bg-[#E11D48]' : 'bg-slate-700'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white transition-transform absolute top-1 left-1 ${
                          room.settings.imposterGetsCategory ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-slate-300 shrink-0">
                      {room.settings.imposterGetsCategory ? 'Enabled' : 'Disabled'}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-200">
                      Imposter last-chance word guess
                    </p>
                    <p className="text-xs text-slate-400">
                      If caught by vote, the imposter gets one shot to name the secret word and steal the win.
                    </p>
                  </div>
                  {isHost ? (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={room.settings.allowImposterGuess}
                      onClick={() =>
                        onUpdateSettings({
                          allowImposterGuess: !room.settings.allowImposterGuess,
                        })
                      }
                      className={`w-12 h-7 rounded-full transition-colors relative shrink-0 ${
                        room.settings.allowImposterGuess ? 'bg-[#E11D48]' : 'bg-slate-700'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white transition-transform absolute top-1 left-1 ${
                          room.settings.allowImposterGuess ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-slate-300 shrink-0">
                      {room.settings.allowImposterGuess ? 'Enabled' : 'Disabled'}
                    </span>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Live Player Roster + Start Game */}
          <div className="lg:col-span-5 space-y-6">
            <section className="bg-[#1A1E26] border border-white/10 rounded-2xl p-6">
              <div className="flex items-baseline justify-between gap-4 mb-5">
                <h2 className="text-lg font-semibold text-white">Players at the table</h2>
                <span className="text-xs text-slate-400 tabular-nums">
                  {connectedPlayers.length} / 16 ready
                </span>
              </div>

              <ul className="divide-y divide-white/8">
                {room.players.map((player) => {
                  const style = getAvatarStyle(player.avatarIndex);
                  const isMe = player.id === currentPlayerId;
                  return (
                    <li
                      key={player.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-display text-sm font-bold shrink-0 ${style.bg} ${style.text} ${
                            !player.connected ? 'opacity-45' : ''
                          }`}
                        >
                          {getInitials(player.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-sm font-medium truncate ${
                                player.connected ? 'text-white' : 'text-slate-500'
                              }`}
                            >
                              {player.name}
                            </span>
                            {isMe && (
                              <span className="text-xs text-slate-400 shrink-0">(You)</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                            {player.isHost && (
                              <span className="inline-flex items-center gap-1 text-amber-400">
                                <Crown className="w-3 h-3" />
                                Host
                              </span>
                            )}
                            {player.isHost && !player.connected && (
                              <span aria-hidden="true">·</span>
                            )}
                            {!player.connected && (
                              <span className="text-amber-300">Reconnecting</span>
                            )}
                            {room.roundNumber > 0 && (
                              <>
                                {(player.isHost || !player.connected) && (
                                  <span aria-hidden="true">·</span>
                                )}
                                <span className="tabular-nums">
                                  {player.score} {player.score === 1 ? 'pt' : 'pts'}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {isHost && !isMe && (
                        <button
                          type="button"
                          onClick={() => onKickPlayer(player.id)}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-400 hover:bg-white/5 transition-colors shrink-0"
                          aria-label={`Remove ${player.name}`}
                          title={`Remove ${player.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>

              {connectedPlayers.length < 3 && (
                <div className="mt-5 pt-4 border-t border-white/10 text-xs text-slate-400 leading-relaxed">
                  Need at least <span className="text-white font-medium">3 players</span> to deal
                  the cards ({3 - connectedPlayers.length} more needed). Scan the QR code on other
                  phones or open another browser tab to test.
                </div>
              )}

              {/* Desktop Start Action */}
              <div className="mt-6 hidden lg:block">
                {isHost ? (
                  <button
                    type="button"
                    disabled={!canStart}
                    onClick={onStartGame}
                    className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-40 disabled:pointer-events-none text-white font-semibold text-base transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {room.roundNumber === 0 ? 'Deal Secret Words' : 'Deal Next Round'}
                  </button>
                ) : (
                  <div className="rounded-xl bg-[#111318] border border-white/10 px-4 py-3.5 text-center text-sm text-slate-300">
                    Waiting for the host to deal the round…
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Sticky Mobile Bottom CTA Bar (respects 15% mobile sticky cap) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-gradient-to-t from-[#111318] via-[#111318]/95 to-transparent px-5 pt-4 pb-5">
        {isHost ? (
          <button
            type="button"
            disabled={!canStart}
            onClick={onStartGame}
            className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-40 disabled:pointer-events-none text-white font-semibold text-base shadow-lg transition-colors inline-flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-current" />
            {canStart
              ? room.roundNumber === 0
                ? 'Deal Secret Words'
                : 'Deal Next Round'
              : `Waiting for players (${connectedPlayers.length}/3)`}
          </button>
        ) : (
          <div className="w-full min-h-[48px] rounded-xl bg-[#1A1E26] border border-white/10 px-4 flex items-center justify-center text-sm text-slate-300">
            Waiting for the host to start…
          </div>
        )}
      </div>
    </div>
  );
}
