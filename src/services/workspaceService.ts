import { CampusEvent, EventRegistration } from '../types/event';

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseTimeTo24Hour(timeLabel: string): { hours: number; minutes: number } {
  const match = timeLabel.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) {
    return { hours: 15, minutes: 30 };
  }
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridiem = match[3]?.toUpperCase();

  if (meridiem === 'PM' && hours < 12) {
    hours += 12;
  } else if (meridiem === 'AM' && hours === 12) {
    hours = 0;
  }

  return {
    hours: Math.min(23, Math.max(0, hours)),
    minutes: Math.min(59, Math.max(0, minutes)),
  };
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function buildCalendarTimeWindow(
  sortDate: string,
  timeLabel: string,
  durationMinutes = 90,
): { startDateTime: string; endDateTime: string; timeZone: string } {
  const timeZone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York';
  const { hours, minutes } = parseTimeTo24Hour(timeLabel);

  const [y, m, d] = sortDate.split('-').map(Number);
  const startTotalMinutes = hours * 60 + minutes;
  const endTotalMinutes = startTotalMinutes + durationMinutes;

  const endDateObj = new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
  endDateObj.setUTCMinutes(endTotalMinutes);

  const endYear = endDateObj.getUTCFullYear();
  const endMonth = pad2(endDateObj.getUTCMonth() + 1);
  const endDay = pad2(endDateObj.getUTCDate());
  const endHour = pad2(endDateObj.getUTCHours());
  const endMin = pad2(endDateObj.getUTCMinutes());

  const startDateTime = `${sortDate}T${pad2(hours)}:${pad2(minutes)}:00`;
  const endDateTime = `${endYear}-${endMonth}-${endDay}T${endHour}:${endMin}:00`;

  return { startDateTime, endDateTime, timeZone };
}

export type WorkspaceErrorReason =
  | 'accessNotConfigured'
  | 'insufficientPermissions'
  | 'unauthorized'
  | 'unknown';

export class WorkspaceApiError extends Error {
  readonly service: 'gmail' | 'calendar';
  readonly status: number;
  readonly reason: WorkspaceErrorReason;
  readonly activationUrl?: string;

  constructor(options: {
    service: 'gmail' | 'calendar';
    status: number;
    reason: WorkspaceErrorReason;
    message: string;
    activationUrl?: string;
  }) {
    super(options.message);
    this.name = 'WorkspaceApiError';
    this.service = options.service;
    this.status = options.status;
    this.reason = options.reason;
    this.activationUrl = options.activationUrl;
  }
}

async function parseGoogleApiError(
  response: Response,
  service: 'gmail' | 'calendar',
): Promise<WorkspaceApiError> {
  const rawText = await response.text();
  let apiMessage = rawText;
  let apiReason = '';

  try {
    const parsed = JSON.parse(rawText) as {
      error?: {
        message?: string;
        errors?: Array<{ reason?: string; message?: string }>;
        details?: Array<{ reason?: string }>;
      };
    };
    apiMessage = parsed.error?.message || rawText;
    apiReason =
      parsed.error?.errors?.[0]?.reason ||
      parsed.error?.details?.[0]?.reason ||
      '';
  } catch {
    // Plain text error body
  }

  const urlMatch = apiMessage.match(
    /https:\/\/console\.developers\.google\.com\/apis\/api\/[^\s,"']+/,
  );

  let reason: WorkspaceErrorReason = 'unknown';
  if (response.status === 401) {
    reason = 'unauthorized';
  } else if (
    apiReason === 'accessNotConfigured' ||
    apiReason === 'SERVICE_DISABLED' ||
    apiMessage.includes('has not been used in project') ||
    apiMessage.includes('is disabled')
  ) {
    reason = 'accessNotConfigured';
  } else if (
    apiReason === 'insufficientPermissions' ||
    apiMessage.includes('insufficient authentication scopes')
  ) {
    reason = 'insufficientPermissions';
  }

  return new WorkspaceApiError({
    service,
    status: response.status,
    reason,
    message: apiMessage,
    activationUrl: urlMatch?.[0],
  });
}

export async function sendRegistrationEmailAlert(
  accessToken: string,
  event: CampusEvent,
  registration: EventRegistration,
): Promise<void> {
  const subject = `Registration Confirmed: ${event.title} (${event.date})`;
  const htmlBody = `
    <div style="font-family: 'DM Sans', Arial, sans-serif; color: #0f172a; max-width: 580px; margin: 0 auto; padding: 24px; background-color: #f8fafc;">
      <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px;">
        <p style="margin: 0 0 6px; font-size: 13px; font-weight: 700; color: #0284c7;">
          jamboree · Oakridge High School
        </p>
        <h1 style="margin: 0 0 12px; font-size: 22px; color: #0f172a;">
          You're registered for ${escapeHtml(event.title)}
        </h1>
        <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.6; color: #475569;">
          Hi ${escapeHtml(registration.studentName)}, your spot is confirmed. Here are your event details:
        </p>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; background-color: #f8fafc; border-radius: 12px;">
          <tr>
            <td style="padding: 10px 14px; font-size: 13px; color: #64748b; width: 130px;">Category</td>
            <td style="padding: 10px 14px; font-size: 14px; font-weight: 600; color: #0f172a;">${escapeHtml(event.category)}</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; font-size: 13px; color: #64748b;">Date &amp; Time</td>
            <td style="padding: 10px 14px; font-size: 14px; font-weight: 600; color: #0f172a;">${escapeHtml(event.date)} at ${escapeHtml(event.timeLabel)}</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; font-size: 13px; color: #64748b;">Location</td>
            <td style="padding: 10px 14px; font-size: 14px; font-weight: 600; color: #0f172a;">${escapeHtml(event.location)}</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; font-size: 13px; color: #64748b;">Organizer</td>
            <td style="padding: 10px 14px; font-size: 14px; font-weight: 600; color: #0f172a;">${escapeHtml(event.organizer)}</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; font-size: 13px; color: #64748b;">Registered Grade</td>
            <td style="padding: 10px 14px; font-size: 14px; font-weight: 600; color: #0f172a;">${escapeHtml(registration.grade)}</td>
          </tr>
        </table>
        <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #334155;">
          ${escapeHtml(event.fullDescription)}
        </p>
        <p style="margin: 0; font-size: 12px; color: #94a3b8;">
          Sent by jamboree Student Activities at Oakridge High School.
        </p>
      </div>
    </div>
  `.trim();

  const safeTo = registration.studentEmail.replace(/[\r\n]+/g, '').trim();
  const safeSubject = subject.replace(/[\r\n]+/g, ' ').trim();
  const subjectBytes = new TextEncoder().encode(safeSubject);
  let subjectBinary = '';
  for (let i = 0; i < subjectBytes.length; i++) {
    subjectBinary += String.fromCharCode(subjectBytes[i]);
  }
  const encodedSubject = `=?UTF-8?B?${btoa(subjectBinary)}?=`;

  const rawMessage = [
    `To: ${safeTo}`,
    `Subject: ${encodedSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset="UTF-8"',
    '',
    htmlBody,
  ].join('\r\n');

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      raw: toBase64Url(rawMessage),
    }),
  });

  if (!response.ok) {
    throw await parseGoogleApiError(response, 'gmail');
  }
}

export async function addEventToGoogleCalendar(
  accessToken: string,
  event: CampusEvent,
  registration: EventRegistration,
): Promise<{ calendarEventId: string; calendarHtmlLink: string }> {
  const { startDateTime, endDateTime, timeZone } = buildCalendarTimeWindow(
    event.sortDate,
    event.timeLabel,
  );

  const payload = {
    summary: `${event.title} (Oakridge High)`,
    location: `${event.location}, Oakridge High School`,
    description: [
      `Category: ${event.category}`,
      `Organizer: ${event.organizer}`,
      `Registered Student: ${registration.studentName} (${registration.grade})`,
      '',
      event.fullDescription,
    ].join('\n'),
    start: {
      dateTime: startDateTime,
      timeZone,
    },
    end: {
      dateTime: endDateTime,
      timeZone,
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'popup', minutes: 1440 },
        { method: 'popup', minutes: 30 },
      ],
    },
  };

  const response = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    },
  );

  if (!response.ok) {
    throw await parseGoogleApiError(response, 'calendar');
  }

  const data = (await response.json()) as { id?: string; htmlLink?: string };
  return {
    calendarEventId: data.id || '',
    calendarHtmlLink: data.htmlLink || '',
  };
}
