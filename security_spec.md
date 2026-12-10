# jamboree Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Public Catalog vs. Draft Isolation**: Visitors and students can read `/events/{eventId}` only when `visibility == 'public'`. Draft events are visible exclusively to verified admins (`isAdmin()`).
2. **Admin-Only Event Management**: Only verified admins (`isAdmin()`, bootstrapped via verified `salvationuzoma77@gmail.com` or `/admins/{uid}`) may create, delete, or edit event metadata (`title`, `date`, `location`, `category`, etc.).
3. **Atomic RSVP Integrity**: A student RSVP at `/users/{uid}/rsvps/{eventId}` cannot exist without a corresponding existing `/events/{eventId}` document, and creating/deleting an RSVP MUST atomically increment/decrement `rsvpCount` on `/events/{eventId}` by exactly `1` in the same batch (`getAfter` / `existsAfter`).
4. **Owner-Only PII Isolation**: `/users/{uid}` contains `email` and `displayName` and is readable/writable strictly by `uid == request.auth.uid` or `isAdmin()`. No blanket `isSignedIn()` reads or list scraping.
5. **No Self-Assigned Roles**: Users cannot inject `role`, `isAdmin`, or arbitrary fields into `/users/{uid}` or write to `/admins/{adminId}`.
6. **Strict Schema & Server Timestamps**: Every document write validates exact key sets (`hasAll` + `hasOnly`), string length bounds, regex patterns (`sortDate`, document IDs), and server timestamps (`request.time`).
7. **Event Attendee Roster Isolation**: `/events/{eventId}/attendees/{userId}` stores student PII (`studentName`, `studentEmail`, `grade`) strictly for verified admins (`list` / `get` / atomic `delete`) or the owning student (`get` / paired atomic `create` & `delete`).

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Target Path | Attack Vector | Malicious Payload / Action | Expected Result |
| :- | :--- | :--- | :--- | :--- |
| 1 | `/events/{eventId}` | Non-admin event creation | Student attempts `create` on `/events/hacked-event` | `PERMISSION_DENIED` |
| 2 | `/events/{eventId}` | Shadow field injection | Admin creates event with extra `isFeatured: true` ghost key | `PERMISSION_DENIED` |
| 3 | `/events/{eventId}` | Category enum bypass | Admin creates event with `category: "Party"` | `PERMISSION_DENIED` |
| 4 | `/events/{eventId}` | Client timestamp forgery | Admin creates event with `createdAt: Timestamp(2020-01-01)` | `PERMISSION_DENIED` |
| 5 | `/events/{eventId}` | Unpaired RSVP count inflation | Student updates `rsvpCount: 999` without batch RSVP doc | `PERMISSION_DENIED` |
| 6 | `/events/{eventId}` | Immortal field tampering | Admin updates `createdBy` to another UID | `PERMISSION_DENIED` |
| 7 | `/events/{eventId}` | Unverified email spoofing | Unverified token matching admin email attempts write | `PERMISSION_DENIED` |
| 8 | `/users/{otherUid}` | PII cross-user read | Student A reads `/users/{studentB}` email/profile | `PERMISSION_DENIED` |
| 9 | `/users/{uid}` | Privilege escalation | Student writes `isAdmin: true` in `/users/{uid}` | `PERMISSION_DENIED` |
| 10 | `/users/{uid}/rsvps/{badId}` | ID poisoning + orphan RSVP | Student creates RSVP for non-existent event or oversized ID | `PERMISSION_DENIED` |
| 11 | `/events/{eventId}/attendees` | Non-admin attendee roster list | Student attempts `list` on `/events/{eventId}/attendees` | `PERMISSION_DENIED` |
| 12 | `/admins/{uid}` | Self-promotion to admin | Student creates `/admins/{selfUid}` | `PERMISSION_DENIED` |

