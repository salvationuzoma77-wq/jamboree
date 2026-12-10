import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { DEFAULT_CAPACITIES_BY_ID, SAMPLE_EVENTS } from '../data/sampleEvents';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  CampusEvent,
  EventAttendee,
  EventCategory,
  EventFormValues,
  EventRegistration,
  InboxAlert,
  RegistrationFormValues,
  StudentGrade,
  validateEventForm,
  validateRegistrationForm,
} from '../types/event';

export type RegistrationConflictCode =
  | 'duplicateEmail'
  | 'eventFull'
  | 'alreadyRegisteredAccount';

export class RegistrationConflictError extends Error {
  readonly code: RegistrationConflictCode;

  constructor(code: RegistrationConflictCode, message: string) {
    super(message);
    this.name = 'RegistrationConflictError';
    this.code = code;
  }
}

function sha256FallbackHex(input: string): string {
  const utf8 = unescape(encodeURIComponent(input));
  const bytes: number[] = [];
  for (let i = 0; i < utf8.length; i++) {
    bytes.push(utf8.charCodeAt(i));
  }
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while ((bytes.length % 64) !== 56) {
    bytes.push(0);
  }
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  for (let i = 3; i >= 0; i--) bytes.push((highBits >>> (i * 8)) & 0xff);
  for (let i = 3; i >= 0; i--) bytes.push((lowBits >>> (i * 8)) & 0xff);

  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const rotr = (v: number, n: number) => (v >>> n) | (v << (32 - n));

  for (let offset = 0; offset < bytes.length; offset += 64) {
    const W = new Array<number>(64);
    for (let i = 0; i < 16; i++) {
      const idx = offset + i * 4;
      W[i] =
        (bytes[idx] << 24) |
        (bytes[idx + 1] << 16) |
        (bytes[idx + 2] << 8) |
        bytes[idx + 3];
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return H.map((v) => v.toString(16).padStart(8, '0')).join('');
}

export async function computeEmailKey(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  if (globalThis.crypto?.subtle) {
    const encoded = new TextEncoder().encode(normalized);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }
  return sha256FallbackHex(normalized);
}

function resolveEventCapacity(id: string, rawCapacity: unknown, rsvpCount: number): number {
  if (typeof rawCapacity === 'number' && Number.isInteger(rawCapacity) && rawCapacity >= 1) {
    return rawCapacity;
  }
  const mappedDefault = DEFAULT_CAPACITIES_BY_ID[id];
  if (typeof mappedDefault === 'number') {
    return Math.max(mappedDefault, rsvpCount);
  }
  return Math.max(40, rsvpCount + 10);
}

function mapEventDoc(id: string, data: Record<string, unknown>): CampusEvent {
  const category = (data.category as EventCategory) || 'Clubs';
  const rsvpCount = typeof data.rsvpCount === 'number' ? data.rsvpCount : 0;
  return {
    id,
    title: String(data.title ?? ''),
    date: String(data.date ?? ''),
    timeLabel: String(data.timeLabel ?? ''),
    sortDate: String(data.sortDate ?? ''),
    location: String(data.location ?? ''),
    category,
    shortDescription: String(data.shortDescription ?? ''),
    fullDescription: String(data.fullDescription ?? ''),
    organizer: String(data.organizer ?? ''),
    imageKey: (data.imageKey as EventCategory) || category,
    rsvpCount,
    capacity: resolveEventCapacity(id, data.capacity, rsvpCount),
    visibility: data.visibility === 'draft' ? 'draft' : 'public',
    createdBy: String(data.createdBy ?? ''),
    isSampleFallback: false,
  };
}

export function subscribeEvents(
  isAdmin: boolean,
  onData: (events: CampusEvent[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const eventsRef = collection(db, 'events');
  const eventsQuery = isAdmin
    ? query(eventsRef, limit(50))
    : query(eventsRef, where('visibility', '==', 'public'), limit(50));

  return onSnapshot(
    eventsQuery,
    (snapshot) => {
      const list = snapshot.docs.map((d) => mapEventDoc(d.id, d.data()));
      list.sort((a, b) => a.sortDate.localeCompare(b.sortDate));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'events');
      } catch (err) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    },
  );
}

export function subscribeUserRegistrations(
  uid: string,
  onData: (registrations: Map<string, EventRegistration>) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `users/${uid}/rsvps`;
  const q = query(collection(db, path), where('userId', '==', uid), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const map = new Map<string, EventRegistration>();
      snapshot.docs.forEach((d) => {
        const data = d.data();
        map.set(d.id, {
          eventId: String(data.eventId ?? d.id),
          userId: String(data.userId ?? uid),
          studentName: String(data.studentName ?? 'Registered Student'),
          studentEmail: String(data.studentEmail ?? ''),
          emailKey: typeof data.emailKey === 'string' ? data.emailKey : undefined,
          grade: (data.grade as StudentGrade) || '9th Grade',
          status: data.status === 'going' ? 'going' : 'registered',
        });
      });
      onData(map);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (err) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    },
  );
}

export function subscribeUserSavedEvents(
  uid: string,
  onData: (eventIds: Set<string>) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `users/${uid}/savedEvents`;
  const q = query(collection(db, path), where('userId', '==', uid), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const ids = new Set<string>();
      snapshot.docs.forEach((d) => {
        ids.add(d.id);
      });
      onData(ids);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (err) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    },
  );
}

export async function seedSampleEventsIfNeeded(adminUid: string): Promise<boolean> {
  const seedRef = doc(db, 'meta', 'campus_seed');
  try {
    const seedSnap = await getDoc(seedRef);
    if (seedSnap.exists() && seedSnap.data()?.seeded === true) {
      return false;
    }

    const batch = writeBatch(db);
    for (const sample of SAMPLE_EVENTS) {
      const eventRef = doc(db, 'events', sample.id);
      batch.set(eventRef, {
        title: sample.title,
        date: sample.date,
        timeLabel: sample.timeLabel,
        sortDate: sample.sortDate,
        location: sample.location,
        category: sample.category,
        shortDescription: sample.shortDescription,
        fullDescription: sample.fullDescription,
        organizer: sample.organizer,
        imageKey: sample.imageKey,
        rsvpCount: sample.rsvpCount,
        capacity: sample.capacity,
        visibility: sample.visibility,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(seedRef, {
      seeded: true,
      eventCount: SAMPLE_EVENTS.length,
      seededBy: adminUid,
      seededAt: serverTimestamp(),
    });

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'meta/campus_seed');
  }
}

export async function backfillEventCapacitiesIfNeeded(): Promise<void> {
  try {
    const snap = await getDocs(query(collection(db, 'events'), limit(50)));
    const docsMissingCapacity = snap.docs.filter((d) => typeof d.data().capacity !== 'number');
    if (docsMissingCapacity.length === 0) return;

    const batch = writeBatch(db);
    for (const d of docsMissingCapacity) {
      const data = d.data();
      const rsvpCount = typeof data.rsvpCount === 'number' ? data.rsvpCount : 0;
      const capacity = resolveEventCapacity(d.id, data.capacity, rsvpCount);
      batch.update(d.ref, {
        capacity,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'events');
  }
}

export async function backfillEventAttendeesIfNeeded(): Promise<void> {
  try {
    const eventsSnap = await getDocs(query(collection(db, 'events'), limit(50)));
    const existingEventIds = new Set(eventsSnap.docs.map((d) => d.id));
    const hasAnyRsvps = eventsSnap.docs.some((d) => {
      const count = d.data().rsvpCount;
      return typeof count === 'number' && count > 0;
    });
    if (existingEventIds.size === 0 || !hasAnyRsvps) return;

    const usersSnap = await getDocs(query(collection(db, 'users'), limit(100)));
    if (usersSnap.empty) return;

    const pendingWrites: {
      eventId: string;
      userId: string;
      payload: Record<string, unknown>;
    }[] = [];

    for (const userDoc of usersSnap.docs) {
      const uid = userDoc.id;
      const rsvpsSnap = await getDocs(query(collection(db, 'users', uid, 'rsvps'), limit(50)));
      for (const rsvpDoc of rsvpsSnap.docs) {
        const data = rsvpDoc.data();
        const eventId = String(data.eventId ?? rsvpDoc.id);
        if (!existingEventIds.has(eventId)) continue;

        const attendeeRef = doc(db, 'events', eventId, 'attendees', uid);
        const attendeeSnap = await getDoc(attendeeRef);
        if (attendeeSnap.exists()) continue;

        const studentEmail = String(data.studentEmail ?? '').trim();
        if (!studentEmail) continue;
        const emailKey =
          typeof data.emailKey === 'string' && data.emailKey.length === 64
            ? data.emailKey
            : await computeEmailKey(studentEmail);

        pendingWrites.push({
          eventId,
          userId: uid,
          payload: {
            eventId,
            userId: uid,
            studentName: String(data.studentName ?? 'Oakridge Student').slice(0, 80),
            studentEmail: studentEmail.slice(0, 160),
            emailKey,
            grade: (data.grade as StudentGrade) || '9th Grade',
            status: data.status === 'going' ? 'going' : 'registered',
            createdAt: serverTimestamp(),
          },
        });
      }
    }

    if (pendingWrites.length === 0) return;

    for (let i = 0; i < pendingWrites.length; i += 400) {
      const batch = writeBatch(db);
      for (const item of pendingWrites.slice(i, i + 400)) {
        batch.set(doc(db, 'events', item.eventId, 'attendees', item.userId), item.payload);
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'events');
  }
}

export function subscribeEventAttendees(
  eventId: string,
  onData: (attendees: EventAttendee[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `events/${eventId}/attendees`;
  const q = query(collection(db, path), limit(250));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: EventAttendee[] = snapshot.docs.map((d) => {
        const data = d.data();
        const created = data.createdAt as { toMillis?: () => number } | undefined;
        return {
          eventId: String(data.eventId ?? eventId),
          userId: String(data.userId ?? d.id),
          studentName: String(data.studentName ?? 'Registered Student'),
          studentEmail: String(data.studentEmail ?? ''),
          emailKey: String(data.emailKey ?? ''),
          grade: (data.grade as StudentGrade) || '9th Grade',
          status: data.status === 'going' ? 'going' : 'registered',
          createdAtMs: typeof created?.toMillis === 'function' ? created.toMillis() : 0,
        };
      });
      list.sort(
        (a, b) => a.createdAtMs - b.createdAtMs || a.studentName.localeCompare(b.studentName),
      );
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (err) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    },
  );
}

export async function submitEventRegistration(
  uid: string,
  eventId: string,
  values: RegistrationFormValues,
): Promise<EventRegistration> {
  const validationErrors = validateRegistrationForm(values);
  const firstError =
    validationErrors.studentName || validationErrors.studentEmail || validationErrors.grade;
  if (firstError) {
    throw new Error(firstError);
  }

  const studentName = values.studentName.trim();
  const studentEmail = values.studentEmail.trim();
  const grade = values.grade.trim() as StudentGrade;
  const emailKey = await computeEmailKey(studentEmail);

  const regPath = `users/${uid}/rsvps/${eventId}`;
  const eventRef = doc(db, 'events', eventId);
  const regRef = doc(db, 'users', uid, 'rsvps', eventId);
  const attendeeRef = doc(db, 'events', eventId, 'attendees', uid);
  const emailLockRef = doc(db, 'events', eventId, 'registeredEmails', emailKey);

  try {
    await runTransaction(db, async (tx) => {
      const eventSnap = await tx.get(eventRef);
      const regSnap = await tx.get(regRef);
      const emailLockSnap = await tx.get(emailLockRef);

      if (!eventSnap.exists()) {
        throw new Error('This event is no longer available.');
      }
      if (regSnap.exists()) {
        throw new RegistrationConflictError(
          'alreadyRegisteredAccount',
          'You have already registered for this event.',
        );
      }
      if (emailLockSnap.exists()) {
        throw new RegistrationConflictError(
          'duplicateEmail',
          'This email address is already registered for this event.',
        );
      }

      const eventData = eventSnap.data();
      const currentRsvp = typeof eventData.rsvpCount === 'number' ? eventData.rsvpCount : 0;
      const capacity = resolveEventCapacity(eventId, eventData.capacity, currentRsvp);
      if (currentRsvp >= capacity) {
        throw new RegistrationConflictError(
          'eventFull',
          'This event is full. Registration is closed.',
        );
      }

      const registrationPayload = {
        eventId,
        userId: uid,
        studentName,
        studentEmail,
        emailKey,
        grade,
        status: 'registered',
        createdAt: serverTimestamp(),
      };

      tx.set(regRef, registrationPayload);
      tx.set(attendeeRef, registrationPayload);
      tx.set(emailLockRef, {
        eventId,
        userId: uid,
        createdAt: serverTimestamp(),
      });
      tx.update(eventRef, {
        rsvpCount: currentRsvp + 1,
        updatedAt: serverTimestamp(),
      });
    });

    return {
      eventId,
      userId: uid,
      studentName,
      studentEmail,
      emailKey,
      grade,
      status: 'registered',
    };
  } catch (error) {
    if (error instanceof RegistrationConflictError) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, regPath);
  }
}

export async function cancelEventRegistration(uid: string, eventId: string): Promise<void> {
  const regPath = `users/${uid}/rsvps/${eventId}`;
  const eventRef = doc(db, 'events', eventId);
  const regRef = doc(db, 'users', uid, 'rsvps', eventId);
  const attendeeRef = doc(db, 'events', eventId, 'attendees', uid);

  try {
    await runTransaction(db, async (tx) => {
      const regSnap = await tx.get(regRef);
      const attendeeSnap = await tx.get(attendeeRef);
      const eventSnap = await tx.get(eventRef);

      let emailKey = '';
      const sourceData = regSnap.exists()
        ? regSnap.data()
        : attendeeSnap.exists()
          ? attendeeSnap.data()
          : null;
      if (sourceData) {
        if (typeof sourceData.emailKey === 'string' && sourceData.emailKey.length === 64) {
          emailKey = sourceData.emailKey;
        } else if (typeof sourceData.studentEmail === 'string' && sourceData.studentEmail.trim()) {
          emailKey = await computeEmailKey(sourceData.studentEmail);
        }
      }

      const emailLockRef = emailKey
        ? doc(db, 'events', eventId, 'registeredEmails', emailKey)
        : null;
      const emailLockSnap = emailLockRef ? await tx.get(emailLockRef) : null;

      if (regSnap.exists()) {
        tx.delete(regRef);
      }
      if (attendeeSnap.exists()) {
        tx.delete(attendeeRef);
      }
      if (emailLockRef && emailLockSnap?.exists()) {
        tx.delete(emailLockRef);
      }
      if (eventSnap.exists()) {
        const currentRsvp =
          typeof eventSnap.data().rsvpCount === 'number' ? eventSnap.data().rsvpCount : 0;
        if (currentRsvp >= 1) {
          tx.update(eventRef, {
            rsvpCount: currentRsvp - 1,
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, regPath);
  }
}

export async function removeEventAttendee(
  eventId: string,
  attendeeUserId: string,
  knownEmail?: string,
  knownEmailKey?: string,
): Promise<void> {
  const attendeePath = `events/${eventId}/attendees/${attendeeUserId}`;
  const eventRef = doc(db, 'events', eventId);
  const regRef = doc(db, 'users', attendeeUserId, 'rsvps', eventId);
  const attendeeRef = doc(db, 'events', eventId, 'attendees', attendeeUserId);

  try {
    await runTransaction(db, async (tx) => {
      const eventSnap = await tx.get(eventRef);
      const regSnap = await tx.get(regRef);
      const attendeeSnap = await tx.get(attendeeRef);

      let emailKey =
        typeof knownEmailKey === 'string' && knownEmailKey.length === 64 ? knownEmailKey : '';
      const sourceData = attendeeSnap.exists()
        ? attendeeSnap.data()
        : regSnap.exists()
          ? regSnap.data()
          : null;

      if (!emailKey && sourceData) {
        if (typeof sourceData.emailKey === 'string' && sourceData.emailKey.length === 64) {
          emailKey = sourceData.emailKey;
        } else if (typeof sourceData.studentEmail === 'string' && sourceData.studentEmail.trim()) {
          emailKey = await computeEmailKey(sourceData.studentEmail);
        }
      }
      if (!emailKey && knownEmail?.trim()) {
        emailKey = await computeEmailKey(knownEmail);
      }

      const emailLockRef = emailKey
        ? doc(db, 'events', eventId, 'registeredEmails', emailKey)
        : null;
      const emailLockSnap = emailLockRef ? await tx.get(emailLockRef) : null;

      if (regSnap.exists()) {
        tx.delete(regRef);
      }
      if (attendeeSnap.exists()) {
        tx.delete(attendeeRef);
      }
      if (emailLockRef && emailLockSnap?.exists()) {
        tx.delete(emailLockRef);
      }
      if (eventSnap.exists()) {
        const currentRsvp =
          typeof eventSnap.data().rsvpCount === 'number' ? eventSnap.data().rsvpCount : 0;
        if (currentRsvp >= 1) {
          tx.update(eventRef, {
            rsvpCount: currentRsvp - 1,
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, attendeePath);
  }
}

export async function toggleSavedEvent(
  uid: string,
  eventId: string,
  currentlySaved: boolean,
): Promise<void> {
  const savedPath = `users/${uid}/savedEvents/${eventId}`;
  const savedRef = doc(db, 'users', uid, 'savedEvents', eventId);

  try {
    if (currentlySaved) {
      await deleteDoc(savedRef);
    } else {
      await setDoc(savedRef, {
        eventId,
        userId: uid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      currentlySaved ? OperationType.DELETE : OperationType.CREATE,
      savedPath,
    );
  }
}

export async function createCampusEvent(
  adminUid: string,
  values: EventFormValues,
): Promise<string> {
  const validationError = validateEventForm(values);
  if (validationError) {
    throw new Error(validationError);
  }

  try {
    const docRef = await addDoc(collection(db, 'events'), {
      title: values.title.trim(),
      date: values.date.trim(),
      timeLabel: values.timeLabel.trim(),
      sortDate: values.sortDate.trim(),
      location: values.location.trim(),
      category: values.category,
      shortDescription: values.shortDescription.trim(),
      fullDescription: values.fullDescription.trim(),
      organizer: values.organizer.trim(),
      imageKey: values.category,
      rsvpCount: 0,
      capacity: Math.trunc(Number(values.capacity)),
      visibility: values.visibility,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'events');
  }
}

export async function updateCampusEvent(
  eventId: string,
  values: EventFormValues,
  currentRsvpCount = 0,
): Promise<void> {
  const validationError = validateEventForm(values, currentRsvpCount);
  if (validationError) {
    throw new Error(validationError);
  }

  const eventPath = `events/${eventId}`;
  try {
    await updateDoc(doc(db, 'events', eventId), {
      title: values.title.trim(),
      date: values.date.trim(),
      timeLabel: values.timeLabel.trim(),
      sortDate: values.sortDate.trim(),
      location: values.location.trim(),
      category: values.category,
      shortDescription: values.shortDescription.trim(),
      fullDescription: values.fullDescription.trim(),
      organizer: values.organizer.trim(),
      imageKey: values.category,
      capacity: Math.trunc(Number(values.capacity)),
      visibility: values.visibility,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, eventPath);
  }
}

export async function deleteCampusEvent(eventId: string): Promise<void> {
  const eventPath = `events/${eventId}`;
  try {
    await deleteDoc(doc(db, 'events', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, eventPath);
  }
}

export function subscribeUserInbox(
  uid: string,
  onData: (alerts: InboxAlert[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `users/${uid}/inbox`;
  const q = query(collection(db, path), where('userId', '==', uid), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: InboxAlert[] = snapshot.docs.map((d) => {
        const data = d.data();
        const created = data.createdAt as { toMillis?: () => number } | undefined;
        return {
          id: d.id,
          eventId: String(data.eventId ?? ''),
          userId: String(data.userId ?? uid),
          eventTitle: String(data.eventTitle ?? ''),
          eventDate: String(data.eventDate ?? ''),
          timeLabel: String(data.timeLabel ?? ''),
          location: String(data.location ?? ''),
          category: (data.category as EventCategory) || 'Clubs',
          organizer: String(data.organizer ?? ''),
          studentName: String(data.studentName ?? ''),
          recipientEmail: String(data.recipientEmail ?? ''),
          grade: (data.grade as StudentGrade) || '9th Grade',
          emailSent: Boolean(data.emailSent),
          calendarSynced: Boolean(data.calendarSynced),
          calendarEventId: String(data.calendarEventId ?? ''),
          calendarHtmlLink: String(data.calendarHtmlLink ?? ''),
          read: Boolean(data.read),
          createdAtMs: typeof created?.toMillis === 'function' ? created.toMillis() : 0,
        };
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (err) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    },
  );
}

export async function createInboxAlert(
  uid: string,
  event: CampusEvent,
  registration: EventRegistration,
): Promise<string> {
  const path = `users/${uid}/inbox`;
  try {
    const docRef = await addDoc(collection(db, path), {
      eventId: event.id,
      userId: uid,
      eventTitle: event.title.slice(0, 100),
      eventDate: event.date.slice(0, 40),
      timeLabel: event.timeLabel.slice(0, 30),
      location: event.location.slice(0, 80),
      category: event.category,
      organizer: event.organizer.slice(0, 80),
      studentName: registration.studentName.slice(0, 80),
      recipientEmail: registration.studentEmail.slice(0, 160),
      grade: registration.grade,
      emailSent: false,
      calendarSynced: false,
      calendarEventId: '',
      calendarHtmlLink: '',
      read: false,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInboxAlertSyncStatus(
  uid: string,
  alertId: string,
  updates: {
    emailSent?: boolean;
    calendarSynced?: boolean;
    calendarEventId?: string;
    calendarHtmlLink?: string;
  },
): Promise<void> {
  const path = `users/${uid}/inbox/${alertId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'inbox', alertId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markInboxAlertRead(
  uid: string,
  alertId: string,
  read: boolean,
): Promise<void> {
  const path = `users/${uid}/inbox/${alertId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'inbox', alertId), { read });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInboxAlert(uid: string, alertId: string): Promise<void> {
  const path = `users/${uid}/inbox/${alertId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'inbox', alertId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

