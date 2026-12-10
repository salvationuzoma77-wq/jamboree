import type { ReactNode } from 'react';

export type EmptyStateVariant = 'search' | 'schedule' | 'inbox' | 'auth' | 'organiser';

interface EmptyStateProps {
  variant: EmptyStateVariant;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: ReactNode;
  actionDisabled?: boolean;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
}

function EmptyIllustration({ variant }: { variant: EmptyStateVariant }) {
  if (variant === 'search') {
    return (
      <svg
        viewBox="0 0 160 120"
        className="w-36 h-28 mx-auto"
        fill="none"
        aria-hidden="true"
      >
        <ellipse cx="80" cy="108" rx="56" ry="7" fill="#E2E8F0" opacity="0.65" />
        <rect x="28" y="22" width="84" height="72" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
        <path d="M28 36C28 28.268 34.268 22 42 22H98C105.732 22 112 28.268 112 36V44H28V36Z" fill="#E0F2FE" />
        <rect x="46" y="14" width="6" height="16" rx="3" fill="#0284C7" />
        <rect x="88" y="14" width="6" height="16" rx="3" fill="#0284C7" />
        <rect x="40" y="54" width="38" height="7" rx="3.5" fill="#CBD5E1" />
        <rect x="40" y="68" width="26" height="7" rx="3.5" fill="#E2E8F0" />
        <circle cx="110" cy="70" r="22" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2.5" />
        <circle cx="110" cy="70" r="14" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
        <path d="M121 81L133 93" stroke="#0284C7" strokeWidth="4" strokeLinecap="round" />
        <path d="M105 66L115 74M115 66L105 74" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (variant === 'inbox') {
    return (
      <svg
        viewBox="0 0 160 120"
        className="w-36 h-28 mx-auto"
        fill="none"
        aria-hidden="true"
      >
        <ellipse cx="80" cy="108" rx="54" ry="7" fill="#E2E8F0" opacity="0.65" />
        <rect x="26" y="34" width="108" height="62" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
        <path d="M28 42L80 74L132 42" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="46" y="18" width="68" height="36" rx="10" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="2" />
        <rect x="58" y="28" width="44" height="6" rx="3" fill="#0284C7" opacity="0.7" />
        <rect x="58" y="39" width="28" height="5" rx="2.5" fill="#0284C7" opacity="0.35" />
        <circle cx="124" cy="30" r="13" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
        <path d="M124 24V31L128 33" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (variant === 'schedule') {
    return (
      <svg
        viewBox="0 0 160 120"
        className="w-36 h-28 mx-auto"
        fill="none"
        aria-hidden="true"
      >
        <ellipse cx="80" cy="108" rx="54" ry="7" fill="#E2E8F0" opacity="0.65" />
        <rect x="30" y="22" width="100" height="76" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
        <path d="M52 22V98" stroke="#E2E8F0" strokeWidth="2" />
        <rect x="64" y="38" width="50" height="8" rx="4" fill="#E0F2FE" />
        <rect x="64" y="54" width="42" height="7" rx="3.5" fill="#E2E8F0" />
        <rect x="64" y="69" width="32" height="7" rx="3.5" fill="#E2E8F0" />
        <path d="M104 16H122V44L113 37L104 44V16Z" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="41" cy="40" r="4" fill="#0284C7" />
        <circle cx="41" cy="58" r="4" fill="#BAE6FD" />
        <circle cx="41" cy="76" r="4" fill="#BAE6FD" />
      </svg>
    );
  }

  if (variant === 'organiser') {
    return (
      <svg
        viewBox="0 0 160 120"
        className="w-36 h-28 mx-auto"
        fill="none"
        aria-hidden="true"
      >
        <ellipse cx="80" cy="108" rx="54" ry="7" fill="#E2E8F0" opacity="0.65" />
        <rect x="36" y="24" width="88" height="74" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
        <rect x="62" y="16" width="36" height="14" rx="7" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
        <rect x="52" y="44" width="56" height="8" rx="4" fill="#E0F2FE" />
        <rect x="52" y="60" width="44" height="7" rx="3.5" fill="#E2E8F0" />
        <rect x="52" y="75" width="32" height="7" rx="3.5" fill="#E2E8F0" />
        <circle cx="118" cy="78" r="16" fill="#0284C7" />
        <path d="M118 71V85M111 78H125" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  // 'auth'
  return (
    <svg
      viewBox="0 0 160 120"
      className="w-36 h-28 mx-auto"
      fill="none"
      aria-hidden="true"
    >
      <ellipse cx="80" cy="108" rx="54" ry="7" fill="#E2E8F0" opacity="0.65" />
      <rect x="32" y="24" width="96" height="72" rx="16" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      <circle cx="62" cy="54" r="14" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
      <circle cx="62" cy="50" r="5" fill="#0284C7" />
      <path d="M52 63C54.5 58.5 58 57 62 57C66 57 69.5 58.5 72 63" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
      <rect x="84" y="45" width="30" height="7" rx="3.5" fill="#CBD5E1" />
      <rect x="84" y="58" width="22" height="6" rx="3" fill="#E2E8F0" />
      <rect x="48" y="76" width="64" height="8" rx="4" fill="#FEF3C7" />
    </svg>
  );
}

export function EmptyState({
  variant,
  title,
  description,
  actionLabel,
  onAction,
  actionIcon,
  actionDisabled = false,
  secondaryLabel,
  onSecondaryAction,
}: EmptyStateProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 px-6 py-10 sm:px-12 sm:py-14 text-center shadow-xs">
      <EmptyIllustration variant={variant} />

      <h3 className="font-display mt-4 text-xl sm:text-2xl font-bold text-slate-900 text-balance">
        {title}
      </h3>

      <p className="mt-2.5 text-[15px] sm:text-base text-slate-600 leading-relaxed max-w-md mx-auto">
        {description}
      </p>

      {(actionLabel || secondaryLabel) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {actionLabel && onAction && (
            <button
              type="button"
              disabled={actionDisabled}
              onClick={onAction}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer shadow-xs"
            >
              {actionIcon}
              <span>{actionLabel}</span>
            </button>
          )}

          {secondaryLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
