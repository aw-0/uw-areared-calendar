export const SPORTS = [
  { name: "Softball", id: 12 },
  { name: "Women's Basketball", id: 13 },
  { name: "Women's Hockey", id: 16 },
  { name: "Volleyball", id: 22 },
  { name: "Wrestling", id: 23 },
] as const;

export const CLAIM_URL = "https://go.wisc.edu/arearedcard";

const FEED_BASE = "https://uwbadgers.com/calendar.ashx/calendar.ics";
const HOME_MARKERS = [
  "madison",
  "kohl center",
  "uw field house",
  "field house",
  "la bahn",
  "labahn",
  "goodman diamond",
  "mcnally family soccer park",
];
const NON_REGULAR_SEASON = /\b(exhibition|alumni match|scrimmage|big ten (?:tournament|championships?)|wcha (?:tournament|final faceoff)|ncaa (?:tournament|championships?)|first round|quarterfinal|semifinal|championship game)\b/i;

export type CalendarEvent = {
  lines: string[];
  uid: string;
  summary: string;
  description: string;
  location: string;
  startLine: string;
};

export function sportFeedUrl(id: number): string {
  return `${FEED_BASE}?sport_id=${id}`;
}

export function unfoldIcs(input: string): string {
  return input.replace(/\r?\n[ \t]/g, "").replace(/\r\n/g, "\n");
}

function propertyValue(lines: string[], name: string): string {
  const prefix = `${name.toUpperCase()}`;
  const line = lines.find((candidate) => {
    const key = candidate.slice(0, candidate.indexOf(":"));
    return key?.toUpperCase().split(";")[0] === prefix;
  });
  return line ? line.slice(line.indexOf(":") + 1) : "";
}

function unescapeIcsText(value: string): string {
  return value
    .replace(/\\n/gi, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

export function parseEvents(ics: string): CalendarEvent[] {
  const input = unfoldIcs(ics);
  const blocks = input.match(/BEGIN:VEVENT\n[\s\S]*?\nEND:VEVENT/g) ?? [];

  return blocks.map((block) => {
    const lines = block.split("\n").slice(1, -1).filter(Boolean);
    return {
      lines,
      uid: unescapeIcsText(propertyValue(lines, "UID")),
      summary: unescapeIcsText(propertyValue(lines, "SUMMARY")),
      description: unescapeIcsText(propertyValue(lines, "DESCRIPTION")),
      location: unescapeIcsText(propertyValue(lines, "LOCATION")),
      startLine: lines.find((line) => line.toUpperCase().startsWith("DTSTART")) ?? "",
    };
  });
}

function eventDateKey(event: CalendarEvent): string | null {
  const value = event.startLine.slice(event.startLine.indexOf(":") + 1);
  if (!/^\d{8}/.test(value)) return null;

  if (event.startLine.includes("VALUE=DATE")) return value.slice(0, 8);

  if (value.endsWith("Z")) {
    const date = new Date(
      Date.UTC(
        Number(value.slice(0, 4)),
        Number(value.slice(4, 6)) - 1,
        Number(value.slice(6, 8)),
        Number(value.slice(9, 11)),
        Number(value.slice(11, 13)),
        Number(value.slice(13, 15)),
      ),
    );
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Chicago",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);
    const get = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((part) => part.type === type)?.value ?? "";
    return `${get("year")}${get("month")}${get("day")}`;
  }

  return value.slice(0, 8);
}

function academicYearStart(now: Date): string {
  const year = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  return `${year}0701`;
}

export function isEligibleEvent(event: CalendarEvent, now = new Date()): boolean {
  const searchable = `${event.summary}\n${event.description}`;
  const location = event.location.toLowerCase();
  const dateKey = eventDateKey(event);
  const versusCount = event.summary.match(/\svs\s/gi)?.length ?? 0;

  return Boolean(
    dateKey &&
      dateKey >= academicYearStart(now) &&
      versusCount === 1 &&
      HOME_MARKERS.some((marker) => location.includes(marker)) &&
      !NON_REGULAR_SEASON.test(searchable),
  );
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function previousMonday(dateKey: string): string {
  const date = new Date(
    Date.UTC(
      Number(dateKey.slice(0, 4)),
      Number(dateKey.slice(4, 6)) - 1,
      Number(dateKey.slice(6, 8)),
      12,
    ),
  );
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - (daysSinceMonday || 7));
  return date.toISOString().slice(0, 10).replaceAll("-", "");
}

function nextDate(dateKey: string): string {
  const date = new Date(
    Date.UTC(
      Number(dateKey.slice(0, 4)),
      Number(dateKey.slice(4, 6)) - 1,
      Number(dateKey.slice(6, 8)) + 1,
      12,
    ),
  );
  return date.toISOString().slice(0, 10).replaceAll("-", "");
}

function claimReminder(events: CalendarEvent[], claimDate: string, stamp: string): string[] {
  const games = events.flatMap((event) => {
    const gameDate = eventDateKey(event);
    if (!gameDate) return [];
    return [{
      date: `${gameDate.slice(0, 4)}-${gameDate.slice(4, 6)}-${gameDate.slice(6, 8)}`,
      opponent: event.summary.replace(/^.*?\s(?:vs|at)\s/i, ""),
    }];
  });
  const summary = games.length === 1
    ? `Claim AreaRED ticket: ${games[0].opponent}`
    : `Claim AreaRED tickets (${games.length} events)`;
  const gameList = games.map((game) => `${game.date} — ${game.opponent}`).join("\n");

  return [
    `UID:claim-${claimDate}@uw-areared-calendar`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${claimDate}`,
    `DTEND;VALUE=DATE:${nextDate(claimDate)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(`AreaRED Card ticket claims for this week's events, subject to availability:\n${gameList}\n\nClaim at ${CLAIM_URL}`)}`,
    `URL:${CLAIM_URL}`,
    "CATEGORIES:AreaRED,Ticket Claim",
    "TRANSP:TRANSPARENT",
  ];
}

function foldLine(line: string): string {
  const chunks: string[] = [];
  let current = "";
  let bytes = 0;

  for (const character of line) {
    const size = new TextEncoder().encode(character).length;
    const limit = chunks.length === 0 ? 75 : 74;
    if (bytes + size > limit) {
      chunks.push(current);
      current = character;
      bytes = size;
    } else {
      current += character;
      bytes += size;
    }
  }
  chunks.push(current);
  return chunks.join("\r\n ");
}

function serializeEvent(lines: string[]): string {
  const hasCategories = lines.some((line) => line.toUpperCase().startsWith("CATEGORIES:"));
  const content = hasCategories ? lines : [...lines, "CATEGORIES:AreaRED"];
  return ["BEGIN:VEVENT", ...content, "END:VEVENT"].map(foldLine).join("\r\n");
}

export function buildCalendar(
  sourceCalendars: string[],
  options: { reminders?: boolean; now?: Date } = {},
): string {
  const now = options.now ?? new Date();
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const eligible = sourceCalendars
    .flatMap(parseEvents)
    .filter((event) => isEligibleEvent(event, now));

  const seen = new Set<string>();
  const events = eligible.filter((event) => {
    const key = event.uid || `${event.startLine}|${event.summary}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const blocks = events.map((event) => serializeEvent(event.lines));
  if (options.reminders) {
    const eventsByClaimDate = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      const gameDate = eventDateKey(event);
      if (!gameDate) continue;
      const claimDate = previousMonday(gameDate);
      const group = eventsByClaimDate.get(claimDate) ?? [];
      group.push(event);
      eventsByClaimDate.set(claimDate, group);
    }
    for (const [claimDate, groupedEvents] of eventsByClaimDate) {
      blocks.push(serializeEvent(claimReminder(groupedEvents, claimDate, stamp)));
    }
  }

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//UW AreaRED Calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:UW AreaRED Card Events",
    "X-WR-TIMEZONE:America/Chicago",
    "X-PUBLISHED-TTL:PT2H",
    ...blocks,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
