import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { Button } from "@/components/ui/Button";
import styles from "@/components/officer/officer.module.css";
import {
  getOfficerEvent,
  requireOfficerPage,
} from "@/lib/officerEvents.server";

export const metadata = {
  title: "Check-in code — Penn State ACM",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

/**
 * Full-screen code for the projector at a GBM. Lives in its own route group so
 * it renders without the site header and footer.
 */
export default async function PresentCodePage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const session = await requireOfficerPage(
    `/dashboard/events/${eventId}/present`,
  );
  const result = await getOfficerEvent(session, eventId);
  if (result === "not-found") notFound();
  const host = (await headers()).get("host") ?? "the ACM website";

  return (
    <main className={styles.presenter}>
      <div className={styles.presenterExit}>
        <Button href={`/dashboard/events/${eventId}`} variant="onDark">
          ← Exit
        </Button>
      </div>
      {result === "unavailable" ? (
        <h1 className={styles.presenterTitle}>
          The check-in code couldn’t load. Refresh to try again.
        </h1>
      ) : result.event.cancelled_at ? (
        <h1 className={styles.presenterTitle}>
          {result.event.title} was cancelled.
        </h1>
      ) : (
        <>
          <h1 className={styles.presenterTitle}>{result.event.title}</h1>
          <p className={styles.presenterHint}>Check in with code</p>
          <p className={styles.presenterCode}>{result.checkinCode}</p>
          <p className={styles.presenterHint}>
            Sign in at <strong>{host}/dashboard</strong> and enter it under
            Event attendance.
          </p>
        </>
      )}
    </main>
  );
}
