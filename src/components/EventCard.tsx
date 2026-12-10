import { useState } from 'react';
import { Bookmark, Calendar, Check, Clock, MapPin } from 'lucide-react';
import { CATEGORY_ACCENTS, CATEGORY_IMAGES } from '../data/sampleEvents';
import {
  CampusEvent,
  formatSpotsLeftLabel,
  getSpotsLeft,
  isEventFull,
} from '../types/event';

interface EventCardProps {
  event: CampusEvent;
  isRegistered: boolean;
  isSaved: boolean;
  busySave?: boolean;
  onSelect: (event: CampusEvent) => void;
  onRegister: (event: CampusEvent) => void;
  onToggleSave: (event: CampusEvent) => void;
}

export function EventCard({
  event,
  isRegistered,
  isSaved,
  busySave = false,
  onSelect,
  onRegister,
  onToggleSave,
}: EventCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const accent = CATEGORY_ACCENTS[event.category];
  const imageSrc = CATEGORY_IMAGES[event.imageKey];
  const spotsLeft = getSpotsLeft(event);
  const isFull = isEventFull(event);
  const spotsLabel = formatSpotsLeftLabel(event);
  const disableRegister = isFull && !isRegistered;

  return (
    <article
      onClick={() => onSelect(event)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(event);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`View details for ${event.title}`}
      className="group bg-white rounded-2xl border border-slate-200/90 hover:border-sky-300 hover:shadow-md transition-all duration-200 flex flex-col overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 text-left"
    >
      {/* Card Cover Media */}
      <div className={`aspect-[4/3] w-full overflow-hidden relative ${accent.bg}`}>
        {!imgFailed ? (
          <img
            src={imageSrc}
            alt={`Oakridge High School students participating in ${event.title} (${event.category})`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
            <Calendar className={`w-9 h-9 ${accent.text}`} aria-hidden="true" />
            <span className={`mt-2 text-sm font-semibold ${accent.text}`}>
              {event.category}
            </span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-6 flex-1 flex flex-col">
        {/* Clean Unboxed Kicker Metadata */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-semibold">
          <span className={accent.text}>{event.category}</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="text-slate-600 font-medium tabular-nums">{event.date}</span>
          {event.visibility === 'draft' && (
            <>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-amber-700 font-semibold">Draft</span>
            </>
          )}
        </div>

        {/* Title */}
        <h3 className="font-display mt-2.5 text-lg sm:text-[20px] font-bold text-slate-900 leading-snug group-hover:text-sky-700 transition-colors">
          {event.title}
        </h3>

        {/* Location & Time */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] sm:text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
            <span>{event.location}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Clock className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
            <span>{event.timeLabel}</span>
          </span>
        </div>

        {/* Short Description */}
        <p className="mt-3.5 text-[15px] text-slate-600 leading-[1.6] line-clamp-3 flex-1">
          {event.shortDescription}
        </p>

        {/* Card Action Footer */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <span
            className={`text-[13px] tabular-nums ${
              isFull
                ? 'font-semibold text-rose-700'
                : spotsLeft <= 5
                  ? 'font-semibold text-amber-700'
                  : 'font-medium text-slate-600'
            }`}
          >
            {spotsLabel}
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={busySave}
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(event);
              }}
              aria-label={isSaved ? `Remove ${event.title} from saved` : `Save ${event.title}`}
              aria-pressed={isSaved}
              className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-amber-50 border-amber-200 text-amber-600'
                  : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <Bookmark
                className={`w-4 h-4 ${isSaved ? 'fill-amber-500 text-amber-500' : ''}`}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              disabled={disableRegister}
              aria-disabled={disableRegister}
              onClick={(e) => {
                e.stopPropagation();
                if (!disableRegister) {
                  onRegister(event);
                }
              }}
              aria-pressed={isRegistered}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isRegistered
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                  : disableRegister
                    ? 'bg-slate-100 text-slate-500 border border-slate-200 cursor-not-allowed'
                    : 'bg-sky-600 text-white hover:bg-sky-700 cursor-pointer'
              }`}
            >
              {isRegistered && <Check className="w-4 h-4" aria-hidden="true" />}
              <span>{isRegistered ? 'Registered' : disableRegister ? 'Event Full' : 'Register'}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
