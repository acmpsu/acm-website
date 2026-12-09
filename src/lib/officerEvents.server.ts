import "server-only";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/env";
import {
  officerEventSchema,
  rosterEntrySchema,
  type OfficerEvent,
  type RosterEntry,
} from "./officerEvents";
import { eventSchema, uuidSchema, type TicketEvent } from "./tickets/contracts";
import { EVENT_FIELDS } from "./tickets/server";

/**
 * The signed-in officer's Supabase client, or null. Checked on the server for
 * every officer page, route handler and action; the database checks again.
 */
export async function officerSession() {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient({ timeoutMs: 8000 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_officer")
    .eq("id", user.id)
    .maybeSingle();
  return profile?.is_officer ? { supabase, user } : null;
}

/** For pages: signed-out visitors go to login; members get a 404. */
export async function requireOfficerPage(path: string) {
  if (!isSupabaseConfigured)
    redirect(`/login?next=${encodeURIComponent(path)}`);
  const session = await officerSession();
  if (session) return session;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(path)}`);
  notFound();
}

/**
 * Request time for server components, which render once per request, so
 * reading the clock here can't make a render unstable.
 */
export function requestTime() {
  return Date.now();
}

type Session = NonNullable<Awaited<ReturnType<typeof officerSession>>>;

export async function listOfficerEvents({
  supabase,
}: Session): Promise<OfficerEvent[] | null> {
  const { data, error } = await supabase.rpc("officer_list_events");
  if (error) return null;
  const parsed = z.array(officerEventSchema).safeParse(data);
  return parsed.success ? parsed.data : null;
}

export type OfficerEventDetail = {
  event: TicketEvent;
  roster: RosterEntry[];
  checkinCode: string;
};

export async function getOfficerEvent(
  { supabase }: Session,
  id: string,
): Promise<OfficerEventDetail | "not-found" | "unavailable"> {
  if (!uuidSchema.safeParse(id).success) return "not-found";
  const [event, roster, code] = await Promise.all([
    supabase.from("events").select(EVENT_FIELDS).eq("id", id).maybeSingle(),
    supabase.rpc("officer_event_roster", { p_event_id: id }),
    supabase.rpc("officer_event_checkin_code", { p_event_id: id }),
  ]);
  if (!event.error && !event.data) return "not-found";
  if (event.error || roster.error || code.error) return "unavailable";
  const parsedEvent = eventSchema.safeParse(event.data);
  const parsedRoster = z.array(rosterEntrySchema).safeParse(roster.data);
  if (
    !parsedEvent.success ||
    !parsedRoster.success ||
    typeof code.data !== "string"
  )
    return "unavailable";
  return {
    event: parsedEvent.data,
    roster: parsedRoster.data,
    checkinCode: code.data,
  };
}
