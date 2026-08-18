import { describe, expect, test } from "bun:test";
import { buildCalendar, isEligibleEvent, parseEvents } from "../server/utils/calendar.js";

const source = `BEGIN:VCALENDAR\r
VERSION:2.0\r
BEGIN:VEVENT\r
UID:home-1\r
DTSTART:20260912T230000Z\r
DTEND:20260913T010000Z\r
LOCATION:Madison\\, Wis.\\, UW Field House\r
SUMMARY:Wisconsin Athletics Volleyball vs Purdue\r
DESCRIPTION:Regular season\r
END:VEVENT\r
BEGIN:VEVENT\r
UID:away-1\r
DTSTART:20260919T230000Z\r
LOCATION:West Lafayette\\, Ind.\r
SUMMARY:Wisconsin Athletics Volleyball at Purdue\r
END:VEVENT\r
BEGIN:VEVENT\r
UID:neutral-1\r
DTSTART:20260920T230000Z\r
LOCATION:Milwaukee\\, Wis.\r
SUMMARY:Wisconsin Athletics Volleyball vs Marquette\r
END:VEVENT\r
BEGIN:VEVENT\r
UID:postseason-1\r
DTSTART:20261120T230000Z\r
LOCATION:Madison\\, Wis.\\, UW Field House\r
SUMMARY:Wisconsin Athletics Volleyball vs Purdue - NCAA Tournament\r
END:VEVENT\r
BEGIN:VEVENT\r
UID:hosted-neutral-1\r
DTSTART:20260921T230000Z\r
LOCATION:Madison\\, Wis.\\, UW Field House\r
SUMMARY:Wisconsin Athletics Volleyball vs Minnesota vs Florida\r
END:VEVENT\r
BEGIN:VEVENT\r
UID:old-1\r
DTSTART:20251120T230000Z\r
LOCATION:Madison\\, Wis.\\, UW Field House\r
SUMMARY:Wisconsin Athletics Volleyball vs Purdue\r
END:VEVENT\r
END:VCALENDAR\r
`;

const now = new Date("2026-08-18T12:00:00Z");

const sameWeekSource = `BEGIN:VCALENDAR\r
VERSION:2.0\r
BEGIN:VEVENT\r
UID:home-2\r
DTSTART:20260910T230000Z\r
LOCATION:Madison\\, Wis.\\, UW Field House\r
SUMMARY:Wisconsin Athletics Volleyball vs Indiana\r
END:VEVENT\r
BEGIN:VEVENT\r
UID:home-3\r
DTSTART:20260912T230000Z\r
LOCATION:Madison\\, Wis.\\, UW Field House\r
SUMMARY:Wisconsin Athletics Volleyball vs Purdue\r
END:VEVENT\r
END:VCALENDAR\r
`;

describe("AreaRED event filtering", () => {
  test("keeps only current-academic-year home regular-season events", () => {
    const events = parseEvents(source);
    expect(events.map((event) => isEligibleEvent(event, now))).toEqual([
      true,
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  test("builds a valid merged calendar without duplicates", () => {
    const calendar = buildCalendar([source, source], { now });
    expect(calendar.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0")).toBe(true);
    expect(calendar.match(/BEGIN:VEVENT/g)?.length).toBe(1);
    expect(calendar).toContain("UID:home-1");
    expect(calendar).toContain("CATEGORIES:AreaRED");
    expect(calendar.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  test("adds an all-day reminder on the preceding Monday", () => {
    const calendar = buildCalendar([source], { reminders: true, now });
    expect(calendar.match(/BEGIN:VEVENT/g)?.length).toBe(2);
    expect(calendar).toContain("DTSTART;VALUE=DATE:20260907");
    expect(calendar).toContain("SUMMARY:Claim AreaRED ticket: Purdue");
    expect(calendar).toContain("https://go.wisc.edu/arearedcard");
  });

  test("groups multiple games into one reminder per Monday", () => {
    const calendar = buildCalendar([sameWeekSource], { reminders: true, now });
    expect(calendar.match(/BEGIN:VEVENT/g)?.length).toBe(3);
    expect(calendar.match(/DTSTART;VALUE=DATE:20260907/g)?.length).toBe(1);
    expect(calendar).toContain("SUMMARY:Claim AreaRED tickets (2 events)");
    expect(calendar).toContain("2026-09-10 — Indiana");
    expect(calendar).toContain("2026-09-12 — Purdue");
  });
});
