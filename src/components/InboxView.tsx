import { useState } from 'react';
import {
  CalendarPlus,
  Check,
  Clock,
  ExternalLink,
  LogIn,
  Mail,
  MapPin,
  Trash2,
} from 'lucide-react';
import { CATEGORY_ACCENTS } from '../data/sampleEvents';
import { InboxAlert } from '../types/event';
import { EmptyState } from './EmptyState';

export interface InboxSyncNotice {
  message: string;
  links?: { label: string; url: string }[];
}

interface InboxViewProps {
  isAuthenticated: boolean;
  signingIn: boolean;
  alerts: InboxAlert[];
  syncingAlertId: string | null;
  syncNotice?: InboxSyncNotice | null;
  onDismissSyncNotice?: () => void;
  onSignIn: () => void;
  onBrowseAll: () => void;
  onMarkRead: (alertId: string, read: boolean) => Promise<void>;
  onDeleteAlert: (alertId: string) => Promise<void>;
  onRetrySync: (alert: InboxAlert) => Promise<void>;
}

function formatAlertTime(ms: number): string {
  if (!ms) return 'Just now';
  return new Date(ms).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function InboxView({
  isAuthenticated,
  signingIn,
  alerts,
  syncingAlertId,
  syncNotice,
  onDismissSyncNotice,
  onSignIn,
  onBrowseAll,
  onMarkRead,
  onDeleteAlert,
  onRetrySync,
}: InboxViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (!isAuthenticated) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <EmptyState
          variant="auth"
          title="Sign in to view your Inbox"
          description="Every time you register for an Oakridge High event, your confirmation details, email delivery status, and Google Calendar reminder link appear right here."
          actionLabel={signingIn ? 'Signing in...' : 'Sign in with Google'}
          actionIcon={<LogIn className="w-4 h-4" aria-hidden="true" />}
          actionDisabled={signingIn}
          onAction={onSignIn}
        />
      </section>
    );
  }

  const unreadCount = alerts.filter((a) => !a.read).length;

  const handleConfirmDelete = async (alertId: string) => {
    setDeletingId(alertId);
    try {
      await onDeleteAlert(alertId);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            Event Alerts Inbox
          </h1>
          <p className="mt-1.5 text-[15px] text-slate-600 tabular-nums">
            {alerts.length} confirmation {alerts.length === 1 ? 'message' : 'messages'}
            {unreadCount > 0 ? ` · ${unreadCount} unread` : ''}
          </p>
        </div>
      </div>

      {syncNotice && (
        <div
          role="alert"
          className="mt-5 rounded-2xl bg-amber-50 border border-amber-200 p-4 sm:p-5 text-amber-950 text-xs sm:text-sm space-y-2"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="font-medium leading-relaxed">{syncNotice.message}</p>
            {onDismissSyncNotice && (
              <button
                type="button"
                onClick={onDismissSyncNotice}
                className="text-xs font-semibold text-amber-800 hover:text-amber-950 shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            )}
          </div>
          {syncNotice.links && syncNotice.links.length > 0 && (
            <div className="flex flex-wrap items-center gap-4 pt-1">
              {syncNotice.links.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline"
                >
                  <span>{link.label}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {alerts.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            variant="inbox"
            title="Your event inbox is empty"
            description="Register for an upcoming Oakridge High activity to receive confirmation details here and sync reminders to your Gmail and Google Calendar."
            actionLabel="Browse Events"
            onAction={onBrowseAll}
          />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {alerts.map((alert) => {
            const accent = CATEGORY_ACCENTS[alert.category];
            const isConfirmingDelete = confirmDeleteId === alert.id;
            const needsSync = !alert.emailSent || !alert.calendarSynced;

            return (
              <article
                key={alert.id}
                className={`rounded-2xl border p-6 sm:p-7 transition-colors ${
                  alert.read
                    ? 'bg-white border-slate-200/90'
                    : 'bg-sky-50/40 border-sky-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0">
                    {/* Unboxed Metadata */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-semibold">
                      {!alert.read && (
                        <>
                          <span className="text-sky-700 font-bold">Unread</span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                        </>
                      )}
                      <span className={accent.text}>{alert.category}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-600 font-medium tabular-nums">
                        {formatAlertTime(alert.createdAtMs)}
                      </span>
                    </div>

                    <h2 className="font-display mt-2 text-lg sm:text-xl font-bold text-slate-900">
                      Registration Confirmed: {alert.eventTitle}
                    </h2>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] sm:text-sm text-slate-600">
                      <span className="tabular-nums font-medium text-slate-800">
                        {alert.eventDate}
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Clock className="w-4 h-4 text-amber-500" aria-hidden="true" />
                        {alert.timeLabel}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-sky-600" aria-hidden="true" />
                        {alert.location}
                      </span>
                    </div>

                    <p className="mt-3.5 text-[15px] text-slate-600 leading-[1.6]">
                      Registered as <span className="font-semibold text-slate-800">{alert.studentName}</span> ({alert.grade}) · Confirmation email target:{' '}
                      <span className="font-medium text-slate-800">{alert.recipientEmail}</span>
                    </p>

                    {/* Delivery Status Summary (Unboxed Text) */}
                    <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] font-semibold">
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          alert.emailSent ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        <Mail className="w-4 h-4" aria-hidden="true" />
                        {alert.emailSent ? 'Gmail Alert Sent' : 'Gmail Alert Not Sent'}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          alert.calendarSynced ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                        {alert.calendarSynced
                          ? 'Google Calendar Reminder Set (1 day & 30 min prior)'
                          : 'Not Added to Calendar'}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2 shrink-0 pt-2 sm:pt-0">
                    {alert.calendarHtmlLink && (
                      <a
                        href={alert.calendarHtmlLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-4 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-[13px] sm:text-sm font-semibold transition-colors whitespace-nowrap"
                      >
                        <span>Open in Calendar</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}

                    {needsSync && (
                      <button
                        type="button"
                        disabled={syncingAlertId === alert.id}
                        onClick={() => onRetrySync(alert)}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-4 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-[13px] sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {syncingAlertId === alert.id ? 'Syncing...' : 'Send Email & Calendar'}
                        </span>
                      </button>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onMarkRead(alert.id, !alert.read)}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{alert.read ? 'Mark unread' : 'Mark read'}</span>
                      </button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingId === alert.id}
                            onClick={() => handleConfirmDelete(alert.id)}
                            className="min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-semibold cursor-pointer"
                          >
                            {deletingId === alert.id ? 'Removing...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-[13px] font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(alert.id)}
                          aria-label={`Remove inbox alert for ${alert.eventTitle}`}
                          className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-500 hover:text-rose-700 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
