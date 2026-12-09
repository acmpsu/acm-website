import { csvFilename, rosterCsv } from "@/lib/officerEvents";
import { getOfficerEvent, officerSession } from "@/lib/officerEvents.server";

export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

/** Roster and attendance as CSV. Officers only; the database checks again. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const session = await officerSession();
  // Same answer for members and missing events, so nothing leaks.
  if (!session) return new Response("Not found", { status: 404, headers });
  const { eventId } = await params;
  const result = await getOfficerEvent(session, eventId);
  if (result === "not-found")
    return new Response("Not found", { status: 404, headers });
  if (result === "unavailable")
    return new Response("The roster is unavailable. Try again.", {
      status: 503,
      headers,
    });
  return new Response(rosterCsv(result.roster), {
    headers: {
      ...headers,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${csvFilename(result.event.title, result.event.starts_at)}"`,
    },
  });
}
