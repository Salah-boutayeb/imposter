import { useEffect, useState } from 'react';
import { Eye, EyeOff, Fingerprint } from 'lucide-react';
import type { PrivatePlayerSecret } from '../shared/types';
import { playCardFlipSound } from '../lib/sound';

const CARD_BACK_IMAGE = '/src/assets/images/card_back_pattern_1796777696538.jpg';
const IMPOSTER_EMBLEM_IMAGE = '/src/assets/images/imposter_emblem_1796777696599.jpg';

interface SecretCardProps {
  secret: PrivatePlayerSecret | null;
  onFirstReveal?: () => void;
  compact?: boolean;
}

export function SecretCard({ secret, onFirstReveal, compact = false }: SecretCardProps) {
  const [isRevealed, setIsRevealed] = useState(false);
  const [hasPeekedOnce, setHasPeekedOnce] = useState(false);
  const [backImgFailed, setBackImgFailed] = useState(false);
  const [emblemImgFailed, setEmblemImgFailed] = useState(false);

  useEffect(() => {
    setIsRevealed(false);
    setHasPeekedOnce(false);
  }, [secret?.roundNumber]);

  const startReveal = () => {
    if (!isRevealed) {
      playCardFlipSound();
      setIsRevealed(true);
      if (!hasPeekedOnce) {
        setHasPeekedOnce(true);
        onFirstReveal?.();
      }
    }
  };

  const stopReveal = () => {
    if (isRevealed) {
      setIsRevealed(false);
    }
  };

  if (!secret) {
    return (
      <div className="w-full max-w-sm mx-auto aspect-[3/4] rounded-2xl bg-[#1A1E26] border border-white/10 flex items-center justify-center p-6 text-center text-sm text-slate-400">
        Dealing your secret card…
      </div>
    );
  }

  if (secret.role === 'spectator') {
    return (
      <div className="w-full max-w-sm mx-auto rounded-2xl bg-[#1A1E26] border border-white/10 p-8 text-center space-y-3">
        <p className="text-xs text-slate-400">Spectator seat</p>
        <h3 className="font-display text-2xl font-bold text-white">Watching this round</h3>
        <p className="text-sm text-slate-400 leading-relaxed">
          You joined while a round was already in progress. You will automatically receive a secret
          card when the next round begins.
        </p>
      </div>
    );
  }

  const isImposter = secret.role === 'imposter';

  return (
    <div className={`w-full mx-auto ${compact ? 'max-w-xs' : 'max-w-sm'}`}>
      <div
        role="button"
        tabIndex={0}
        aria-label={
          isRevealed
            ? 'Secret card revealed. Release to hide.'
            : 'Press and hold to reveal your secret card'
        }
        onPointerDown={(e) => {
          e.preventDefault();
          startReveal();
        }}
        onPointerUp={stopReveal}
        onPointerLeave={stopReveal}
        onPointerCancel={stopReveal}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
            e.preventDefault();
            startReveal();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            stopReveal();
          }
        }}
        className="card-perspective w-full aspect-[3/4] cursor-pointer select-none touch-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D48] rounded-2xl"
      >
        <div className={`card-inner relative w-full h-full ${isRevealed ? 'is-flipped' : ''}`}>
          {/* FRONT FACE: Face-down privacy cover */}
          <div className="card-face absolute inset-0 rounded-2xl overflow-hidden border border-white/15 bg-[#161922] shadow-xl">
            {!backImgFailed ? (
              <img
                src={CARD_BACK_IMAGE}
                alt="Face-down secret card back"
                referrerPolicy="no-referrer"
                onError={() => setBackImgFailed(true)}
                className="w-full h-full object-cover opacity-85 pointer-events-none"
                draggable={false}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#1E2430] via-[#141820] to-[#0F1117]" />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/45 flex flex-col items-center justify-between p-6 text-center">
              <div className="text-xs font-medium text-amber-200/80 tracking-wide">
                Round {secret.roundNumber} · Private Card
              </div>

              <div className="space-y-3">
                <div className="w-14 h-14 mx-auto rounded-full bg-black/55 border border-amber-200/30 flex items-center justify-center text-amber-100">
                  <Fingerprint className="w-7 h-7" />
                </div>
                <div>
                  <p className="font-display text-xl font-bold text-white">
                    Press and hold to peek
                  </p>
                  <p className="text-xs text-slate-300 mt-1">
                    Release immediately hides your card from neighbors
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                <Eye className="w-3.5 h-3.5" />
                <span>Hold screen or Spacebar</span>
              </div>
            </div>
          </div>

          {/* BACK FACE: Revealed Role & Word */}
          {isImposter ? (
            <div className="card-face card-face-back absolute inset-0 rounded-2xl overflow-hidden border-2 border-[#E11D48] bg-[#1B0F13] shadow-2xl flex flex-col justify-between p-6 text-center">
              <div className="text-xs text-rose-300 font-medium">
                Round {secret.roundNumber} · Your Role
              </div>

              <div className="flex flex-col items-center space-y-4">
                <div className="w-28 h-28 rounded-2xl overflow-hidden border border-[#E11D48]/40 bg-[#111318] shrink-0">
                  {!emblemImgFailed ? (
                    <img
                      src={IMPOSTER_EMBLEM_IMAGE}
                      alt="Imposter fox mask emblem"
                      referrerPolicy="no-referrer"
                      onError={() => setEmblemImgFailed(true)}
                      className="w-full h-full object-cover pointer-events-none"
                      draggable={false}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#E11D48]">
                      <EyeOff className="w-10 h-10" />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-display text-3xl font-bold text-white">
                    You are the Imposter
                  </h3>
                  <p className="text-sm text-rose-200/90">
                    {secret.categoryName ? (
                      <>
                        Category hint:{' '}
                        <span className="font-semibold text-white">{secret.categoryName}</span>
                      </>
                    ) : (
                      'No category hint this round'
                    )}
                  </p>
                </div>

                {secret.fellowImposters.length > 0 && (
                  <p className="text-xs text-rose-200/80">
                    Partner imposter: <span className="text-white font-medium">{secret.fellowImposters.join(', ')}</span>
                  </p>
                )}
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                Blend in with plausible clues and figure out the table&apos;s secret word.
              </p>
            </div>
          ) : (
            <div className="card-face card-face-back absolute inset-0 rounded-2xl overflow-hidden border border-[#E5E0D5] bg-[#F7F5F0] text-[#111318] shadow-2xl flex flex-col justify-between p-6 text-center">
              <div className="text-xs text-slate-600 font-medium">
                {secret.categoryName || 'Secret Word'} · Civilian
              </div>

              <div className="space-y-3 py-4">
                <p className="text-xs font-medium text-slate-500">Your secret word is</p>
                <h3 className="font-display text-4xl sm:text-[2.6rem] font-bold tracking-tight text-[#111318] leading-tight break-words px-2">
                  {secret.word}
                </h3>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Give subtle clues that prove you know the word without revealing it to the Imposter.
              </p>
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-slate-400 mt-3">
        {isRevealed ? 'Release to conceal card' : 'Press and hold card to view'}
      </p>
    </div>
  );
}
