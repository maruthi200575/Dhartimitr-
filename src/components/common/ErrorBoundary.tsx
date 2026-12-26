import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message =
      error instanceof Error
        ? error.message
        : 'An unexpected issue occurred while displaying this screen.';
    return { hasError: true, message };
  }

  componentDidCatch(error: unknown) {
    console.error('DhartiMitr UI boundary caught error:', error);
  }

  private handleReload = () => {
    try {
      this.setState({ hasError: false, message: '' });
      window.location.reload();
    } catch {
      window.location.href = '/';
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-dm-bg text-dm-ink flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-dm-surface border border-dm-border rounded-3xl p-7 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-dm-light text-dm-accent flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-dm-ink">Something went wrong</h1>
          <p className="text-sm text-dm-muted leading-relaxed">
            DhartiMitr paused this view to prevent a crash. Tap below to reload safely.
          </p>
          {this.state.message && (
            <p className="text-xs text-dm-muted-dim bg-dm-bg border border-dm-border rounded-xl px-3 py-2 break-words">
              {this.state.message}
            </p>
          )}
          <button
            type="button"
            onClick={this.handleReload}
            className="w-full min-h-[46px] px-5 bg-dm-dark hover:bg-dm-dark-hover text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Reload DhartiMitr</span>
          </button>
        </div>
      </div>
    );
  }
}
