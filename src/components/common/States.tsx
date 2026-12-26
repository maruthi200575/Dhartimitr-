import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export function LoadingBlock({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 animate-pulse" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-16 bg-dm-surface rounded-xl border border-dm-border"
        />
      ))}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-dm-danger-bg border border-dm-danger-border rounded-xl text-dm-danger-text text-sm">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-dm-surface border border-dm-danger-border rounded-lg hover:bg-[#FEE2E2] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-dm-surface border border-dm-border rounded-2xl">
      <div className="w-12 h-12 rounded-xl bg-dm-light text-dm-accent-soft flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-dm-ink">{title}</h3>
      <p className="text-sm text-dm-muted mt-1 max-w-md">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 px-5 py-2.5 min-h-[44px] text-sm font-semibold bg-dm-primary text-white rounded-xl hover:bg-dm-dark transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
