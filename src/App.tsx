import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { AdminEventModal } from './components/AdminEventModal';
import { AdminManageView } from './components/AdminManageView';
import { EmptyState } from './components/EmptyState';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EventCard } from './components/EventCard';
import { EventDetailModal } from './components/EventDetailModal';
import {
  EventRegistrationModal,
  type ReminderSyncOutcome,
} from './components/EventRegistrationModal';
import { Header, MobileBottomNav, type ActiveTab } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { InboxView, type InboxSyncNotice } from './components/InboxView';
import { MyScheduleView } from './components/MyScheduleView';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SAMPLE_EVENTS } from './data/sampleEvents';
import {
  cancelEventRegistration,
  createCampusEvent,
  createInboxAlert,
  deleteCampusEvent,
  deleteInboxAlert,
  markInboxAlertRead,
  removeEventAttendee,
  seedSampleEventsIfNeeded,
  submitEventRegistration,
  subscribeEvents,
  subscribeUserInbox,
  subscribeUserRegistrations,
  subscribeUserSavedEvents,
  toggleSavedEvent,
  updateCampusEvent,
  updateInboxAlertSyncStatus,
} from './services/eventsService';
import {
  addEventToGoogleCalendar,
  sendRegistrationEmailAlert,
  WorkspaceApiError,
} from './services/workspaceService';
import {
  CampusEvent,
  EVENT_CATEGORIES,
  EventAttendee,
  EventCategory,
  EventFormValues,
  EventRegistration,
  InboxAlert,
  isEventFull,
  RegistrationFormValues,
  ToastMessage,
} from './types/event';

type FilterCategory = 'All' | EventCategory;
const FILTER_OPTIONS: FilterCategory[] = ['All', ...EVENT_CATEGORIES];

function JamboreeShell() {
  const {
    user,
    authReady,
    isAdmin,
    signingIn,
    hasWorkspaceToken,
    authError,
    signInWithGoogle,
    connectWorkspaceAccess,
    getAccessToken,
    invalidateWorkspaceToken,
    clearAuthError,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [firestoreEvents, setFirestoreEvents] = useState<CampusEvent[]>([]);
  const [eventsLoaded, setEventsLoaded] = useState(false);

  const [registrations, setRegistrations] = useState<Map<string, EventRegistration>>(new Map());
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [inboxAlerts, setInboxAlerts] = useState<InboxAlert[]>([]);

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [registrationEventId, setRegistrationEventId] = useState<string | null>(null);
  const [submittingRegistration, setSubmittingRegistration] = useState(false);
  const [syncingReminders, setSyncingReminders] = useState(false);
  const [cancellingRegistration, setCancellingRegistration] = useState(false);
  const [syncingInboxAlertId, setSyncingInboxAlertId] = useState<string | null>(null);
  const [inboxSyncNotice, setInboxSyncNotice] = useState<InboxSyncNotice | null>(null);

  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CampusEvent | null>(null);
  const [savingAdminEvent, setSavingAdminEvent] = useState(false);
  const [seedingSample, setSeedingSample] = useState(false);

  const [busySaveId, setBusySaveId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const feedRef = useRef<HTMLElement | null>(null);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4000);
  }, []);

  useEffect(() => {
    if (authError) {
      pushToast(authError, 'warning');
      clearAuthError();
    }
  }, [authError, clearAuthError, pushToast]);

  // Subscribe to Firestore events catalog
  useEffect(() => {
    if (!authReady) return;
    const unsubscribe = subscribeEvents(
      isAdmin,
      (events) => {
        setFirestoreEvents(events);
        setEventsLoaded(true);
      },
      (err) => {
        console.error('Events subscription error:', err);
        setEventsLoaded(true);
      },
    );
    return unsubscribe;
  }, [authReady, isAdmin]);

  // Subscribe to signed-in user's Registrations, Saved Events, and Inbox Alerts
  useEffect(() => {
    if (!authReady || !user?.uid) {
      setRegistrations(new Map());
      setSavedIds(new Set());
      setInboxAlerts([]);
      return;
    }

    const unsubRegistrations = subscribeUserRegistrations(
      user.uid,
      (map) => setRegistrations(map),
      (err) => console.error('Registration subscription error:', err),
    );

    const unsubSaved = subscribeUserSavedEvents(
      user.uid,
      (ids) => setSavedIds(ids),
      (err) => console.error('Saved events subscription error:', err),
    );

    const unsubInbox = subscribeUserInbox(
      user.uid,
      (alerts) => setInboxAlerts(alerts),
      (err) => console.error('Inbox subscription error:', err),
    );

    return () => {
      unsubRegistrations();
      unsubSaved();
      unsubInbox();
    };
  }, [authReady, user?.uid]);

  // Redirect non-admins away from manage tab
  useEffect(() => {
    if (activeTab === 'manage' && !isAdmin) {
      setActiveTab('events');
    }
  }, [activeTab, isAdmin]);

  const hasSampleFallbackOnly = eventsLoaded && firestoreEvents.length === 0;
  const allEvents = useMemo(() => {
    if (firestoreEvents.length > 0) {
      return firestoreEvents;
    }
    return SAMPLE_EVENTS;
  }, [firestoreEvents]);

  const publicEvents = useMemo(
    () => allEvents.filter((event) => event.visibility === 'public' || isAdmin),
    [allEvents, isAdmin],
  );

  const filteredEvents = useMemo(() => {
    const queryLower = searchQuery.trim().toLowerCase();
    return publicEvents.filter((event) => {
      const matchesCategory =
        selectedCategory === 'All' || event.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!queryLower) return true;
      return (
        event.title.toLowerCase().includes(queryLower) ||
        event.location.toLowerCase().includes(queryLower) ||
        event.shortDescription.toLowerCase().includes(queryLower) ||
        event.category.toLowerCase().includes(queryLower) ||
        event.organizer.toLowerCase().includes(queryLower)
      );
    });
  }, [publicEvents, selectedCategory, searchQuery]);

  const selectedEvent = useMemo(
    () => allEvents.find((e) => e.id === selectedEventId) ?? null,
    [allEvents, selectedEventId],
  );

  const registrationEvent = useMemo(
    () => allEvents.find((e) => e.id === registrationEventId) ?? null,
    [allEvents, registrationEventId],
  );

  const registeredIds = useMemo(() => new Set<string>(registrations.keys()), [registrations]);

  const scheduleCount = useMemo(() => {
    const combined = new Set<string>([...registeredIds, ...savedIds]);
    return combined.size;
  }, [registeredIds, savedIds]);

  const unreadInboxCount = useMemo(
    () => inboxAlerts.filter((a) => !a.read).length,
    [inboxAlerts],
  );

  const handleOpenRegistration = useCallback(
    async (event: CampusEvent) => {
      const alreadyRegistered = registrations.has(event.id);
      if (isEventFull(event) && !alreadyRegistered) {
        pushToast('This event is full. Registration is closed.', 'warning');
        return;
      }

      if (!user) {
        pushToast('Sign in with Google to register for campus events.', 'info');
        const signedIn = await signInWithGoogle();
        if (!signedIn) return;
      }

      setSelectedEventId(null);
      setRegistrationEventId(event.id);
    },
    [user, registrations, signInWithGoogle, pushToast],
  );

  const handleSubmitRegistration = useCallback(
    async (
      event: CampusEvent,
      values: RegistrationFormValues,
    ): Promise<{ registration: EventRegistration; alertId: string }> => {
      if (!user) {
        throw new Error('Please sign in with Google to submit registration.');
      }
      if (event.isSampleFallback) {
        throw new Error(
          'Campus database is initializing—please try submitting again in a moment.',
        );
      }

      setSubmittingRegistration(true);
      try {
        const registration = await submitEventRegistration(user.uid, event.id, values);
        const alertId = await createInboxAlert(user.uid, event, registration);
        pushToast(`Registered for ${event.title}`, 'success');
        return { registration, alertId };
      } finally {
        setSubmittingRegistration(false);
      }
    },
    [user, pushToast],
  );

  const runWorkspaceReminderSync = useCallback(
    async (
      event: CampusEvent,
      registration: EventRegistration,
      alertId: string,
      existing?: {
        emailSent?: boolean;
        calendarSynced?: boolean;
        calendarEventId?: string;
        calendarHtmlLink?: string;
      },
    ): Promise<ReminderSyncOutcome> => {
      if (!user) {
        throw new Error('Please sign in with Google first.');
      }

      let token = getAccessToken();
      if (!token) {
        token = await connectWorkspaceAccess();
      }
      if (!token) {
        return {
          emailSent: Boolean(existing?.emailSent),
          calendarSynced: Boolean(existing?.calendarSynced),
          calendarHtmlLink: existing?.calendarHtmlLink || '',
          warningMessage:
            'Google permission was not granted. Your registration is still saved in My Schedule and your in-app Inbox.',
        };
      }

      let emailSent = Boolean(existing?.emailSent);
      let calendarSynced = Boolean(existing?.calendarSynced);
      let calendarEventId = existing?.calendarEventId || '';
      let calendarHtmlLink = existing?.calendarHtmlLink || '';
      const errors: string[] = [];
      const disabledServices: string[] = [];
      const activationLinks: { label: string; url: string }[] = [];
      let needsTokenRefresh = false;

      if (!emailSent) {
        try {
          await sendRegistrationEmailAlert(token, event, registration);
          emailSent = true;
        } catch (err) {
          if (err instanceof WorkspaceApiError && err.reason === 'unauthorized') {
            invalidateWorkspaceToken();
            const refreshed = await connectWorkspaceAccess();
            if (refreshed) {
              token = refreshed;
              try {
                await sendRegistrationEmailAlert(token, event, registration);
                emailSent = true;
              } catch (retryErr) {
                if (
                  retryErr instanceof WorkspaceApiError &&
                  retryErr.reason === 'accessNotConfigured'
                ) {
                  console.warn('Gmail API is not enabled on this project:', retryErr.message);
                  disabledServices.push('Gmail API');
                  if (retryErr.activationUrl) {
                    activationLinks.push({
                      label: 'Enable Gmail API',
                      url: retryErr.activationUrl,
                    });
                  }
                } else {
                  console.warn('Gmail alert error:', retryErr);
                }
                errors.push('email confirmation');
              }
            } else {
              needsTokenRefresh = true;
              errors.push('email confirmation');
            }
          } else if (
            err instanceof WorkspaceApiError &&
            err.reason === 'accessNotConfigured'
          ) {
            console.warn('Gmail API is not enabled on this project:', err.message);
            disabledServices.push('Gmail API');
            if (err.activationUrl) {
              activationLinks.push({ label: 'Enable Gmail API', url: err.activationUrl });
            }
            errors.push('email confirmation');
          } else {
            if (
              err instanceof WorkspaceApiError &&
              err.reason === 'insufficientPermissions'
            ) {
              invalidateWorkspaceToken();
              needsTokenRefresh = true;
            }
            console.warn('Gmail alert error:', err);
            errors.push('email confirmation');
          }
        }
      }

      if (!calendarSynced) {
        try {
          const calResult = await addEventToGoogleCalendar(token, event, registration);
          calendarSynced = true;
          calendarEventId = calResult.calendarEventId;
          calendarHtmlLink = calResult.calendarHtmlLink;
        } catch (err) {
          if (err instanceof WorkspaceApiError && err.reason === 'unauthorized') {
            invalidateWorkspaceToken();
            const refreshed = await connectWorkspaceAccess();
            if (refreshed) {
              token = refreshed;
              try {
                const calResult = await addEventToGoogleCalendar(token, event, registration);
                calendarSynced = true;
                calendarEventId = calResult.calendarEventId;
                calendarHtmlLink = calResult.calendarHtmlLink;
              } catch (retryErr) {
                if (
                  retryErr instanceof WorkspaceApiError &&
                  retryErr.reason === 'accessNotConfigured'
                ) {
                  console.warn(
                    'Google Calendar API is not enabled on this project:',
                    retryErr.message,
                  );
                  disabledServices.push('Google Calendar API');
                  if (retryErr.activationUrl) {
                    activationLinks.push({
                      label: 'Enable Google Calendar API',
                      url: retryErr.activationUrl,
                    });
                  }
                } else {
                  console.warn('Google Calendar error:', retryErr);
                }
                errors.push('Google Calendar reminder');
              }
            } else {
              needsTokenRefresh = true;
              errors.push('Google Calendar reminder');
            }
          } else if (
            err instanceof WorkspaceApiError &&
            err.reason === 'accessNotConfigured'
          ) {
            console.warn('Google Calendar API is not enabled on this project:', err.message);
            disabledServices.push('Google Calendar API');
            if (err.activationUrl) {
              activationLinks.push({
                label: 'Enable Google Calendar API',
                url: err.activationUrl,
              });
            }
            errors.push('Google Calendar reminder');
          } else {
            if (
              err instanceof WorkspaceApiError &&
              err.reason === 'insufficientPermissions'
            ) {
              invalidateWorkspaceToken();
              needsTokenRefresh = true;
            }
            console.warn('Google Calendar error:', err);
            errors.push('Google Calendar reminder');
          }
        }
      }

      if (alertId) {
        await updateInboxAlertSyncStatus(user.uid, alertId, {
          emailSent,
          calendarSynced,
          calendarEventId,
          calendarHtmlLink,
        });
      }

      let warningMessage: string | undefined;
      if (disabledServices.length > 0) {
        warningMessage = `${disabledServices.join(' and ')} must be enabled in your Google Cloud project before sending alerts. Enable ${disabledServices.length > 1 ? 'them' : 'it'} using the link below, wait a minute, then retry from the Inbox tab.`;
        pushToast(
          `${disabledServices.join(' & ')} disabled on Cloud project—enable and retry from Inbox.`,
          'warning',
        );
      } else if (needsTokenRefresh) {
        warningMessage =
          'Additional Google permissions are needed. Click Retry in the Inbox tab and grant Gmail and Calendar access.';
        pushToast('Please grant Gmail and Calendar access to sync reminders.', 'warning');
      } else if (emailSent && calendarSynced) {
        pushToast('Email alert sent & Google Calendar reminder added!', 'success');
      } else if (errors.length > 0) {
        warningMessage = `Could not complete ${errors.join(' and ')}. You can retry anytime from the Inbox tab.`;
        pushToast(warningMessage, 'warning');
      }

      return {
        emailSent,
        calendarSynced,
        calendarHtmlLink,
        warningMessage,
        activationLinks: activationLinks.length > 0 ? activationLinks : undefined,
      };
    },
    [user, getAccessToken, connectWorkspaceAccess, invalidateWorkspaceToken, pushToast],
  );

  const handleSyncReminders = useCallback(
    async (
      event: CampusEvent,
      registration: EventRegistration,
      alertId: string,
    ): Promise<ReminderSyncOutcome> => {
      setSyncingReminders(true);
      try {
        const outcome = await runWorkspaceReminderSync(event, registration, alertId);
        if (outcome.warningMessage) {
          setInboxSyncNotice({
            message: outcome.warningMessage,
            links: outcome.activationLinks,
          });
        } else {
          setInboxSyncNotice(null);
        }
        return outcome;
      } finally {
        setSyncingReminders(false);
      }
    },
    [runWorkspaceReminderSync],
  );

  const handleRetryInboxSync = useCallback(
    async (alert: InboxAlert) => {
      if (!user) return;
      const matchedEvent = allEvents.find((e) => e.id === alert.eventId) ?? {
        id: alert.eventId,
        title: alert.eventTitle,
        date: alert.eventDate,
        timeLabel: alert.timeLabel,
        sortDate: '2027-01-15',
        location: alert.location,
        category: alert.category,
        shortDescription: `${alert.eventTitle} at ${alert.location}`,
        fullDescription: `${alert.eventTitle} hosted by ${alert.organizer} at ${alert.location}.`,
        organizer: alert.organizer,
        imageKey: alert.category,
        rsvpCount: 0,
        capacity: 40,
        visibility: 'public' as const,
        createdBy: '',
      };

      const registration: EventRegistration = {
        eventId: alert.eventId,
        userId: user.uid,
        studentName: alert.studentName,
        studentEmail: alert.recipientEmail,
        grade: alert.grade,
        status: 'registered',
      };

      setSyncingInboxAlertId(alert.id);
      try {
        const outcome = await runWorkspaceReminderSync(matchedEvent, registration, alert.id, {
          emailSent: alert.emailSent,
          calendarSynced: alert.calendarSynced,
          calendarEventId: alert.calendarEventId,
          calendarHtmlLink: alert.calendarHtmlLink,
        });
        if (outcome.warningMessage) {
          setInboxSyncNotice({
            message: outcome.warningMessage,
            links: outcome.activationLinks,
          });
        } else {
          setInboxSyncNotice(null);
        }
      } finally {
        setSyncingInboxAlertId(null);
      }
    },
    [user, allEvents, runWorkspaceReminderSync],
  );

  const handleCancelRegistration = useCallback(
    async (event: CampusEvent) => {
      if (!user) return;
      setCancellingRegistration(true);
      try {
        await cancelEventRegistration(user.uid, event.id);
        pushToast(`Cancelled registration for ${event.title}`, 'info');
      } finally {
        setCancellingRegistration(false);
      }
    },
    [user, pushToast],
  );

  const handleMarkInboxRead = useCallback(
    async (alertId: string, read: boolean) => {
      if (!user) return;
      await markInboxAlertRead(user.uid, alertId, read);
    },
    [user],
  );

  const handleDeleteInboxAlert = useCallback(
    async (alertId: string) => {
      if (!user) return;
      await deleteInboxAlert(user.uid, alertId);
      pushToast('Removed message from Inbox.', 'info');
    },
    [user, pushToast],
  );

  const handleToggleSave = useCallback(
    async (event: CampusEvent) => {
      if (!user) {
        pushToast('Sign in with Google to save events to your schedule.', 'info');
        await signInWithGoogle();
        return;
      }

      if (event.isSampleFallback) {
        pushToast(
          'Campus database is initializing—an admin needs to sign in once to enable bookmarks.',
          'warning',
        );
        return;
      }

      const currentlySaved = savedIds.has(event.id);
      setBusySaveId(event.id);
      try {
        await toggleSavedEvent(user.uid, event.id, currentlySaved);
        pushToast(
          currentlySaved ? `Removed ${event.title} from saved` : `Saved ${event.title}`,
          'success',
        );
      } catch {
        pushToast('Unable to update bookmark right now. Please try again.', 'warning');
      } finally {
        setBusySaveId(null);
      }
    },
    [user, savedIds, signInWithGoogle, pushToast],
  );

  const handleAdminSubmit = useCallback(
    async (values: EventFormValues, eventId?: string) => {
      if (!user) return;
      setSavingAdminEvent(true);
      try {
        if (eventId) {
          await updateCampusEvent(eventId, values, editingEvent?.rsvpCount ?? 0);
          pushToast(`Updated "${values.title.trim()}"`, 'success');
        } else {
          await createCampusEvent(user.uid, values);
          pushToast(`Published "${values.title.trim()}"`, 'success');
        }
        setAdminModalOpen(false);
        setEditingEvent(null);
      } finally {
        setSavingAdminEvent(false);
      }
    },
    [user, pushToast],
  );

  const handleAdminDelete = useCallback(
    async (eventId: string) => {
      await deleteCampusEvent(eventId);
      if (selectedEventId === eventId) {
        setSelectedEventId(null);
      }
      if (registrationEventId === eventId) {
        setRegistrationEventId(null);
      }
      pushToast('Event removed from catalog.', 'info');
    },
    [selectedEventId, registrationEventId, pushToast],
  );

  const handleRemoveAttendee = useCallback(
    async (event: CampusEvent, attendee: EventAttendee) => {
      try {
        await removeEventAttendee(
          event.id,
          attendee.userId,
          attendee.studentEmail,
          attendee.emailKey,
        );
        pushToast(
          `Removed ${attendee.studentName} from ${event.title}. Spot and email eligibility restored.`,
          'info',
        );
      } catch {
        pushToast('Unable to remove attendee right now. Please try again.', 'warning');
      }
    },
    [pushToast],
  );

  const handleSeedSamples = useCallback(async () => {
    if (!user) return;
    setSeedingSample(true);
    try {
      const seeded = await seedSampleEventsIfNeeded(user.uid);
      pushToast(
        seeded ? '8 sample events synced to Firestore.' : 'Sample events are already synced.',
        'success',
      );
    } catch {
      pushToast('Could not sync sample events.', 'warning');
    } finally {
      setSeedingSample(false);
    }
  }, [user, pushToast]);

  const scrollToFeed = () => {
    feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 pb-16 md:pb-0">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        scheduleCount={scheduleCount}
        unreadInboxCount={unreadInboxCount}
      />

      <main className="flex-1 pb-12 sm:pb-16">
        {activeTab === 'events' && (
          <>
            <HeroSection
              totalEvents={publicEvents.length}
              onExploreClick={scrollToFeed}
            />

            {/* Events Feed Section */}
            <section
              ref={feedRef}
              id="events-feed"
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12"
            >
              {/* Section Header + Admin Quick Add */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                    Upcoming Events &amp; Activities
                  </h2>
                  <p className="mt-1.5 text-[15px] sm:text-base text-slate-600 leading-relaxed">
                    Filter by category or search by club, location, or keyword.
                  </p>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEvent(null);
                      setAdminModalOpen(true);
                    }}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer shadow-xs"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>New Event</span>
                  </button>
                )}
              </div>

              {/* Filter Tabs & Search Bar */}
              <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Category Filter Tabs */}
                <div
                  role="tablist"
                  aria-label="Filter events by category"
                  className="flex items-center gap-1.5 p-1.5 bg-white border border-slate-200/90 rounded-2xl overflow-x-auto no-scrollbar"
                >
                  {FILTER_OPTIONS.map((category) => {
                    const isActive = selectedCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setSelectedCategory(category)}
                        className={`min-h-[40px] px-4 rounded-xl text-[13px] sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-sky-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>

                {/* Search Input */}
                <div className="relative w-full lg:w-80 shrink-0">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search events, rooms, clubs..."
                    aria-label="Search campus events"
                    className="w-full min-h-[46px] pl-10 pr-10 py-2 bg-white rounded-2xl border border-slate-200/90 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[34px] min-w-[34px] rounded-lg text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {/* Results Count Line */}
              <div className="mt-5 flex items-center justify-between text-[13px] sm:text-sm text-slate-600 tabular-nums">
                <span>
                  Showing {filteredEvents.length} of {publicEvents.length} events
                </span>
                {(selectedCategory !== 'All' || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setSearchQuery('');
                    }}
                    className="text-sky-700 hover:text-sky-800 font-semibold cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}
              </div>

              {/* Event Cards Grid */}
              {!eventsLoaded && authReady ? (
                <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[0, 1, 2].map((skeleton) => (
                    <div
                      key={skeleton}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden animate-pulse"
                    >
                      <div className="aspect-[4/3] bg-slate-100" />
                      <div className="p-6 space-y-3">
                        <div className="h-3 w-1/3 bg-slate-100 rounded" />
                        <div className="h-5 w-3/4 bg-slate-100 rounded" />
                        <div className="h-3 w-1/2 bg-slate-100 rounded" />
                        <div className="h-12 w-full bg-slate-100 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredEvents.length === 0 ? (
                <div className="mt-6">
                  <EmptyState
                    variant="search"
                    title="No matching events found"
                    description="Try switching categories or clearing your search keywords to see all upcoming Oakridge High activities."
                    actionLabel="Show All Events"
                    onAction={() => {
                      setSelectedCategory('All');
                      setSearchQuery('');
                    }}
                  />
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      isRegistered={registeredIds.has(event.id)}
                      isSaved={savedIds.has(event.id)}
                      busySave={busySaveId === event.id}
                      onSelect={(ev) => setSelectedEventId(ev.id)}
                      onRegister={handleOpenRegistration}
                      onToggleSave={handleToggleSave}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'inbox' && (
          <InboxView
            isAuthenticated={Boolean(user)}
            signingIn={signingIn}
            alerts={inboxAlerts}
            syncingAlertId={syncingInboxAlertId}
            syncNotice={inboxSyncNotice}
            onDismissSyncNotice={() => setInboxSyncNotice(null)}
            onSignIn={signInWithGoogle}
            onBrowseAll={() => setActiveTab('events')}
            onMarkRead={handleMarkInboxRead}
            onDeleteAlert={handleDeleteInboxAlert}
            onRetrySync={handleRetryInboxSync}
          />
        )}

        {activeTab === 'schedule' && (
          <MyScheduleView
            isAuthenticated={Boolean(user)}
            signingIn={signingIn}
            events={publicEvents}
            registeredIds={registeredIds}
            savedIds={savedIds}
            busySaveId={busySaveId}
            onSignIn={signInWithGoogle}
            onBrowseAll={() => setActiveTab('events')}
            onSelectEvent={(ev) => setSelectedEventId(ev.id)}
            onRegister={handleOpenRegistration}
            onToggleSave={handleToggleSave}
          />
        )}

        {activeTab === 'manage' && isAdmin && (
          <AdminManageView
            events={allEvents}
            hasSampleFallbackOnly={hasSampleFallbackOnly}
            seeding={seedingSample}
            onSeedSampleEvents={handleSeedSamples}
            onCreateNew={() => {
              setEditingEvent(null);
              setAdminModalOpen(true);
            }}
            onEdit={(ev) => {
              setEditingEvent(ev);
              setAdminModalOpen(true);
            }}
            onDelete={handleAdminDelete}
            onRemoveAttendee={handleRemoveAttendee}
          />
        )}
      </main>

      {/* Quiet Campus Footer */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] sm:text-sm text-slate-600">
          <p className="font-medium text-center sm:text-left">
            <span className="font-display font-bold text-slate-900">jamboree</span>{' '}
            <span aria-hidden="true" className="text-amber-500 mx-1">
              ·
            </span>
            Oakridge High School Student Activities
          </p>
          <div className="hidden md:flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('events')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Events
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('inbox')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Inbox
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('schedule')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              My Schedule
            </button>
          </div>
        </div>
      </footer>

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        scheduleCount={scheduleCount}
        unreadInboxCount={unreadInboxCount}
      />

      {/* Event Detail Modal / Mobile Bottom Sheet */}
      <EventDetailModal
        event={selectedEvent}
        isRegistered={selectedEvent ? registeredIds.has(selectedEvent.id) : false}
        isSaved={selectedEvent ? savedIds.has(selectedEvent.id) : false}
        isAdmin={isAdmin}
        busySave={selectedEvent ? busySaveId === selectedEvent.id : false}
        onClose={() => setSelectedEventId(null)}
        onRegister={handleOpenRegistration}
        onToggleSave={handleToggleSave}
        onEditEvent={(ev) => {
          setEditingEvent(ev);
          setAdminModalOpen(true);
        }}
      />

      {/* Event Registration Form, Preview & Confirmation Modal */}
      <EventRegistrationModal
        event={registrationEvent}
        existingRegistration={
          registrationEvent ? registrations.get(registrationEvent.id) ?? null : null
        }
        defaultName={user?.displayName || ''}
        defaultEmail={user?.email || ''}
        hasWorkspaceToken={hasWorkspaceToken}
        submitting={submittingRegistration}
        syncingReminders={syncingReminders}
        cancelling={cancellingRegistration}
        onClose={() => setRegistrationEventId(null)}
        onOpenInbox={() => setActiveTab('inbox')}
        onSubmit={handleSubmitRegistration}
        onSyncReminders={handleSyncReminders}
        onCancelRegistration={handleCancelRegistration}
      />

      {/* Admin Event Create / Edit Modal */}
      <AdminEventModal
        open={adminModalOpen}
        editingEvent={editingEvent}
        saving={savingAdminEvent}
        onClose={() => {
          setAdminModalOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleAdminSubmit}
      />

      {/* Toast Feedback Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-20 md:bottom-5 right-4 left-4 sm:left-auto z-50 flex flex-col gap-2 pointer-events-none sm:max-w-sm"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto px-4 py-3 rounded-2xl shadow-lg border text-sm font-medium ${
              toast.tone === 'success'
                ? 'bg-slate-900 text-white border-slate-800'
                : toast.tone === 'warning'
                  ? 'bg-amber-50 text-amber-900 border-amber-200'
                  : 'bg-white text-slate-800 border-slate-200'
            }`}
          >
            {toast.text}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <JamboreeShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
