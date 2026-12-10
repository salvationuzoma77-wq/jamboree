import { useEffect, useState, type FormEvent } from 'react';
import {
  BellRing,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  ExternalLink,
  Inbox,
  Mail,
  MapPin,
  X,
} from 'lucide-react';
import { RegistrationConflictError } from '../services/eventsService';
import {
  CampusEvent,
  EventRegistration,
  formatSpotsLeftLabel,
  getSpotsLeft,
  isEventFull,
  REGISTRATION_VALIDATION,
  RegistrationFormErrors,
  RegistrationFormValues,
  STUDENT_GRADES,
  validateRegistrationForm,
} from '../types/event';

export interface ReminderSyncOutcome {
  emailSent: boolean;
  calendarSynced: boolean;
  calendarHtmlLink: string;
  warningMessage?: string;
  activationLinks?: { label: string; url: string }[];
}

interface EventRegistrationModalProps {
  event: CampusEvent | null;
  existingRegistration: EventRegistration | null;
  defaultName: string;
  defaultEmail: string;
  hasWorkspaceToken: boolean;
  submitting: boolean;
  syncingReminders: boolean;
  cancelling: boolean;
  onClose: () => void;
  onOpenInbox: () => void;
  onSubmit: (
    event: CampusEvent,
    values: RegistrationFormValues,
  ) => Promise<{ registration: EventRegistration; alertId: string }>;
  onSyncReminders: (
    event: CampusEvent,
    registration: EventRegistration,
    alertId: string,
  ) => Promise<ReminderSyncOutcome>;
  onCancelRegistration: (event: CampusEvent) => Promise<void>;
}

type ModalStep = 'form' | 'preview' | 'confirmed';

export function EventRegistrationModal({
  event,
  existingRegistration,
  defaultName,
  defaultEmail,
  hasWorkspaceToken,
  submitting,
  syncingReminders,
  cancelling,
  onClose,
  onOpenInbox,
  onSubmit,
  onSyncReminders,
  onCancelRegistration,
}: EventRegistrationModalProps) {
  const [studentName, setStudentName] = useState(defaultName);
  const [studentEmail, setStudentEmail] = useState(defaultEmail);
  const [grade, setGrade] = useState('');
  const [errors, setErrors] = useState<RegistrationFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [step, setStep] = useState<ModalStep>('form');
  const [activeRecord, setActiveRecord] = useState<EventRegistration | null>(null);
  const [activeAlertId, setActiveAlertId] = useState<string>('');
  const [syncOutcome, setSyncOutcome] = useState<ReminderSyncOutcome | null>(null);

  useEffect(() => {
    if (!event) return;
    setStudentName(defaultName);
    setStudentEmail(defaultEmail);
    setGrade('');
    setErrors({});
    setSubmitError(null);
    setActiveAlertId('');
    setSyncOutcome(null);

    if (existingRegistration) {
      setActiveRecord(existingRegistration);
      setStep('confirmed');
    } else {
      setActiveRecord(null);
      setStep('form');
    }
  }, [event?.id, defaultName, defaultEmail]);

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

  const displayRecord = activeRecord ?? existingRegistration;
  const spotsLeft = getSpotsLeft(event);
  const eventFull = isEventFull(event);
  const spotsLabel = formatSpotsLeftLabel(event);

  const handleSubmitForm = async (e: FormEvent) => {
    e.preventDefault();
    if (eventFull && !existingRegistration) {
      setSubmitError('This event is full. Registration is closed.');
      return;
    }

    const values: RegistrationFormValues = {
      studentName,
      studentEmail,
      grade,
    };
    const nextErrors = validateRegistrationForm(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitError(null);
    try {
      const { registration, alertId } = await onSubmit(event, values);
      setActiveRecord(registration);
      setActiveAlertId(alertId);
      setStep('preview');
    } catch (err) {
      if (err instanceof RegistrationConflictError && err.code === 'duplicateEmail') {
        setErrors({ studentEmail: err.message });
      } else {
        setSubmitError(
          err instanceof Error ? err.message : 'Unable to complete registration. Please try again.',
        );
      }
    }
  };

  const handleConfirmSync = async () => {
    if (!displayRecord) return;
    setSubmitError(null);
    try {
      const outcome = await onSyncReminders(event, displayRecord, activeAlertId);
      setSyncOutcome(outcome);
      setStep('confirmed');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to sync Gmail and Calendar right now.',
      );
    }
  };

  const handleSkipSync = () => {
    setSyncOutcome({
      emailSent: false,
      calendarSynced: false,
      calendarHtmlLink: '',
    });
    setStep('confirmed');
  };

  const handleCancel = async () => {
    setSubmitError(null);
    try {
      await onCancelRegistration(event);
      setActiveRecord(null);
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to cancel registration. Please try again.',
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="registration-modal-title"
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center bg-white">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="px-6 sm:px-7 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-sky-700">{event.category}</p>
            <h2
              id="registration-modal-title"
              className="font-display mt-0.5 text-lg sm:text-xl font-bold text-slate-900 leading-snug"
            >
              {step === 'form'
                ? 'Register for Event'
                : step === 'preview'
                  ? 'Confirm Email & Calendar Reminder'
                  : 'Registration Details'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration modal"
            className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 sm:p-7">
          {/* Event Summary Banner */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200/80">
            <p className="font-display font-bold text-slate-900 text-base leading-snug">
              {event.title}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-slate-600">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                {event.date}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                {event.timeLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                {event.location}
              </span>
            </div>
            <p
              className={`mt-2.5 text-[13px] font-semibold tabular-nums ${
                eventFull
                  ? 'text-rose-700'
                  : spotsLeft <= 5
                    ? 'text-amber-700'
                    : 'text-slate-600'
              }`}
            >
              {spotsLabel}
            </p>
          </div>

          {step === 'form' && eventFull && !existingRegistration && (
            <div
              role="alert"
              className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium"
            >
              This event has reached capacity and is full. Registration is closed.
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium"
            >
              {submitError}
            </div>
          )}

          {step === 'form' && (
            /* Step 1: Registration Form */
            <form noValidate onSubmit={handleSubmitForm} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="reg-student-name"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Student Full Name
                </label>
                <input
                  id="reg-student-name"
                  type="text"
                  maxLength={REGISTRATION_VALIDATION.nameMax}
                  value={studentName}
                  onChange={(e) => {
                    setStudentName(e.target.value);
                    if (errors.studentName) {
                      setErrors((prev) => ({ ...prev, studentName: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.studentName)}
                  aria-describedby={errors.studentName ? 'reg-name-error' : undefined}
                  placeholder="Enter your full name"
                  className={`mt-1.5 w-full min-h-[46px] px-3.5 py-2 rounded-xl border text-[15px] text-slate-900 focus:outline-none focus:ring-2 ${
                    errors.studentName
                      ? 'border-rose-400 focus:ring-rose-500 focus:border-rose-500 bg-rose-50/30'
                      : 'border-slate-200 focus:ring-sky-500 focus:border-sky-500'
                  }`}
                />
                {errors.studentName && (
                  <p id="reg-name-error" role="alert" className="mt-1.5 text-[13px] font-medium text-rose-700">
                    {errors.studentName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reg-student-email"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Email Address
                </label>
                <input
                  id="reg-student-email"
                  type="email"
                  maxLength={REGISTRATION_VALIDATION.emailMax}
                  value={studentEmail}
                  onChange={(e) => {
                    setStudentEmail(e.target.value);
                    if (errors.studentEmail) {
                      setErrors((prev) => ({ ...prev, studentEmail: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.studentEmail)}
                  aria-describedby={errors.studentEmail ? 'reg-email-error' : undefined}
                  placeholder="student@oakridgehigh.edu"
                  className={`mt-1.5 w-full min-h-[46px] px-3.5 py-2 rounded-xl border text-[15px] text-slate-900 focus:outline-none focus:ring-2 ${
                    errors.studentEmail
                      ? 'border-rose-400 focus:ring-rose-500 focus:border-rose-500 bg-rose-50/30'
                      : 'border-slate-200 focus:ring-sky-500 focus:border-sky-500'
                  }`}
                />
                {errors.studentEmail && (
                  <p id="reg-email-error" role="alert" className="mt-1.5 text-[13px] font-medium text-rose-700">
                    {errors.studentEmail}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reg-student-grade"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Grade
                </label>
                <select
                  id="reg-student-grade"
                  value={grade}
                  onChange={(e) => {
                    setGrade(e.target.value);
                    if (errors.grade) {
                      setErrors((prev) => ({ ...prev, grade: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.grade)}
                  aria-describedby={errors.grade ? 'reg-grade-error' : undefined}
                  className={`mt-1.5 w-full min-h-[46px] px-3.5 py-2 rounded-xl border text-[15px] bg-white focus:outline-none focus:ring-2 ${
                    grade ? 'text-slate-900' : 'text-slate-500'
                  } ${
                    errors.grade
                      ? 'border-rose-400 focus:ring-rose-500 focus:border-rose-500 bg-rose-50/30'
                      : 'border-slate-200 focus:ring-sky-500 focus:border-sky-500'
                  }`}
                >
                  <option value="">Select your grade</option>
                  {STUDENT_GRADES.map((g) => (
                    <option key={g} value={g} className="text-slate-900">
                      {g}
                    </option>
                  ))}
                </select>
                {errors.grade && (
                  <p id="reg-grade-error" role="alert" className="mt-1.5 text-[13px] font-medium text-rose-700">
                    {errors.grade}
                  </p>
                )}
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
                  disabled={submitting || (eventFull && !existingRegistration)}
                  className="min-h-[44px] px-6 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Submitting...'
                    : eventFull && !existingRegistration
                      ? 'Event Full'
                      : 'Submit Registration'}
                </button>
              </div>
            </form>
          )}

          {step === 'preview' && displayRecord && (
            /* Step 2: Explicit Preview & Confirm for Gmail + Google Calendar */
            <div className="mt-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Registration saved! Send your reminders?
                  </h3>
                  <p className="mt-1 text-[15px] text-slate-600 leading-relaxed">
                    Review what will be sent to your Google account so you do not forget this
                    activity:
                  </p>
                </div>
              </div>

              <div className="divide-y divide-slate-200/80 rounded-2xl border border-slate-200 bg-white px-4 text-sm">
                <div className="py-3.5 flex items-start gap-3">
                  <Mail className="w-4 h-4 text-sky-600 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-slate-900">Send Confirmation Email via Gmail</p>
                    <p className="mt-0.5 text-[13px] text-slate-600">
                      To: <span className="font-medium text-slate-800">{displayRecord.studentEmail}</span>
                    </p>
                    <p className="text-[13px] text-slate-500">
                      Includes event date, time, location, organizer, and full description.
                    </p>
                  </div>
                </div>

                <div className="py-3.5 flex items-start gap-3">
                  <CalendarPlus className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-slate-900">Add to Google Calendar</p>
                    <p className="mt-0.5 text-[13px] text-slate-600 tabular-nums">
                      {event.date} · {event.timeLabel} at {event.location}
                    </p>
                    <p className="mt-0.5 text-[13px] text-slate-500 inline-flex items-center gap-1">
                      <BellRing className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                      Reminders set for 1 day before and 30 minutes before
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={syncingReminders}
                  onClick={handleSkipSync}
                  className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
                >
                  Skip for Now
                </button>
                <button
                  type="button"
                  disabled={syncingReminders}
                  onClick={handleConfirmSync}
                  className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {syncingReminders
                    ? 'Sending & Adding...'
                    : hasWorkspaceToken
                      ? 'Confirm & Send Reminders'
                      : 'Connect Google & Confirm'}
                </button>
              </div>
            </div>
          )}

          {step === 'confirmed' && displayRecord && (
            /* Step 3: Confirmation Screen */
            <div className="mt-6">
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
                </div>
                <h3 className="font-display mt-3 text-xl font-extrabold text-slate-900">
                  {syncOutcome ? 'Registration Confirmed!' : 'You are registered'}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed max-w-sm">
                  Your spot for {event.title} is confirmed and saved to your campus schedule and
                  in-app Inbox.
                </p>
              </div>

              {syncOutcome?.warningMessage && (
                <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium space-y-2">
                  <p>{syncOutcome.warningMessage}</p>
                  {syncOutcome.activationLinks && syncOutcome.activationLinks.length > 0 && (
                    <div className="flex flex-wrap gap-3 pt-0.5">
                      {syncOutcome.activationLinks.map((link) => (
                        <a
                          key={link.url}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline"
                        >
                          <span>{link.label}</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Sync Delivery Checklist */}
              <div className="mt-5 divide-y divide-slate-200/80 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 text-xs sm:text-sm">
                <div className="py-3 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                    <Inbox className="w-4 h-4 text-sky-600" aria-hidden="true" />
                    In-App Inbox Alert
                  </span>
                  <span className="font-semibold text-emerald-700">Saved</span>
                </div>

                {syncOutcome && (
                  <>
                    <div className="py-3 flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                        <Mail className="w-4 h-4 text-sky-600" aria-hidden="true" />
                        Email Alert
                      </span>
                      <span
                        className={`font-semibold ${
                          syncOutcome.emailSent ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {syncOutcome.emailSent ? 'Sent via Gmail' : 'Not sent'}
                      </span>
                    </div>

                    <div className="py-3 flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                        <CalendarPlus className="w-4 h-4 text-amber-500" aria-hidden="true" />
                        Google Calendar
                      </span>
                      {syncOutcome.calendarSynced ? (
                        syncOutcome.calendarHtmlLink ? (
                          <a
                            href={syncOutcome.calendarHtmlLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline"
                          >
                            <span>Added (Open)</span>
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="font-semibold text-emerald-700">Reminder Added</span>
                        )
                      ) : (
                        <span className="font-semibold text-slate-500">Not added</span>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Student Details */}
              <dl className="mt-4 divide-y divide-slate-200/80 rounded-2xl border border-slate-200 bg-white px-4 text-sm">
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Student Name</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {displayRecord.studentName}
                  </dd>
                </div>
                {displayRecord.studentEmail && (
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Email</dt>
                    <dd className="font-semibold text-slate-900 text-right break-all">
                      {displayRecord.studentEmail}
                    </dd>
                  </div>
                )}
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Grade</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {displayRecord.grade}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleCancel}
                  className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-60 text-sm font-semibold transition-colors cursor-pointer"
                >
                  {cancelling ? 'Cancelling...' : 'Cancel Registration'}
                </button>

                <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenInbox();
                    }}
                    className="flex-1 sm:flex-initial min-h-[44px] px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    View Inbox
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 sm:flex-initial min-h-[44px] px-6 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
