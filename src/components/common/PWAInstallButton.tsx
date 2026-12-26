import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall.ts';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, inWebView, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Hide when already running as an installed app or inside Appilix Android WebView
  if (isInstalled || inWebView) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-dm-border bg-dm-light hover:bg-dm-primary hover:text-white hover:border-dm-primary text-dm-accent text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'min-h-[34px] px-2.5' : 'min-h-[36px] px-3'
        }`}
        aria-label="Install DhartiMitr app"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{compact ? 'App' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-dm-border bg-dm-light hover:bg-dm-surface text-dm-accent text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'min-h-[34px] px-2.5' : 'min-h-[36px] px-3'
          }`}
          aria-label="Install DhartiMitr on iOS"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{compact ? 'App' : 'Install App'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-2xl bg-dm-surface border border-dm-border p-6 shadow-xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-bold text-dm-ink">
                  Install DhartiMitr on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg text-dm-muted hover:bg-dm-bg cursor-pointer"
                  aria-label="Close install guide"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-dm-muted space-y-2 leading-relaxed list-decimal list-inside">
                <li>
                  Tap the{' '}
                  <span className="inline-flex items-center gap-1 font-semibold text-dm-ink">
                    <Share className="w-3.5 h-3.5" aria-hidden="true" /> Share
                  </span>{' '}
                  button in Safari.
                </li>
                <li>
                  Scroll down and tap <strong className="text-dm-ink">Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong className="text-dm-ink">Add</strong> to launch DhartiMitr like an app.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[42px] rounded-xl bg-dm-dark hover:bg-dm-dark-hover text-white text-sm font-semibold cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
