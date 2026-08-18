import { defineHandler } from "nitro";
import { SPORTS } from "../utils/calendar.js";

export default defineHandler(() => ({
  name: "UW AreaRED Card Calendar",
  calendar: "/calendar.ics",
  calendarWithClaimReminders: "/calendar.ics?reminders=1",
  includes: SPORTS.map((sport) => sport.name),
  note: "Home regular-season events only. Ticket availability is not guaranteed.",
}));
