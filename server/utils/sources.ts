import { sportFeedUrl, SPORTS } from "./calendar.js";

const UPSTREAM_TIMEOUT_MS = 10_000;

export async function fetchSourceCalendars(): Promise<string[]> {
  const results = await Promise.allSettled(
    SPORTS.map(async (sport) => {
      const response = await fetch(sportFeedUrl(sport.id), {
        headers: { "user-agent": "uw-areared-calendar/1.0" },
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`${sport.name} feed returned ${response.status}`);
      }
      return response.text();
    }),
  );

  const failures = results.filter((result) => result.status === "rejected");
  if (failures.length > 0) {
    console.error("UW calendar fetch failed", failures);
    throw new Error("UW Athletics calendar data is temporarily unavailable.");
  }

  return results.map((result) => (result as PromiseFulfilledResult<string>).value);
}
