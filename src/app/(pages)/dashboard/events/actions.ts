"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { parseEventForm, parseNewEventForm } from "@/lib/eventForm";
import { officerError } from "@/lib/officerEvents";
import { officerSession } from "@/lib/officerEvents.server";
import { uuidSchema } from "@/lib/tickets/contracts";

export type OfficerActionState = { error?: string; message?: string };

const NOT_OFFICER: OfficerActionState = {
  error: "Sign in with an officer account to manage events.",
};
const MISSING: OfficerActionState = {
  error: "We couldn’t find that event. Refresh and try again.",
};

/** Every page that shows an event, a ticket or a check-in. */
function refresh() {
  revalidatePath("/");
  revalidatePath("/events", "layout");
  revalidatePath("/my-events");
  revalidatePath("/tickets", "layout");
  revalidatePath("/dashboard", "layout");
}

function idFrom(value: unknown) {
  const parsed = uuidSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export async function createEvent(
  _previous: OfficerActionState,
  form: FormData,
): Promise<OfficerActionState> {
  const parsed = parseNewEventForm(form);
  if (parsed.error !== undefined) return { error: parsed.error };
  const session = await officerSession();
  if (!session) return NOT_OFFICER;
  const { data, error } = await session.supabase
    .from("events")
    .insert(parsed.data)
    .select("id")
    .single();
  if (error || !data) return { error: officerError(error?.code) };
  refresh();
  redirect(`/dashboard/events/${data.id}?created=1`);
}

export async function updateEvent(
  _previous: OfficerActionState,
  form: FormData,
): Promise<OfficerActionState> {
  const id = idFrom(form.get("event_id"));
  if (!id) return MISSING;
  const parsed = parseEventForm(form);
  if (parsed.error !== undefined) return { error: parsed.error };
  const session = await officerSession();
  if (!session) return NOT_OFFICER;
  const { data, error } = await session.supabase
    .from("events")
    .update(parsed.data)
    .eq("id", id)
    .select("id");
  if (error) return { error: officerError(error.code, error.message) };
  if (!data?.length) return MISSING;
  refresh();
  return { message: "Changes saved." };
}

async function setCancelled(form: FormData, cancelled: boolean) {
  const id = idFrom(form.get("event_id"));
  if (!id) return MISSING;
  const session = await officerSession();
  if (!session) return NOT_OFFICER;
  const { data, error } = await session.supabase
    .from("events")
    .update({ cancelled_at: cancelled ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error) return { error: officerError(error.code, error.message) };
  if (!data?.length) return MISSING;
  refresh();
  return {
    message: cancelled
      ? "Event cancelled. Members see it as cancelled and can’t RSVP or check in."
      : "Event restored. RSVPs and check-in work again.",
  };
}

export async function cancelEvent(
  _previous: OfficerActionState,
  form: FormData,
): Promise<OfficerActionState> {
  return setCancelled(form, true);
}

export async function restoreEvent(
  _previous: OfficerActionState,
  form: FormData,
): Promise<OfficerActionState> {
  return setCancelled(form, false);
}

export async function deleteEvent(
  _previous: OfficerActionState,
  form: FormData,
): Promise<OfficerActionState> {
  const id = idFrom(form.get("event_id"));
  if (!id) return MISSING;
  const session = await officerSession();
  if (!session) return NOT_OFFICER;
  const { error } = await session.supabase.rpc("officer_delete_event", {
    p_event_id: id,
  });
  if (error) return { error: officerError(error.code, error.message) };
  refresh();
  redirect("/dashboard/events?deleted=1");
}

/** Mark a member present (or undo it) from the roster. */
export async function setCheckIn(
  eventId: string,
  profileId: string,
  present: boolean,
): Promise<OfficerActionState> {
  const event = idFrom(eventId),
    profile = idFrom(profileId);
  if (!event || !profile) return MISSING;
  const session = await officerSession();
  if (!session) return NOT_OFFICER;
  const { error } = await session.supabase.rpc(
    present ? "officer_check_in" : "officer_undo_check_in",
    { p_event_id: event, p_profile_id: profile },
  );
  if (error) return { error: officerError(error.code, error.message) };
  refresh();
  return { message: present ? "Checked in." : "Check-in removed." };
}

/** Check in a member who didn't RSVP, by the email on their account. */
export async function checkInByEmail(
  _previous: OfficerActionState,
  form: FormData,
): Promise<OfficerActionState> {
  const eventId = idFrom(form.get("event_id"));
  if (!eventId) return MISSING;
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!email || email.length > 320 || !email.includes("@"))
    return { error: "Enter the email the member signed up with." };
  const session = await officerSession();
  if (!session) return NOT_OFFICER;
  // Officers can read profiles (RLS "read own profile" allows is_officer()).
  const { data: profile, error: lookupError } = await session.supabase
    .from("profiles")
    .select("id, full_name")
    .ilike("email", email.replace(/[\\%_]/g, "\\$&"))
    .maybeSingle();
  if (lookupError) return { error: officerError() };
  if (!profile)
    return {
      error:
        "No member has that email. They need to create an account before they can be checked in.",
    };
  const result = await setCheckIn(eventId, profile.id, true);
  return result.error
    ? result
    : { message: `Checked in ${profile.full_name ?? email}.` };
}

export async function regenerateCheckinCode(
  _previous: OfficerActionState,
  form: FormData,
): Promise<OfficerActionState> {
  const id = idFrom(form.get("event_id"));
  if (!id) return MISSING;
  const session = await officerSession();
  if (!session) return NOT_OFFICER;
  const { data, error } = await session.supabase.rpc(
    "officer_regenerate_checkin_code",
    { p_event_id: id },
  );
  if (error || typeof data !== "string")
    return { error: officerError(error?.code, error?.message) };
  revalidatePath(`/dashboard/events/${id}`);
  revalidatePath(`/dashboard/events/${id}/present`);
  return { message: `New code: ${data}. The old code no longer works.` };
}
