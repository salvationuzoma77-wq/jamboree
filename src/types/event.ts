export type EventCategory = 'Sports' | 'Clubs' | 'Competitions' | 'Arts' | 'Academic';

export const EVENT_CATEGORIES: EventCategory[] = [
  'Sports',
  'Clubs',
  'Competitions',
  'Arts',
  'Academic',
];

export type EventVisibility = 'public' | 'draft';

export type StudentGrade = '9th Grade' | '10th Grade' | '11th Grade' | '12th Grade';

export const STUDENT_GRADES: StudentGrade[] = [
  '9th Grade',
  '10th Grade',
  '11th Grade',
  '12th Grade',
];

export interface CampusEvent {
  id: string;
  title: string;
  date: string;
  timeLabel: string;
  sortDate: string;
  location: string;
  category: EventCategory;
  shortDescription: string;
  fullDescription: string;
  organizer: string;
  imageKey: EventCategory;
  rsvpCount: number;
  capacity: number;
  visibility: EventVisibility;
  createdBy: string;
  isSampleFallback?: boolean;
}

export interface EventFormValues {
  title: string;
  date: string;
  timeLabel: string;
  sortDate: string;
  location: string;
  category: EventCategory;
  shortDescription: string;
  fullDescription: string;
  organizer: string;
  capacity: number;
  visibility: EventVisibility;
}

export interface RegistrationFormValues {
  studentName: string;
  studentEmail: string;
  grade: string;
}

export interface RegistrationFormErrors {
  studentName?: string;
  studentEmail?: string;
  grade?: string;
}

export interface EventRegistration {
  eventId: string;
  userId: string;
  studentName: string;
  studentEmail: string;
  emailKey?: string;
  grade: StudentGrade;
  status: 'registered' | 'going';
}

export interface EventAttendee {
  eventId: string;
  userId: string;
  studentName: string;
  studentEmail: string;
  emailKey: string;
  grade: StudentGrade;
  status: 'registered' | 'going';
  createdAtMs: number;
}

export interface InboxAlert {
  id: string;
  eventId: string;
  userId: string;
  eventTitle: string;
  eventDate: string;
  timeLabel: string;
  location: string;
  category: EventCategory;
  organizer: string;
  studentName: string;
  recipientEmail: string;
  grade: StudentGrade;
  emailSent: boolean;
  calendarSynced: boolean;
  calendarEventId: string;
  calendarHtmlLink: string;
  read: boolean;
  createdAtMs: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

/**
 * Verbatim validation constants synchronized with firebase-blueprint.json
 */
export const EVENT_VALIDATION = {
  titleMin: 3,
  titleMax: 100,
  dateMin: 3,
  dateMax: 40,
  timeMin: 2,
  timeMax: 30,
  sortDateRegex: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  locationMin: 2,
  locationMax: 80,
  shortDescMin: 10,
  shortDescMax: 220,
  fullDescMin: 10,
  fullDescMax: 1200,
  organizerMin: 2,
  organizerMax: 80,
  capacityMin: 1,
  capacityMax: 5000,
} as const;

export function getSpotsLeft(event: Pick<CampusEvent, 'capacity' | 'rsvpCount'>): number {
  return Math.max(0, event.capacity - event.rsvpCount);
}

export function isEventFull(event: Pick<CampusEvent, 'capacity' | 'rsvpCount'>): boolean {
  return getSpotsLeft(event) <= 0;
}

export function formatSpotsLeftLabel(
  event: Pick<CampusEvent, 'capacity' | 'rsvpCount'>,
): string {
  const spotsLeft = getSpotsLeft(event);
  if (spotsLeft <= 0) return 'Event Full';
  if (spotsLeft === 1) return '1 spot left';
  return `${spotsLeft} spots left`;
}

export const REGISTRATION_VALIDATION = {
  nameMin: 2,
  nameMax: 80,
  emailMin: 5,
  emailMax: 160,
  emailRegex: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
} as const;

export function validateRegistrationForm(
  values: RegistrationFormValues,
): RegistrationFormErrors {
  const errors: RegistrationFormErrors = {};
  const trimmedName = values.studentName.trim();
  const trimmedEmail = values.studentEmail.trim();
  const trimmedGrade = values.grade.trim();

  if (!trimmedName) {
    errors.studentName = 'Please enter your full name.';
  } else if (
    trimmedName.length < REGISTRATION_VALIDATION.nameMin ||
    trimmedName.length > REGISTRATION_VALIDATION.nameMax
  ) {
    errors.studentName = `Name must be between ${REGISTRATION_VALIDATION.nameMin} and ${REGISTRATION_VALIDATION.nameMax} characters.`;
  }

  if (!trimmedEmail) {
    errors.studentEmail = 'Please enter your email address.';
  } else if (
    trimmedEmail.length < REGISTRATION_VALIDATION.emailMin ||
    trimmedEmail.length > REGISTRATION_VALIDATION.emailMax ||
    !REGISTRATION_VALIDATION.emailRegex.test(trimmedEmail)
  ) {
    errors.studentEmail = 'Please enter a valid email address.';
  }

  if (!trimmedGrade) {
    errors.grade = 'Please select your grade.';
  } else if (!STUDENT_GRADES.includes(trimmedGrade as StudentGrade)) {
    errors.grade = 'Please choose a valid grade (9th to 12th Grade).';
  }

  return errors;
}

export function validateEventForm(
  values: EventFormValues,
  minCapacity: number = EVENT_VALIDATION.capacityMin,
): string | null {
  const title = values.title.trim();
  if (title.length < EVENT_VALIDATION.titleMin || title.length > EVENT_VALIDATION.titleMax) {
    return `Title must be between ${EVENT_VALIDATION.titleMin} and ${EVENT_VALIDATION.titleMax} characters.`;
  }
  const date = values.date.trim();
  if (date.length < EVENT_VALIDATION.dateMin || date.length > EVENT_VALIDATION.dateMax) {
    return `Date label must be between ${EVENT_VALIDATION.dateMin} and ${EVENT_VALIDATION.dateMax} characters.`;
  }
  const timeLabel = values.timeLabel.trim();
  if (timeLabel.length < EVENT_VALIDATION.timeMin || timeLabel.length > EVENT_VALIDATION.timeMax) {
    return `Time must be between ${EVENT_VALIDATION.timeMin} and ${EVENT_VALIDATION.timeMax} characters.`;
  }
  if (!EVENT_VALIDATION.sortDateRegex.test(values.sortDate.trim())) {
    return 'Calendar date must use YYYY-MM-DD format.';
  }
  const location = values.location.trim();
  if (location.length < EVENT_VALIDATION.locationMin || location.length > EVENT_VALIDATION.locationMax) {
    return `Location must be between ${EVENT_VALIDATION.locationMin} and ${EVENT_VALIDATION.locationMax} characters.`;
  }
  if (!EVENT_CATEGORIES.includes(values.category)) {
    return 'Please select a valid category.';
  }
  const shortDescription = values.shortDescription.trim();
  if (
    shortDescription.length < EVENT_VALIDATION.shortDescMin ||
    shortDescription.length > EVENT_VALIDATION.shortDescMax
  ) {
    return `Short description must be between ${EVENT_VALIDATION.shortDescMin} and ${EVENT_VALIDATION.shortDescMax} characters.`;
  }
  const fullDescription = values.fullDescription.trim();
  if (
    fullDescription.length < EVENT_VALIDATION.fullDescMin ||
    fullDescription.length > EVENT_VALIDATION.fullDescMax
  ) {
    return `Full description must be between ${EVENT_VALIDATION.fullDescMin} and ${EVENT_VALIDATION.fullDescMax} characters.`;
  }
  const organizer = values.organizer.trim();
  if (
    organizer.length < EVENT_VALIDATION.organizerMin ||
    organizer.length > EVENT_VALIDATION.organizerMax
  ) {
    return `Organizer must be between ${EVENT_VALIDATION.organizerMin} and ${EVENT_VALIDATION.organizerMax} characters.`;
  }
  const cap = Number(values.capacity);
  if (
    !Number.isInteger(cap) ||
    cap < EVENT_VALIDATION.capacityMin ||
    cap > EVENT_VALIDATION.capacityMax
  ) {
    return `Capacity must be a whole number between ${EVENT_VALIDATION.capacityMin} and ${EVENT_VALIDATION.capacityMax}.`;
  }
  if (cap < minCapacity) {
    return `Capacity cannot be less than the ${minCapacity} already-registered students.`;
  }
  return null;
}
