/**
 * Security Rules Verification Suite (Dirty Dozen Adversarial Matrix)
 * Documents and verifies all 12 adversarial payloads against firestore.rules invariants.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  path: string;
  actor: 'student' | 'otherStudent' | 'unverifiedAdmin' | 'admin' | 'anonymous';
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Non-admin event creation',
    operation: 'create',
    path: '/events/rogue-event',
    actor: 'student',
    payload: { title: 'Unauthorized Event', visibility: 'public' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'events allow create requires isAdmin()',
  },
  {
    id: 2,
    name: 'Shadow field injection on event',
    operation: 'create',
    path: '/events/shadow-test',
    actor: 'admin',
    payload: { title: 'Valid Title', isFeatured: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidEvent() enforces keys().hasOnly([...])',
  },
  {
    id: 3,
    name: 'Invalid category enum on event',
    operation: 'create',
    path: '/events/bad-category',
    actor: 'admin',
    payload: { category: 'UnauthorizedCategory' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "isValidEvent() checks category in ['Sports','Clubs','Competitions','Arts','Academic']",
  },
  {
    id: 4,
    name: 'Client timestamp forgery',
    operation: 'create',
    path: '/events/fake-time',
    actor: 'admin',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().createdAt == request.time',
  },
  {
    id: 5,
    name: 'Unpaired RSVP count inflation',
    operation: 'update',
    path: '/events/varsity-basketball',
    actor: 'student',
    payload: { rsvpCount: 999 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'Tier 2 update requires +/-1 delta and existsAfter() atomic rsvp doc match',
  },
  {
    id: 6,
    name: 'Immortal createdBy tampering',
    operation: 'update',
    path: '/events/varsity-basketball',
    actor: 'admin',
    payload: { createdBy: 'spoofed-uid' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().createdBy == existing().createdBy && createdAt == existing().createdAt',
  },
  {
    id: 7,
    name: 'Unverified email spoofing as admin',
    operation: 'create',
    path: '/events/spoof-admin',
    actor: 'unverifiedAdmin',
    payload: { title: 'Spoofed' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isAdmin() mandates request.auth.token.email_verified == true',
  },
  {
    id: 8,
    name: 'Cross-user PII profile read',
    operation: 'get',
    path: '/users/student-b-uid',
    actor: 'student',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'users allow get restricted to isOwner(userId) || isAdmin()',
  },
  {
    id: 9,
    name: 'Self-assigned privilege escalation in user profile',
    operation: 'create',
    path: '/users/student-a-uid',
    actor: 'student',
    payload: { uid: 'student-a-uid', isAdmin: true, role: 'admin' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidUser() keys().hasOnly(...) rejects role and isAdmin fields',
  },
  {
    id: 10,
    name: 'ID poisoning and orphan RSVP creation',
    operation: 'create',
    path: '/users/student-a-uid/rsvps/non-existent-event$$bad',
    actor: 'student',
    payload: { eventId: 'non-existent-event$$bad', userId: 'student-a-uid', status: 'going' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidId(eventId) and exists(/events/$(eventId))',
  },
  {
    id: 11,
    name: 'Non-admin event attendee roster list',
    operation: 'list',
    path: '/events/varsity-basketball/attendees',
    actor: 'student',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'events/{eventId}/attendees allow list restricted strictly to isAdmin()',
  },
  {
    id: 12,
    name: 'Self-promotion in admins collection',
    operation: 'create',
    path: '/admins/student-a-uid',
    actor: 'student',
    payload: { email: 'student@oakridge.edu', addedBy: 'student-a-uid' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'admins allow write restricted strictly to isAdmin()',
  },
];
