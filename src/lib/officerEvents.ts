import { z } from "zod";

import { EVENT_CATEGORIES, type EventCategory } from "./events";
import { toEasternInputs } from "./eventForm";

const timestamp = z.string().datetime({ offset: true });
const count = z.coerce.number().int().nonnegative();

/** A row from officer_list_events(). */
export const officerEventSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  starts_at: timestamp,
  ends_at: timestamp.nullable(),
  location: z.string().nullable(),
  category: z.enum(EVENT_CATEGORIES).nullable().catch(null),
  committee_id: z.string().nullable(),
  capacity: z.number().int().nullable(),
  rsvp_enabled: z.boolean(),
  cancelled_at: timestamp.nullable(),
  confirmed_count: count,
  cancelled_count: count,
  checkin_count: count,
});
export type OfficerEvent = z.infer<typeof officerEventSchema>;

/** A row from officer_event_roster(). */
export const rosterEntrySchema = z.object({
  profile_id: z.string().uuid(),
  full_name: z.string().nullable(),
  email: z.string(),
  major: z.string().nullable(),
  grad_year: z.number().int().nullable(),
  membership_number: z.coerce.number().int().positive(),
  ticket_number: z.coerce.number().int().positive().nullable(),
  rsvp_status: z.enum(["confirmed", "cancelled"]).nullable(),
  issued_at: timestamp.nullable(),
  checked_in_at: timestamp.nullable(),
});
export type RosterEntry = z.infer<typeof rosterEntrySchema>;

export type EventPhase = "upcoming" | "past" | "cancelled";

export function eventPhase(
  event: Pick<OfficerEvent, "starts_at" | "ends_at" | "cancelled_at">,
  now: number,
): EventPhase {
  if (event.cancelled_at) return "cancelled";
  return Date.parse(event.ends_at ?? event.starts_at) > now
    ? "upcoming"
    : "past";
}

export const EVENT_WHEN = ["upcoming", "past", "all"] as const;
export type EventWhen = (typeof EVENT_WHEN)[number];

export type EventFilters = {
  when: EventWhen;
  category: EventCategory | null;
  committee: string | null;
  q: string;
};

/** Read the list filters from the page's search params, ignoring anything unknown. */
export function parseEventFilters(
  params: Record<string, string | string[] | undefined>,
  committees: readonly string[],
): EventFilters {
  const one = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  };
  const when = one("when");
  const category = one("category");
  const committee = one("committee");
  return {
    when: (EVENT_WHEN as readonly string[]).includes(when)
      ? (when as EventWhen)
      : "upcoming",
    category: (EVENT_CATEGORIES as readonly string[]).includes(category)
      ? (category as EventCategory)
      : null,
    committee: committees.includes(committee) ? committee : null,
    q: one("q").slice(0, 100),
  };
}

/**
 * Upcoming events soonest first, then past events most recent first.
 * Cancelled events stay in whichever group their date puts them in.
 */
export function filterOfficerEvents(
  events: OfficerEvent[],
  filters: EventFilters,
  now: number,
) {
  const q = filters.q.toLowerCase();
  const isUpcoming = (event: OfficerEvent) =>
    Date.parse(event.ends_at ?? event.starts_at) > now;
  return events
    .filter(
      (event) =>
        (filters.when === "all" ||
          (filters.when === "upcoming") === isUpcoming(event)) &&
        (!filters.category || event.category === filters.category) &&
        (!filters.committee || event.committee_id === filters.committee) &&
        (!q ||
          [event.title, event.location].some((value) =>
            value?.toLowerCase().includes(q),
          )),
    )
    .sort((a, b) => {
      const upA = isUpcoming(a),
        upB = isUpcoming(b);
      if (upA !== upB) return upA ? -1 : 1;
      const diff = Date.parse(a.starts_at) - Date.parse(b.starts_at);
      return upA ? diff : -diff;
    });
}

export function searchRoster(entries: RosterEntry[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return entries;
  return entries.filter((entry) =>
    [
      entry.full_name,
      entry.email,
      entry.major,
      String(entry.membership_number),
      entry.ticket_number === null ? null : String(entry.ticket_number),
    ].some((value) => value?.toLowerCase().includes(q)),
  );
}

export function rosterCounts(entries: RosterEntry[]) {
  return {
    confirmed: entries.filter((e) => e.rsvp_status === "confirmed").length,
    cancelled: entries.filter((e) => e.rsvp_status === "cancelled").length,
    checkedIn: entries.filter((e) => e.checked_in_at).length,
  };
}

/**
 * Quote a CSV cell. Cells that start with a formula character are prefixed
 * with `'` so spreadsheets show them as text instead of running them.
 */
export function csvCell(value: string | number | null) {
  if (value === null) return "";
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export const ROSTER_CSV_HEADERS = [
  "Name",
  "Email",
  "Major",
  "Graduation year",
  "Membership number",
  "Ticket number",
  "RSVP status",
  "RSVP at",
  "Checked in",
  "Checked in at",
] as const;

export function rosterCsv(entries: RosterEntry[]) {
  const rows = entries.map((entry) => [
    entry.full_name,
    entry.email,
    entry.major,
    entry.grad_year,
    entry.membership_number,
    entry.ticket_number,
    entry.rsvp_status ?? "walk-in",
    entry.issued_at,
    entry.checked_in_at ? "yes" : "no",
    entry.checked_in_at,
  ]);
  // CRLF line endings and a BOM so Excel opens it as UTF-8.
  return (
    "﻿" +
    [ROSTER_CSV_HEADERS, ...rows]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n") +
    "\r\n"
  );
}

/** `dsa-night-arrays-2027-01-21.csv` */
export function csvFilename(title: string, startsAt: string) {
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "event";
  return `${slug}-${toEasternInputs(startsAt).date}.csv`;
}

/** Officer RPC errors that are safe to show as-is. */
export function officerError(code?: string, message?: string) {
  if (code === "PT401") return "Sign in again to continue.";
  if (code === "PT403") return "Only officers can do that.";
  if (code === "PT404") return "We couldn’t find that event or member.";
  const safe = [
    "This event was cancelled",
    "Capacity is below the confirmed RSVP count",
    "Events with RSVPs or check-ins cannot be deleted",
  ];
  if (code === "PT409" && safe.includes(message ?? "")) return `${message}.`;
  if (code === "23505") return "That check-in code is already in use.";
  return "Something went wrong. Refresh and try again.";
}
