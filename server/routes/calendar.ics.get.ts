import { defineHandler } from "nitro";
import { buildCalendar } from "../utils/calendar.js";
import { fetchSourceCalendars } from "../utils/sources.js";

export default defineHandler(async (event) => {
  try {
    const sourceCalendars = await fetchSourceCalendars();
    const reminders = event.url.searchParams.get("reminders") === "1";
    const calendar = buildCalendar(sourceCalendars, { reminders });

    return new Response(calendar, {
      headers: {
        "content-type": "text/calendar; charset=utf-8",
        "content-disposition": "inline; filename=uw-areared-card.ics",
        "cache-control": "public, max-age=300, s-maxage=7200, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error(error);
    return new Response("UW Athletics calendar data is temporarily unavailable.", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
});
