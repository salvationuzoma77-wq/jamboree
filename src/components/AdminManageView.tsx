import { useEffect, useState } from 'react';
import { ChevronDown, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { CATEGORY_ACCENTS } from '../data/sampleEvents';
import { subscribeEventAttendees } from '../services/eventsService';
import { CampusEvent, EventAttendee, formatSpotsLeftLabel } from '../types/event';
import { EmptyState } from './EmptyState';

interface AdminManageViewProps {
  events: CampusEvent[];
  hasSampleFallbackOnly: boolean;
  seeding: boolean;
  onSeedSampleEvents: () => void;
  onCreateNew: () => void;
  onEdit: (event: CampusEvent) => void;
  onDelete: (eventId: string) => Promise<void>;
  onRemoveAttendee: (event: CampusEvent, attendee: EventAttendee) => Promise<void>;
}

interface EventAttendeeRosterProps {
  event: CampusEvent;
  onRemoveAttendee: (event: CampusEvent, attendee: EventAttendee) => Promise<void>;
}

function EventAttendeeRoster({ event, onRemoveAttendee }: EventAttendeeRosterProps) {
  const [attendees, setAttendees] = useState<EventAttendee[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirmRemoveUid, setConfirmRemoveUid] = useState<string | null>(null);
  const [removingUid, setRemovingUid] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setLoadError(null);
    const unsubscribe = subscribeEventAttendees(
      event.id,
      (list) => {
        setAttendees(list);
        setLoading(false);
        setLoadError(null);
      },
      () => {
        setLoadError('Unable to load registered attendees right now.');
        setLoading(false);
      },
    );
    return unsubscribe;
  }, [event.id]);

  const handleConfirmRemove = async (attendee: EventAttendee) => {
    setRemovingUid(attendee.userId);
    try {
      await onRemoveAttendee(event, attendee);
      setConfirmRemoveUid(null);
    } finally {
      setRemovingUid(null);
    }
  };

  return (
    <div className="border-t border-slate-200/80 bg-slate-50/70 px-5 sm:px-6 py-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/70">
        <div className="flex items-center gap-2 text-[13px] sm:text-sm font-semibold text-slate-800">
          <Users className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
          <span>Registered Attendees</span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-900 tabular-nums">
            {loading ? `${event.rsvpCount} total` : `${attendees.length} total`}
          </span>
        </div>

        <span className="text-[13px] text-slate-600 tabular-nums">
          {event.rsvpCount} / {event.capacity} capacity · {formatSpotsLeftLabel(event)}
        </span>
      </div>

      {loading ? (
        <div className="py-4 space-y-2.5 animate-pulse">
          <div className="h-10 rounded-lg bg-slate-200/70" />
          <div className="h-10 rounded-lg bg-slate-200/70" />
        </div>
      ) : loadError ? (
        <p className="py-4 text-sm text-rose-700 font-medium">{loadError}</p>
      ) : attendees.length === 0 ? (
        <p className="py-4 text-[15px] text-slate-600">
          No students have registered for this event yet.
        </p>
      ) : (
        <div className="mt-2">
          <div className="hidden md:grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.5fr)_120px_170px] gap-4 py-2.5 text-[13px] font-semibold text-slate-500 border-b border-slate-200/70">
            <span>Name</span>
            <span>Email</span>
            <span>Grade</span>
            <span className="text-right">Action</span>
          </div>

          <div className="divide-y divide-slate-200/70">
            {attendees.map((attendee) => {
              const isConfirming = confirmRemoveUid === attendee.userId;
              const isRemoving = removingUid === attendee.userId;

              return (
                <div
                  key={attendee.userId}
                  className="py-3.5 flex flex-col md:grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.5fr)_120px_170px] md:items-center gap-2 md:gap-4 text-[15px]"
                >
                  <div className="min-w-0 font-semibold text-slate-900 truncate">
                    {attendee.studentName}
                  </div>

                  <div className="min-w-0 text-sm text-slate-600 break-all md:truncate">
                    {attendee.studentEmail}
                  </div>

                  <div className="text-sm text-slate-600 tabular-nums whitespace-nowrap">
                    {attendee.grade}
                  </div>

                  <div className="flex items-center md:justify-end gap-2 pt-1.5 md:pt-0">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          disabled={isRemoving}
                          onClick={() => handleConfirmRemove(attendee)}
                          className="inline-flex items-center justify-center min-h-[44px] sm:min-h-[38px] px-3.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {isRemoving ? 'Removing...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          disabled={isRemoving}
                          onClick={() => setConfirmRemoveUid(null)}
                          className="inline-flex items-center justify-center min-h-[44px] sm:min-h-[38px] px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveUid(attendee.userId)}
                        className="inline-flex items-center justify-center min-h-[44px] sm:min-h-[38px] px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-700 hover:text-rose-700 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminManageView({
  events,
  hasSampleFallbackOnly,
  seeding,
  onSeedSampleEvents,
  onCreateNew,
  onEdit,
  onDelete,
  onRemoveAttendee,
}: AdminManageViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [expandedEventIds, setExpandedEventIds] = useState<Set<string>>(new Set());

  const totalRegistered = events.reduce((sum, event) => sum + event.rsvpCount, 0);

  const toggleExpanded = (eventId: string) => {
    setExpandedEventIds((prev) => {
      const next = new Set(prev);
      if (next.has(eventId)) {
        next.delete(eventId);
      } else {
        next.add(eventId);
      }
      return next;
    });
  };

  const handleConfirmDelete = async (eventId: string) => {
    setDeletingId(eventId);
    try {
      await onDelete(eventId);
      setConfirmDeleteId(null);
      setExpandedEventIds((prev) => {
        if (!prev.has(eventId)) return prev;
        const next = new Set(prev);
        next.delete(eventId);
        return next;
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            Organiser Event Hub
          </h1>
          <p className="mt-1.5 text-[15px] text-slate-600 tabular-nums">
            {events.length} total activities in catalog · {totalRegistered} total registered
            attendees
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {hasSampleFallbackOnly && (
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedSampleEvents}
              className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-sm font-semibold transition-colors cursor-pointer"
            >
              {seeding ? 'Syncing...' : 'Sync 8 Sample Events'}
            </button>
          )}

          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Event</span>
          </button>
        </div>
      </div>

      {events.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            variant="organiser"
            title="No events published yet"
            description="Create a new campus event or sync the 8 Oakridge High sample events to begin managing schedules and attendees."
            actionLabel="Add Event"
            actionIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
            onAction={onCreateNew}
            secondaryLabel={
              hasSampleFallbackOnly
                ? seeding
                  ? 'Syncing...'
                  : 'Sync 8 Sample Events'
                : undefined
            }
            onSecondaryAction={hasSampleFallbackOnly ? onSeedSampleEvents : undefined}
          />
        </div>
      ) : (
        <div className="mt-6 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="divide-y divide-slate-100">
            {events.map((event) => {
              const accent = CATEGORY_ACCENTS[event.category];
              const isConfirming = confirmDeleteId === event.id;
              const isExpanded = expandedEventIds.has(event.id);

              return (
                <div key={event.id}>
                  <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-semibold">
                        <span className={accent.text}>{event.category}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="text-slate-600 tabular-nums">
                          {event.date} at {event.timeLabel}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="text-slate-600">{event.location}</span>
                        {event.visibility === 'draft' && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="text-amber-700 font-semibold">Draft</span>
                          </>
                        )}
                      </div>

                      <h3 className="font-display mt-1.5 text-lg font-bold text-slate-900 truncate">
                        {event.title}
                      </h3>
                      <p className="mt-1 text-[13px] text-slate-600 tabular-nums">
                        {event.organizer} · {event.rsvpCount} / {event.capacity} registered ·{' '}
                        {formatSpotsLeftLabel(event)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {!event.isSampleFallback && (
                        <>
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() => toggleExpanded(event.id)}
                            className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl border text-[13px] sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              isExpanded
                                ? 'border-sky-200 bg-sky-50 text-sky-800'
                                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <Users className="w-4 h-4" aria-hidden="true" />
                            <span className="tabular-nums">Attendees ({event.rsvpCount})</span>
                            <ChevronDown
                              className={`w-4 h-4 transition-transform duration-150 ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>

                          <button
                            type="button"
                            onClick={() => onEdit(event)}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[13px] sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>

                          {isConfirming ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={deletingId === event.id}
                                onClick={() => handleConfirmDelete(event.id)}
                                className="inline-flex items-center justify-center min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-semibold cursor-pointer"
                              >
                                {deletingId === event.id ? 'Deleting...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="inline-flex items-center justify-center min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-[13px] font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(event.id)}
                              aria-label={`Delete ${event.title}`}
                              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-500 hover:text-rose-700 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {isExpanded && !event.isSampleFallback && (
                    <EventAttendeeRoster event={event} onRemoveAttendee={onRemoveAttendee} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
