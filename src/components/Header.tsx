import { Calendar, CalendarCheck, Inbox, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type ActiveTab = 'events' | 'inbox' | 'schedule' | 'manage';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  scheduleCount: number;
  unreadInboxCount: number;
}

function GoogleLogoGlyph() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      className="w-4 h-4 shrink-0"
      aria-hidden="true"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export function Header({
  activeTab,
  onSelectTab,
  scheduleCount,
  unreadInboxCount,
}: HeaderProps) {
  const { user, isAdmin, signingIn, signInWithGoogle, signOutUser } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Wordmark (Single line, no attached descriptor) */}
        <button
          type="button"
          onClick={() => onSelectTab('events')}
          className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-lg px-1"
        >
          jamboree
        </button>

        {/* Zone 2: Clean Single-Line Nav Links (Laptop/Desktop) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-[15px] font-medium"
        >
          <button
            type="button"
            onClick={() => onSelectTab('events')}
            className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'events'
                ? 'border-sky-600 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Events
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('inbox')}
            className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'inbox'
                ? 'border-sky-600 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Inbox</span>
            {unreadInboxCount > 0 && (
              <span className="ml-1.5 text-xs text-sky-700 font-semibold tabular-nums">
                ({unreadInboxCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('schedule')}
            className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'schedule'
                ? 'border-sky-600 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>My Schedule</span>
            {scheduleCount > 0 && (
              <span className="ml-1.5 text-xs text-sky-700 font-semibold tabular-nums">
                ({scheduleCount})
              </span>
            )}
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => onSelectTab('manage')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                activeTab === 'manage'
                  ? 'border-amber-500 text-slate-900 font-semibold'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-amber-500" aria-hidden="true" />
              <span>Organiser</span>
            </button>
          )}
        </nav>

        {/* Zone 3: Single Primary Account Action */}
        <div className="flex items-center gap-2 shrink-0">
          {user ? (
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="flex items-center gap-2 text-sm text-slate-700">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Student profile'}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-700 font-semibold text-xs flex items-center justify-center">
                    {(user.displayName || 'S').charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="hidden sm:inline font-medium max-w-[130px] truncate">
                  {user.displayName?.split(' ')[0] || 'Student'}
                </span>
              </div>

              <button
                type="button"
                onClick={signOutUser}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 sm:px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-800 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <GoogleLogoGlyph />
              <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  scheduleCount,
  unreadInboxCount,
}: HeaderProps) {
  const { isAdmin } = useAuth();

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90"
    >
      <div
        className={`grid ${isAdmin ? 'grid-cols-4' : 'grid-cols-3'} items-stretch h-16 px-1`}
      >
        <button
          type="button"
          onClick={() => onSelectTab('events')}
          aria-current={activeTab === 'events' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-semibold transition-colors cursor-pointer relative ${
            activeTab === 'events' ? 'text-sky-700' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          {activeTab === 'events' && (
            <span className="absolute top-0 inset-x-4 h-0.5 bg-sky-600 rounded-full" />
          )}
          <Calendar className="w-5 h-5" aria-hidden="true" />
          <span className="whitespace-nowrap">Events</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('inbox')}
          aria-current={activeTab === 'inbox' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-semibold transition-colors cursor-pointer relative ${
            activeTab === 'inbox' ? 'text-sky-700' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          {activeTab === 'inbox' && (
            <span className="absolute top-0 inset-x-4 h-0.5 bg-sky-600 rounded-full" />
          )}
          <Inbox className="w-5 h-5" aria-hidden="true" />
          <span className="whitespace-nowrap tabular-nums">
            Inbox{unreadInboxCount > 0 ? ` (${unreadInboxCount})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('schedule')}
          aria-current={activeTab === 'schedule' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-semibold transition-colors cursor-pointer relative ${
            activeTab === 'schedule' ? 'text-sky-700' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          {activeTab === 'schedule' && (
            <span className="absolute top-0 inset-x-4 h-0.5 bg-sky-600 rounded-full" />
          )}
          <CalendarCheck className="w-5 h-5" aria-hidden="true" />
          <span className="whitespace-nowrap tabular-nums">
            Schedule{scheduleCount > 0 ? ` (${scheduleCount})` : ''}
          </span>
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => onSelectTab('manage')}
            aria-current={activeTab === 'manage' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-semibold transition-colors cursor-pointer relative ${
              activeTab === 'manage' ? 'text-amber-700' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {activeTab === 'manage' && (
              <span className="absolute top-0 inset-x-4 h-0.5 bg-amber-500 rounded-full" />
            )}
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            <span className="whitespace-nowrap">Organiser</span>
          </button>
        )}
      </div>
    </nav>
  );
}

