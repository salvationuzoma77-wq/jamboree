import { useEffect, useState } from 'react';
import {
  Bookmark,
  Calendar,
  Check,
  Clock,
  MapPin,
  Pencil,
  Users,
  X,
} from 'lucide-react';
import { CATEGORY_ACCENTS, CATEGORY_IMAGES } from '../data/sampleEvents';
import {
  CampusEvent,
  formatSpotsLeftLabel,
  getSpotsLeft,
  isEventFull,
} from '../types/event';

interface EventDetailModalProps {
  event: CampusEvent | null;
  isRegistered: boolean;
  isSaved: boolean;
  isAdmin: boolean;
  busySave: boolean;
  onClose: () => void;
  onRegister: (event: CampusEvent) => void;
  onToggleSave: (event: CampusEvent) => void;
  onEditEvent: (event: CampusEvent) => void;
}

export function EventDetailModal({
  event,
  isRegistered,
  isSaved,
  isAdmin,
  busySave,
  onClose,
  onRegister,
  onToggleSave,
  onEditEvent,
}: EventDetailModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [event?.id]);

  useEffect(() => {
    if (!event) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [event, onClose]);

  if (!event) return null;

  const accent = CATEGORY_ACCENTS[event.category];
  const imageSrc = CATEGORY_IMAGES[event.imageKey];
  const spotsLeft = getSpotsLeft(event);
  const isFull = isEventFull(event);
  const spotsLabel = formatSpotsLeftLabel(event);
  const disableRegister = isFull && !isRegistered;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center bg-white">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1">
          {/* Header Image */}
          <div className={`relative h-52 sm:h-64 w-full ${accent.bg}`}>
            {!imgFailed ? (
              <img
                src={imageSrc}
                alt={event.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Calendar className={`w-12 h-12 ${accent.text}`} aria-hidden="true" />
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close event details"
              className="absolute top-3 right-3 min-h-[44px] min-w-[44px] rounded-full bg-white/95 hover:bg-white text-slate-800 shadow-md flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="p-6 sm:p-8">
            {/* Unboxed Metadata */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] sm:text-sm font-semibold">
              <span className={accent.text}>{event.category}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-slate-600 font-medium">{event.organizer}</span>
              {event.visibility === 'draft' && (
                <>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="text-amber-700 font-semibold">Draft</span>
                </>
              )}
            </div>

            <h2
              id="event-detail-title"
              className="font-display mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight text-balance"
            >
              {event.title}
            </h2>

            {/* Logistics Strip */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200/80 text-sm">
              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-sky-600 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-[13px] text-slate-500">Date</p>
                  <p className="font-semibold text-slate-900 tabular-nums">{event.date}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-[13px] text-slate-500">Time</p>
                  <p className="font-semibold text-slate-900 tabular-nums">{event.timeLabel}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-sky-600 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-[13px] text-slate-500">Location</p>
                  <p className="font-semibold text-slate-900">{event.location}</p>
                </div>
              </div>
            </div>

            {/* Full Description */}
            <div className="mt-6">
              <h3 className="font-display text-[15px] font-bold text-slate-900">About this event</h3>
              <p className="mt-2.5 text-slate-600 text-[15px] sm:text-base leading-[1.65] whitespace-pre-line">
                {event.fullDescription}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm tabular-nums">
              <span className="inline-flex items-center gap-2 text-slate-600">
                <Users className="w-4 h-4 text-sky-600" aria-hidden="true" />
                <span>{event.rsvpCount} registered</span>
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span
                className={
                  isFull
                    ? 'font-semibold text-rose-700'
                    : spotsLeft <= 5
                      ? 'font-semibold text-amber-700'
                      : 'font-medium text-slate-600'
                }
              >
                {spotsLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Sticky Footer Action Bar */}
        <div className="p-4 sm:px-8 sm:py-5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          {isAdmin ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditEvent(event);
              }}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Pencil className="w-4 h-4" aria-hidden="true" />
              <span>Edit Event</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              disabled={busySave}
              onClick={() => onToggleSave(event)}
              aria-pressed={isSaved}
              className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer flex-1 sm:flex-initial ${
                isSaved
                  ? 'bg-amber-50 border-amber-200 text-amber-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark
                className={`w-4 h-4 ${isSaved ? 'fill-amber-500 text-amber-500' : ''}`}
                aria-hidden="true"
              />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              disabled={disableRegister}
              aria-disabled={disableRegister}
              onClick={() => {
                if (!disableRegister) {
                  onRegister(event);
                }
              }}
              aria-pressed={isRegistered}
              className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-6 rounded-xl text-sm font-semibold transition-colors flex-1 sm:flex-initial ${
                isRegistered
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                  : disableRegister
                    ? 'bg-slate-100 text-slate-500 border border-slate-200 cursor-not-allowed'
                    : 'bg-sky-600 hover:bg-sky-700 text-white cursor-pointer'
              }`}
            >
              {isRegistered && <Check className="w-4 h-4" aria-hidden="true" />}
              <span>{isRegistered ? 'Registered' : disableRegister ? 'Event Full' : 'Register'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
