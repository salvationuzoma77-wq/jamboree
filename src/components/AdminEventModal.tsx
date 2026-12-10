import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  CampusEvent,
  EVENT_CATEGORIES,
  EVENT_VALIDATION,
  EventCategory,
  EventFormValues,
  EventVisibility,
  validateEventForm,
} from '../types/event';

interface AdminEventModalProps {
  open: boolean;
  editingEvent: CampusEvent | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: EventFormValues, eventId?: string) => Promise<void>;
}

const DEFAULT_VALUES: EventFormValues = {
  title: '',
  date: '',
  timeLabel: '3:30 PM',
  sortDate: '2027-02-10',
  location: '',
  category: 'Clubs',
  shortDescription: '',
  fullDescription: '',
  organizer: '',
  capacity: 40,
  visibility: 'public',
};

function formatHumanDate(isoDate: string): string {
  const match = EVENT_VALIDATION.sortDateRegex.exec(isoDate);
  if (!match) return '';
  const [year, month, day] = isoDate.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function AdminEventModal({
  open,
  editingEvent,
  saving,
  onClose,
  onSubmit,
}: AdminEventModalProps) {
  const [values, setValues] = useState<EventFormValues>(DEFAULT_VALUES);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingEvent) {
      setValues({
        title: editingEvent.title,
        date: editingEvent.date,
        timeLabel: editingEvent.timeLabel,
        sortDate: editingEvent.sortDate,
        location: editingEvent.location,
        category: editingEvent.category,
        shortDescription: editingEvent.shortDescription,
        fullDescription: editingEvent.fullDescription,
        organizer: editingEvent.organizer,
        capacity: editingEvent.capacity,
        visibility: editingEvent.visibility,
      });
    } else {
      setValues({
        ...DEFAULT_VALUES,
        date: formatHumanDate(DEFAULT_VALUES.sortDate),
      });
    }
    setError(null);
  }, [open, editingEvent]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSortDateChange = (nextSortDate: string) => {
    const formatted = formatHumanDate(nextSortDate);
    setValues((prev) => ({
      ...prev,
      sortDate: nextSortDate,
      date: formatted || prev.date,
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const minCap = editingEvent ? Math.max(EVENT_VALIDATION.capacityMin, editingEvent.rsvpCount) : EVENT_VALIDATION.capacityMin;
    const validationErr = validateEventForm(values, minCap);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setError(null);
    try {
      await onSubmit(values, editingEvent?.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
    >
      <div
        className="w-full sm:max-w-2xl max-h-[92vh] bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center bg-white">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        <div className="px-6 sm:px-7 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="admin-modal-title" className="font-display text-lg sm:text-xl font-bold text-slate-900">
            {editingEvent ? 'Edit Campus Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 sm:p-7 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="event-title" className="block text-sm font-semibold text-slate-800">
              Event Title
            </label>
            <input
              id="event-title"
              type="text"
              required
              minLength={EVENT_VALIDATION.titleMin}
              maxLength={EVENT_VALIDATION.titleMax}
              value={values.title}
              onChange={(e) => setValues((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="e.g., Spring Jazz & Coffeehouse Night"
              className="mt-1.5 w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-200 text-[15px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="event-category" className="block text-sm font-semibold text-slate-800">
                Category
              </label>
              <select
                id="event-category"
                value={values.category}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, category: e.target.value as EventCategory }))
                }
                className="mt-1.5 w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-200 text-[15px] text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="event-capacity" className="block text-sm font-semibold text-slate-800">
                Capacity
              </label>
              <input
                id="event-capacity"
                type="number"
                required
                min={
                  editingEvent
                    ? Math.max(EVENT_VALIDATION.capacityMin, editingEvent.rsvpCount)
                    : EVENT_VALIDATION.capacityMin
                }
                max={EVENT_VALIDATION.capacityMax}
                step={1}
                value={Number.isNaN(values.capacity) ? '' : values.capacity}
                onChange={(e) => {
                  const parsed = e.target.value === '' ? 0 : parseInt(e.target.value, 10);
                  setValues((prev) => ({
                    ...prev,
                    capacity: Number.isNaN(parsed) ? 0 : parsed,
                  }));
                }}
                className="mt-1.5 w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-200 text-[15px] text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              />
              {editingEvent && (
                <p className="mt-1 text-[13px] text-slate-500 tabular-nums">
                  {editingEvent.rsvpCount} currently registered
                </p>
              )}
            </div>

            <div>
              <label htmlFor="event-visibility" className="block text-sm font-semibold text-slate-800">
                Visibility
              </label>
              <select
                id="event-visibility"
                value={values.visibility}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    visibility: e.target.value as EventVisibility,
                  }))
                }
                className="mt-1.5 w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-200 text-[15px] text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              >
                <option value="public">Public (Visible to students)</option>
                <option value="draft">Draft (Admins only)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="event-sort-date" className="block text-sm font-semibold text-slate-800">
                Calendar Date
              </label>
              <input
                id="event-sort-date"
                type="date"
                required
                value={values.sortDate}
                onChange={(e) => handleSortDateChange(e.target.value)}
                className="mt-1.5 w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-200 text-[15px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              />
            </div>

            <div>
              <label htmlFor="event-date-label" className="block text-sm font-semibold text-slate-800">
                Display Date Label
              </label>
              <input
                id="event-date-label"
                type="text"
                required
                minLength={EVENT_VALIDATION.dateMin}
                maxLength={EVENT_VALIDATION.dateMax}
                value={values.date}
                onChange={(e) => setValues((prev) => ({ ...prev, date: e.target.value }))}
                placeholder="Wed, Feb 10, 2027"
                className="mt-1.5 w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-200 text-[15px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              />
            </div>

            <div>
              <label htmlFor="event-time" className="block text-sm font-semibold text-slate-800">
                Start Time
              </label>
              <input
                id="event-time"
                type="text"
                required
                minLength={EVENT_VALIDATION.timeMin}
                maxLength={EVENT_VALIDATION.timeMax}
                value={values.timeLabel}
                onChange={(e) => setValues((prev) => ({ ...prev, timeLabel: e.target.value }))}
                placeholder="6:00 PM"
                className="mt-1.5 w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-200 text-[15px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="event-location" className="block text-sm font-semibold text-slate-800">
                Campus Location
              </label>
              <input
                id="event-location"
                type="text"
                required
                minLength={EVENT_VALIDATION.locationMin}
                maxLength={EVENT_VALIDATION.locationMax}
                value={values.location}
                onChange={(e) => setValues((prev) => ({ ...prev, location: e.target.value }))}
                placeholder="Main Gymnasium"
                className="mt-1.5 w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-200 text-[15px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              />
            </div>

            <div>
              <label htmlFor="event-organizer" className="block text-sm font-semibold text-slate-800">
                Organizer / Club
              </label>
              <input
                id="event-organizer"
                type="text"
                required
                minLength={EVENT_VALIDATION.organizerMin}
                maxLength={EVENT_VALIDATION.organizerMax}
                value={values.organizer}
                onChange={(e) => setValues((prev) => ({ ...prev, organizer: e.target.value }))}
                placeholder="Student Activities Council"
                className="mt-1.5 w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-200 text-[15px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="event-short-desc" className="block text-sm font-semibold text-slate-800">
                Short Card Description
              </label>
              <span className="text-[13px] text-slate-400 tabular-nums">
                {values.shortDescription.length}/{EVENT_VALIDATION.shortDescMax}
              </span>
            </div>
            <textarea
              id="event-short-desc"
              rows={2}
              required
              minLength={EVENT_VALIDATION.shortDescMin}
              maxLength={EVENT_VALIDATION.shortDescMax}
              value={values.shortDescription}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, shortDescription: e.target.value }))
              }
              placeholder="One or two sentences shown on the home page event card."
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[15px] text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="event-full-desc" className="block text-sm font-semibold text-slate-800">
                Full Event Details
              </label>
              <span className="text-[13px] text-slate-400 tabular-nums">
                {values.fullDescription.length}/{EVENT_VALIDATION.fullDescMax}
              </span>
            </div>
            <textarea
              id="event-full-desc"
              rows={4}
              required
              minLength={EVENT_VALIDATION.fullDescMin}
              maxLength={EVENT_VALIDATION.fullDescMax}
              value={values.fullDescription}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, fullDescription: e.target.value }))
              }
              placeholder="Include schedule notes, what to bring, and ticket or ID details."
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[15px] text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? 'Saving...' : editingEvent ? 'Save Changes' : 'Publish Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
