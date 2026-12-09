import { z } from "zod";

import { COMMITTEES } from "./constants";
import { EVENT_CATEGORIES } from "./events";
import { EASTERN, easternWallTimeToIso } from "./eastern";

/**
 * One validator for the officer create and edit forms, so both accept exactly
 * the same events. Field names match the form inputs in EventForm.tsx.
 */

/** Same rule as agent_create_event in the database. */
export const CHECKIN_CODE_PATTERN = /^[a-zA-Z0-9-]{4,64}$/;

// Missing form fields read as "" (zod 4 needs `.optional()` to allow a missing key).
const text = z
  .unknown()
  .optional()
  .transform((value) => (typeof value === "string" ? value.trim() : ""));
const optionalText = text.transform((value) => value || null);

const eventFields = z
  .object({
    title: text.pipe(
      z
        .string()
        .min(1, "Enter a title")
        .max(160, "Keep the title under 160 characters"),
    ),
    date: text,
    start_time: text,
    end_time: text,
    location: optionalText.pipe(
      z.string().max(240, "Keep the location under 240 characters").nullable(),
    ),
    category: text.transform((value) =>
      (EVENT_CATEGORIES as readonly string[]).includes(value)
        ? (value as (typeof EVENT_CATEGORIES)[number])
        : null,
    ),
    committee_id: text.transform((value) =>
      COMMITTEES.some((committee) => committee.id === value) ? value : null,
    ),
    description: optionalText.pipe(
      z
        .string()
        .max(2000, "Flight notes must be at most 2000 characters")
        .nullable(),
    ),
    capacity: text,
    rsvp_closes_at: text,
    rsvp_enabled: z
      .unknown()
      .optional()
      .transform((value) => value === "on"),
  })
  .transform((fields, ctx) => {
    const fail = (message: string) => {
      ctx.addIssue({ code: "custom", message });
      return z.NEVER;
    };
    if (!fields.date || !fields.start_time)
      return fail("Enter a date and start time");
    const startsAt = easternWallTimeToIso(fields.date, fields.start_time);
    if (!startsAt) return fail("Enter a valid start time");
    const endsAt = fields.end_time
      ? easternWallTimeToIso(fields.date, fields.end_time)
      : null;
    if (fields.end_time && !endsAt) return fail("Enter a valid end time");
    if (endsAt && endsAt <= startsAt)
      return fail("End time must be after the start time");

    const capacity = fields.capacity ? Number(fields.capacity) : null;
    if (
      capacity !== null &&
      (!Number.isInteger(capacity) || capacity < 1 || capacity > 100000)
    )
      return fail("Capacity must be a whole number from 1 to 100000");

    const [closeDate = "", closeTime = ""] = fields.rsvp_closes_at.split("T");
    const closesAt = fields.rsvp_closes_at
      ? easternWallTimeToIso(closeDate, closeTime)
      : null;
    if (fields.rsvp_closes_at && (!closesAt || closesAt > startsAt))
      return fail("Choose an RSVP deadline at or before the event start");

    return {
      title: fields.title,
      starts_at: startsAt,
      ends_at: endsAt,
      location: fields.location,
      category: fields.category,
      committee_id: fields.committee_id,
      description: fields.description,
      capacity,
      rsvp_closes_at: closesAt,
      rsvp_enabled: fields.rsvp_enabled,
    };
  });

export type EventInput = z.output<typeof eventFields>;

const checkinCode = text.pipe(
  z
    .string()
    .min(1, "Enter a check-in code")
    .regex(
      CHECKIN_CODE_PATTERN,
      "Use 4–64 letters, numbers or dashes for the check-in code",
    ),
);

type Parsed<T> =
  { data: T; error?: undefined } | { data?: undefined; error: string };

function parse<T>(schema: z.ZodType<T>, input: unknown): Parsed<T> {
  const result = schema.safeParse(input);
  return result.success
    ? { data: result.data }
    : { error: result.error.issues[0]?.message ?? "Check the event details" };
}

const formObject = (form: FormData) => Object.fromEntries(form.entries());

/** Validate the edit form. */
export function parseEventForm(form: FormData) {
  return parse(eventFields, formObject(form));
}

/** Validate the create form, which also sets the first check-in code. */
export function parseNewEventForm(
  form: FormData,
): Parsed<EventInput & { checkin_code: string }> {
  const input = formObject(form);
  const event = parse(eventFields, input);
  if (event.error !== undefined) return { error: event.error };
  const code = parse(checkinCode, input.checkin_code);
  if (code.error !== undefined) return { error: code.error };
  return { data: { ...event.data, checkin_code: code.data } };
}

/** Split an ISO time into the Eastern `date` and `HH:MM` values the form inputs use. */
export function toEasternInputs(iso: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: EASTERN,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
}

/** The `YYYY-MM-DDTHH:MM` Eastern value a datetime-local input expects. */
export function toEasternDatetimeLocal(iso: string) {
  const { date, time } = toEasternInputs(iso);
  return `${date}T${time}`;
}
