const baseUrl = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function unfoldIcs(input: string): string {
  return input.replace(/\r?\n[ \t]/g, "");
}

function eventCount(ics: string): number {
  return ics.match(/BEGIN:VEVENT/g)?.length ?? 0;
}

async function get(path: string): Promise<Response> {
  const response = await fetch(`${baseUrl}${path}`, {
    signal: AbortSignal.timeout(20_000),
  });
  assert(response.ok, `${path} returned HTTP ${response.status}`);
  return response;
}

console.log(`Smoke testing ${baseUrl}`);

const healthResponse = await get("/health");
const health = (await healthResponse.json()) as { ok?: boolean };
assert(health.ok === true, "/health did not return { ok: true }");
console.log("✓ health check");

const calendarResponse = await get("/calendar.ics");
assert(
  calendarResponse.headers.get("content-type")?.startsWith("text/calendar"),
  "/calendar.ics has the wrong content type",
);
const calendar = await calendarResponse.text();
assert(calendar.startsWith("BEGIN:VCALENDAR"), "calendar is missing BEGIN:VCALENDAR");
assert(calendar.trimEnd().endsWith("END:VCALENDAR"), "calendar is missing END:VCALENDAR");

const games = eventCount(calendar);
assert(games > 0, "calendar contains no eligible games");

const gameSummaries = unfoldIcs(calendar)
  .split(/\r?\n/)
  .filter((line) => line.startsWith("SUMMARY:"));
assert(
  gameSummaries.every((summary) => (summary.match(/\svs\s/gi)?.length ?? 0) === 1),
  "calendar contains a neutral or visiting-team matchup",
);
console.log(`✓ calendar (${games} eligible games)`);

const remindersResponse = await get("/calendar.ics?reminders=1");
const remindersCalendar = await remindersResponse.text();
const gamesAndReminders = eventCount(remindersCalendar);
const unfoldedReminders = unfoldIcs(remindersCalendar);
const reminderBlocks = unfoldedReminders
  .match(/BEGIN:VEVENT\r?\n[\s\S]*?\r?\nEND:VEVENT/g)
  ?.filter((block) => /SUMMARY:Claim AreaRED tickets?(?::| \()/.test(block)) ?? [];
const reminderDates = reminderBlocks.map((block) =>
  block.match(/DTSTART;VALUE=DATE:(\d{8})/)?.[1],
);
assert(
  gamesAndReminders === games + reminderBlocks.length,
  "reminder feed event count is inconsistent",
);
assert(
  reminderBlocks.length > 0,
  "reminder feed contains no claim reminders",
);
assert(
  reminderDates.every(Boolean) && new Set(reminderDates).size === reminderDates.length,
  "reminder feed contains multiple claim reminders on the same Monday",
);
console.log(`✓ claim reminders (${reminderBlocks.length} unique Mondays)`);

console.log("All smoke checks passed.");
