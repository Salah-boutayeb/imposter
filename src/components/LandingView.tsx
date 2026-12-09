import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, QrCode, Users } from 'lucide-react';
import { AVATAR_PALETTE, getAvatarStyle, getInitials } from '../lib/avatars';
import { CATEGORY_METAS } from '../shared/wordPacks';

const HERO_IMAGE = '/src/assets/images/hero_tabletop_dossier_1796777696158.jpg';

interface LandingViewProps {
  initialRoomCode: string;
  initialName: string;
  initialAvatar: number;
  errorMessage: string | null;
  isSubmitting: boolean;
  onCreateRoom: (name: string, avatarIndex: number, preferredCategoryId?: string) => void;
  onJoinRoom: (code: string, name: string, avatarIndex: number) => void;
  onClearError: () => void;
}

export function LandingView({
  initialRoomCode,
  initialName,
  initialAvatar,
  errorMessage,
  isSubmitting,
  onCreateRoom,
  onJoinRoom,
  onClearError,
}: LandingViewProps) {
  const hasPrefilledInvite = Boolean(initialRoomCode);
  const [mode, setMode] = useState<'host' | 'join'>(hasPrefilledInvite ? 'join' : 'host');
  const [name, setName] = useState(initialName);
  const [roomCode, setRoomCode] = useState(initialRoomCode);
  const [avatarIndex, setAvatarIndex] = useState(initialAvatar);
  const [preferredCategory, setPreferredCategory] = useState('all');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const avatarStyle = getAvatarStyle(avatarIndex);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedName = name.trim();
    if (!cleanedName) return;

    if (mode === 'host') {
      onCreateRoom(cleanedName, avatarIndex, preferredCategory);
    } else {
      const cleanedCode = roomCode.trim().toUpperCase();
      if (!cleanedCode) return;
      onJoinRoom(cleanedCode, cleanedName, avatarIndex);
    }
  };

  // Dedicated streamlined phone-first view when arriving directly via QR code scan
  if (hasPrefilledInvite && mode === 'join') {
    return (
      <div className="min-h-screen bg-[#111318] flex flex-col">
        <header className="w-full max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8 border-b border-white/10">
          <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            Outlier
          </span>
          <button
            type="button"
            onClick={() => {
              setMode('host');
              setRoomCode('');
              window.history.replaceState({}, '', window.location.pathname);
              onClearError();
            }}
            className="text-sm font-medium text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Create new room instead
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-10">
          <div className="w-full max-w-md bg-[#1A1E26] border border-white/10 rounded-2xl p-6 sm:p-8">
            <div className="mb-6">
              <p className="text-xs text-slate-400">
                QR invite detected <span aria-hidden="true">·</span> Room{' '}
                <span className="font-mono text-white font-semibold">{roomCode}</span>
              </p>
              <h1 className="font-display text-3xl font-bold text-white mt-1.5">
                Enter your name to join
              </h1>
              <p className="text-sm text-slate-400 mt-1.5">
                You will enter the lobby immediately and receive your secret card when the host deals.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex items-center gap-4">
                <div
                  className={`w-14 h-14 rounded-xl flex items-center justify-center font-display text-lg font-bold shrink-0 ${avatarStyle.bg} ${avatarStyle.text}`}
                >
                  {getInitials(name || 'You')}
                </div>
                <div className="flex-1 min-w-0">
                  <label htmlFor="qr-name-input" className="block text-sm font-medium text-slate-200 mb-1.5">
                    Your nickname
                  </label>
                  <input
                    id="qr-name-input"
                    type="text"
                    required
                    maxLength={20}
                    autoFocus
                    placeholder="e.g. Maya"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errorMessage) onClearError();
                    }}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#111318] border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E11D48] text-base"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-400 mb-2">Pick badge color</p>
                <div className="flex items-center gap-2 flex-wrap">
                  {AVATAR_PALETTE.map((swatch, idx) => (
                    <button
                      key={swatch.label}
                      type="button"
                      onClick={() => setAvatarIndex(idx)}
                      aria-label={`Select ${swatch.label} badge`}
                      aria-pressed={avatarIndex === idx}
                      className={`w-9 h-9 rounded-lg transition-transform ${swatch.bg} ${
                        avatarIndex === idx
                          ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1A1E26] scale-105'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#E11D48]/15 border border-[#E11D48]/40 px-4 py-3 text-sm text-rose-200"
                >
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !name.trim()}
                className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-50 disabled:pointer-events-none text-white font-semibold text-base transition-colors inline-flex items-center justify-center gap-2"
              >
                {isSubmitting ? 'Joining lobby…' : `Join room ${roomCode}`}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  const playableCategories = CATEGORY_METAS.filter((c) => c.id !== 'custom');

  return (
    <div className="min-h-screen bg-[#111318] text-[#F3F4F6]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="w-full border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Outlier
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
            <a href="#how-it-works" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              How to Play
            </a>
            <a href="#word-packs" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Word Packs
            </a>
            <a href="#rules" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Table Rules
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('host');
                document.getElementById('lobby-form')?.scrollIntoView({ behavior: 'smooth' });
                document.getElementById('player-name-input')?.focus();
              }}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Host Room
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="max-w-6xl mx-auto px-6">
        {/* Balanced 2-Column Hero */}
        <section className="py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <p className="text-sm text-slate-400">
                3 to 16 players <span aria-hidden="true">·</span> Instant QR code join{' '}
                <span aria-hidden="true">·</span> 340+ curated words
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08]">
                Everyone gets the secret word except the imposter.
              </h1>
              <p className="text-base text-slate-300 leading-relaxed max-w-xl">
                Open a room on any screen, let friends scan the QR code from their phones, give
                one-word clues, and vote out the outlier before they figure out the word.
              </p>
            </div>

            {/* Interactive Host / Join Panel */}
            <div
              id="lobby-form"
              className="bg-[#1A1E26] border border-white/10 rounded-2xl p-6 space-y-5"
            >
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#111318] rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setMode('host');
                    onClearError();
                  }}
                  className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    mode === 'host'
                      ? 'bg-[#262C37] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Create a Room
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('join');
                    onClearError();
                  }}
                  className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    mode === 'join'
                      ? 'bg-[#262C37] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Join by Code
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className={mode === 'join' ? 'sm:col-span-7' : 'sm:col-span-12'}>
                    <label
                      htmlFor="player-name-input"
                      className="block text-sm font-medium text-slate-300 mb-1.5"
                    >
                      Your name
                    </label>
                    <input
                      id="player-name-input"
                      type="text"
                      required
                      maxLength={20}
                      placeholder="Enter nickname"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errorMessage) onClearError();
                      }}
                      className="w-full min-h-[46px] px-4 rounded-xl bg-[#111318] border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E11D48] text-sm"
                    />
                  </div>

                  {mode === 'join' && (
                    <div className="sm:col-span-5">
                      <label
                        htmlFor="room-code-input"
                        className="block text-sm font-medium text-slate-300 mb-1.5"
                      >
                        Room code
                      </label>
                      <input
                        id="room-code-input"
                        type="text"
                        required
                        maxLength={4}
                        placeholder="ABCD"
                        value={roomCode}
                        onChange={(e) => {
                          setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                          if (errorMessage) onClearError();
                        }}
                        className="w-full min-h-[46px] px-4 rounded-xl bg-[#111318] border border-white/15 text-white font-mono uppercase tracking-[0.2em] placeholder:text-slate-500 placeholder:tracking-normal focus:outline-none focus:border-[#E11D48] text-sm"
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4 pt-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-display text-xs font-bold ${avatarStyle.bg} ${avatarStyle.text}`}
                    >
                      {getInitials(name || 'You')}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {AVATAR_PALETTE.map((swatch, idx) => (
                        <button
                          key={swatch.label}
                          type="button"
                          onClick={() => setAvatarIndex(idx)}
                          aria-label={`Badge color ${swatch.label}`}
                          className={`w-6 h-6 rounded-md transition-transform ${swatch.bg} ${
                            avatarIndex === idx
                              ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1A1E26] scale-105'
                              : 'opacity-55 hover:opacity-100'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#E11D48]/15 border border-[#E11D48]/40 px-4 py-3 text-sm text-rose-200"
                  >
                    {errorMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    !name.trim() ||
                    (mode === 'join' && roomCode.trim().length < 4)
                  }
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-50 disabled:pointer-events-none text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2"
                >
                  {mode === 'host' ? (
                    <>
                      <QrCode className="w-4 h-4" />
                      {isSubmitting ? 'Creating room…' : 'Create Room & Show QR Code'}
                    </>
                  ) : (
                    <>
                      <Users className="w-4 h-4" />
                      {isSubmitting ? 'Joining room…' : 'Join Lobby'}
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Right Column Editorial Tabletop Visual */}
          <div className="lg:col-span-6 flex">
            <div className="relative w-full rounded-2xl overflow-hidden border border-white/10 bg-[#1A1E26] min-h-[300px] lg:h-full">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMAGE}
                  alt="Overhead view of fanned ivory word cards and a single crimson imposter card on a dark tabletop"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-10 bg-gradient-to-br from-[#1A1E26] to-[#111318] text-center">
                  <div className="w-20 h-28 rounded-xl bg-[#F7F5F0] text-[#111318] font-display font-bold flex items-center justify-center shadow-lg -rotate-6 mb-4">
                    Word
                  </div>
                  <p className="text-sm text-slate-400">One hidden outlier in every deck</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-6">
                <p className="text-sm font-medium text-white">
                  Zero app downloads. Zero logins.
                </p>
                <p className="text-xs text-slate-300 mt-1">
                  Every phone connects over a live room link and keeps its secret card face-down until held.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How a Round Plays */}
        <section id="how-it-works" className="py-12 border-t border-white/10">
          <div className="mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              How a round plays
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Designed for living rooms, dinner tables, and remote voice calls alike.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-2">
              <h3 className="font-display text-lg font-semibold text-white">
                01. Scan to enter the lobby
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                The host starts a room and displays the QR code. Everyone scans with their phone
                camera to join the live roster in seconds.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-lg font-semibold text-white">
                02. Hold to peek your role
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Press and hold your face-down card to view the secret word. Release to hide it
                immediately. One player sees only the Imposter card.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-lg font-semibold text-white">
                03. Trade clues and vote
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Go around the circle giving careful one-word clues. Debate who sounds uncertain,
                cast private votes, and see if the Imposter can steal the round with a final word guess.
              </p>
            </div>
          </div>
        </section>

        {/* Word Packs Preview */}
        <section id="word-packs" className="py-12 border-t border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Curated word packs
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Pick a default pack before hosting, or write a custom word list inside the lobby.
              </p>
            </div>
            <p className="text-xs text-slate-400 tabular-nums">
              Selected for new rooms:{' '}
              <span className="text-white font-medium">
                {playableCategories.find((c) => c.id === preferredCategory)?.name}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {playableCategories.map((pack) => {
              const selected = preferredCategory === pack.id;
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => setPreferredCategory(pack.id)}
                  className={`text-left p-5 rounded-xl border transition-colors ${
                    selected
                      ? 'bg-[#222834] border-[#E11D48] text-white'
                      : 'bg-[#1A1E26] border-white/10 hover:border-white/25 text-slate-200'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-display font-semibold text-base text-white">
                      {pack.name}
                    </span>
                    <span className="text-xs text-slate-400 tabular-nums shrink-0">
                      {pack.wordCount} words
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    {pack.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Table Rules */}
        <section id="rules" className="py-12 border-t border-white/10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm text-slate-400">
            <div>
              <h3 className="font-display text-lg font-semibold text-white mb-2">
                Scoring & Win Conditions
              </h3>
              <p className="leading-relaxed">
                Civilians earn 1 point when the Imposter is caught, plus 1 bonus point for casting
                a vote on the actual Imposter. The Imposter earns 2 points by avoiding elimination,
                forcing a tie, or correctly guessing the secret word after being caught.
              </p>
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-white mb-2">
                True Role Privacy
              </h3>
              <p className="leading-relaxed">
                Word assignment happens strictly on the room server. The Imposter&apos;s device
                never receives the secret word during active play, and hold-to-reveal cards protect
                your screen from glances at the table.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 py-8 mt-4">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>Outlier · Social Deduction Word Game</span>
          <span>Play together on any phone, tablet, or desktop browser</span>
        </div>
      </footer>
    </div>
  );
}
