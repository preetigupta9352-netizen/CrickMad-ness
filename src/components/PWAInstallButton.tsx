import { useState } from 'react';
import { Check, Copy, Download, Monitor, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  onInstalled?: () => void;
}

export default function PWAInstallButton({
  compact = false,
  onInstalled,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isMobile, isInIframe, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const result = await install();
      if (result === 'accepted') {
        onInstalled?.();
      }
      return;
    }
    setShowGuide(true);
  };

  const handleCopyLink = () => {
    const url = window.location.origin;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 1800);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        title="Install CrickMad-ness on Mobile or PC"
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#1C1626] font-semibold text-white hover:border-[#FF6B35] hover:bg-[#261D33] transition-all cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'h-9 px-2.5 sm:px-3 text-xs' : 'h-10 px-4 text-sm'
        }`}
      >
        <Download className="h-3.5 w-3.5 text-[#FFB156]" />
        <span className={compact ? 'hidden sm:inline' : ''}>Install App</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#14101C] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/aistudio/image_0ba71723.png"
                  alt="CrickMad-ness logo"
                  className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-[#FF2E7E]/40"
                />
                <div>
                  <h3
                    id="install-guide-title"
                    className="font-display text-lg font-bold text-white"
                  >
                    Install CrickMad-ness
                  </h3>
                  <p className="text-xs text-[#A69BB3]">
                    Direct app icon for Phone &amp; PC
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A69BB3] hover:bg-white/5 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm text-[#D8CFE2]">
              {isInIframe && (
                <div className="rounded-xl border border-[#FF6B35]/35 bg-[#FF6B35]/10 p-3.5 text-xs leading-relaxed text-[#FFE3C2]">
                  Browser previews inside embedded frames block direct one-click
                  installation. Copy or open the app URL in its own browser tab,
                  then tap <strong className="text-white">Install App</strong> to
                  install directly to your device.
                </div>
              )}

              {isIOS ? (
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0810] p-4 space-y-2">
                  <p className="flex items-center gap-2 text-xs font-semibold text-[#FFB156]">
                    <Smartphone className="h-4 w-4" />
                    iPhone &amp; iPad (Safari)
                  </p>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#D8CFE2]">
                    <li>
                      Tap the <strong className="text-white">Share</strong>{' '}
                      button in the Safari toolbar.
                    </li>
                    <li>
                      Scroll down and tap{' '}
                      <strong className="text-white">Add to Home Screen</strong>.
                    </li>
                    <li>
                      Tap <strong className="text-white">Add</strong> to launch
                      CrickMad-ness full screen.
                    </li>
                  </ol>
                </div>
              ) : isMobile ? (
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0810] p-4 space-y-2">
                  <p className="flex items-center gap-2 text-xs font-semibold text-[#FFB156]">
                    <Smartphone className="h-4 w-4" />
                    Android (Chrome / Edge)
                  </p>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#D8CFE2]">
                    <li>
                      Open this link directly in{' '}
                      <strong className="text-white">Chrome</strong> or{' '}
                      <strong className="text-white">Edge</strong>.
                    </li>
                    <li>
                      Tap <strong className="text-white">Install App</strong> or
                      open the <strong className="text-white">⋮ menu</strong> →{' '}
                      <strong className="text-white">Install app</strong>.
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0810] p-4 space-y-2">
                  <p className="flex items-center gap-2 text-xs font-semibold text-[#FFB156]">
                    <Monitor className="h-4 w-4" />
                    Windows / Mac / Linux (Chrome / Edge)
                  </p>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#D8CFE2]">
                    <li>
                      Open CrickMad-ness in a full browser tab (not an embedded
                      frame).
                    </li>
                    <li>
                      Click <strong className="text-white">Install App</strong>{' '}
                      in the header or the{' '}
                      <strong className="text-white">install icon</strong> on
                      the right side of the address bar.
                    </li>
                  </ol>
                </div>
              )}

              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0B0810] px-3 py-2">
                <span className="flex-1 truncate font-mono text-xs text-[#A69BB3]">
                  {window.location.origin}
                </span>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-[#1C1626] px-2.5 text-xs font-semibold text-white hover:bg-[#261D33] cursor-pointer"
                >
                  {copiedUrl ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedUrl ? 'Copied' : 'Copy URL'}
                </button>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <a
                href={window.location.origin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center rounded-lg px-4 text-xs font-semibold text-white vice-gradient hover:brightness-110"
              >
                Open Direct Tab
              </a>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="h-10 rounded-lg border border-white/10 px-4 text-xs font-medium text-[#A69BB3] hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
