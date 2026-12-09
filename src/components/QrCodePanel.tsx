import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ExternalLink, Maximize2, X } from 'lucide-react';
import { buildRoomInviteUrl } from '../lib/socket';

interface QrCodePanelProps {
  roomCode: string;
  playerCount: number;
}

export function QrCodePanel({ roomCode, playerCount }: QrCodePanelProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const inviteUrl = buildRoomInviteUrl(roomCode);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(inviteUrl, {
      errorCorrectionLevel: 'M',
      margin: 3,
      width: 360,
      color: {
        dark: '#111318',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [inviteUrl]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy via temporary input
      const el = document.createElement('input');
      el.value = inviteUrl;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>
      <section className="bg-[#1A1E26] border border-white/10 rounded-2xl p-6">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-white">Scan to join lobby</h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Point any phone camera at this QR code to enter directly.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:text-white hover:bg-white/5 transition-colors shrink-0"
            aria-label="Show full-screen QR code"
            title="Show full-screen QR code"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="group relative bg-white rounded-xl p-3 shrink-0 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
            aria-label="Expand scannable QR code"
          >
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code to join room ${roomCode}`}
                className="w-44 h-44 sm:w-48 sm:h-48 block rounded-md"
              />
            ) : (
              <div className="w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center bg-slate-100 rounded-md text-slate-500 text-xs">
                Generating QR…
              </div>
            )}
          </button>

          <div className="flex-1 w-full space-y-4 text-center sm:text-left">
            <div>
              <p className="text-xs text-slate-400">Room code</p>
              <p className="font-mono text-4xl sm:text-5xl font-bold tracking-[0.2em] text-white tabular-nums mt-1">
                {roomCode}
              </p>
              <p className="text-xs text-slate-400 mt-2">
                {playerCount} {playerCount === 1 ? 'player' : 'players'} in room
                <span aria-hidden="true"> · </span>
                No account required
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCopyLink}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-white text-[#111318] font-medium text-sm hover:bg-slate-200 active:scale-[0.98] transition-all inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    Link copied
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy invite link
                  </>
                )}
              </button>

              <a
                href={inviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2 rounded-lg border border-white/15 text-slate-200 font-medium text-sm hover:bg-white/5 hover:text-white transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-4 h-4" />
                Open player tab
              </a>
            </div>
          </div>
        </div>
      </section>

      {expanded && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Full-screen room QR code"
          onClick={() => setExpanded(false)}
        >
          <div
            className="bg-[#1A1E26] border border-white/15 rounded-2xl p-8 max-w-md w-full text-center relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="absolute top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close full-screen QR code"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-semibold text-white">Scan to join room</h3>
            <p className="font-mono text-4xl font-bold tracking-[0.22em] text-white tabular-nums mt-2 mb-6">
              {roomCode}
            </p>

            <div className="bg-white rounded-2xl p-4 inline-block mx-auto">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt={`Large QR code for room ${roomCode}`}
                  className="w-64 h-64 sm:w-72 sm:h-72 block"
                />
              )}
            </div>

            <p className="text-xs text-slate-400 mt-5 break-all">{inviteUrl}</p>
          </div>
        </div>
      )}
    </>
  );
}
