import { useState } from 'react';
import { Bookmark, CalendarCheck, LogIn } from 'lucide-react';
import { CampusEvent } from '../types/event';
import { EmptyState } from './EmptyState';
import { EventCard } from './EventCard';

interface MyScheduleViewProps {
  isAuthenticated: boolean;
  signingIn: boolean;
  events: CampusEvent[];
  registeredIds: Set<string>;
  savedIds: Set<string>;
  busySaveId: string | null;
  onSignIn: () => void;
  onBrowseAll: () => void;
  onSelectEvent: (event: CampusEvent) => void;
  onRegister: (event: CampusEvent) => void;
  onToggleSave: (event: CampusEvent) => void;
}

export function MyScheduleView({
  isAuthenticated,
  signingIn,
  events,
  registeredIds,
  savedIds,
  busySaveId,
  onSignIn,
  onBrowseAll,
  onSelectEvent,
  onRegister,
  onToggleSave,
}: MyScheduleViewProps) {
  const [subTab, setSubTab] = useState<'registered' | 'saved'>('registered');

  if (!isAuthenticated) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <EmptyState
          variant="auth"
          title="Sign in to view your schedule"
          description="Use your Google account to register for games and club meetings, save events, and keep your campus week synced across devices."
          actionLabel={signingIn ? 'Signing in...' : 'Sign in with Google'}
          actionIcon={<LogIn className="w-4 h-4" aria-hidden="true" />}
          actionDisabled={signingIn}
          onAction={onSignIn}
        />
      </section>
    );
  }

  const registeredEvents = events.filter((e) => registeredIds.has(e.id));
  const savedEvents = events.filter((e) => savedIds.has(e.id));
  const activeList = subTab === 'registered' ? registeredEvents : savedEvents;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            My Campus Schedule
          </h1>
          <p className="mt-1.5 text-[15px] text-slate-600 leading-relaxed">
            Events you have registered for or bookmarked for later.
          </p>
        </div>

        {/* Segmented Sub-Tab Toggle */}
        <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-2xl self-start">
          <button
            type="button"
            onClick={() => setSubTab('registered')}
            className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[40px] px-4 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'registered'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarCheck className="w-4 h-4 text-sky-600" aria-hidden="true" />
            <span className="tabular-nums">Registered ({registeredEvents.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('saved')}
            className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[40px] px-4 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'saved'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bookmark className="w-4 h-4 text-amber-500" aria-hidden="true" />
            <span className="tabular-nums">Saved ({savedEvents.length})</span>
          </button>
        </div>
      </div>

      {activeList.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            variant="schedule"
            title={subTab === 'registered' ? 'No registrations yet' : 'No saved events yet'}
            description={
              subTab === 'registered'
                ? 'Tap Register on any upcoming Oakridge High activity to submit your details and add it to your schedule.'
                : 'Bookmark events you are thinking about attending so you can find them quickly here.'
            }
            actionLabel="Browse Events"
            onAction={onBrowseAll}
          />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeList.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              isRegistered={registeredIds.has(event.id)}
              isSaved={savedIds.has(event.id)}
              busySave={busySaveId === event.id}
              onSelect={onSelectEvent}
              onRegister={onRegister}
              onToggleSave={onToggleSave}
            />
          ))}
        </div>
      )}
    </section>
  );
}
