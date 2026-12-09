import Link from "next/link";
import { notFound } from "next/navigation";

import { Button, buttonClass } from "@/components/ui/Button";
import { PageHeading } from "@/components/ui/Layout";
import {
  CheckinCodePanel,
  EventLifecycleActions,
} from "@/components/officer/EventActions";
import { EventForm } from "@/components/officer/EventForm";
import { EventStatus } from "@/components/officer/EventStatus";
import { RosterPanel } from "@/components/officer/RosterPanel";
import styles from "@/components/officer/officer.module.css";
import { COMMITTEES } from "@/lib/constants";
import { toEasternDatetimeLocal, toEasternInputs } from "@/lib/eventForm";
import { rosterCounts } from "@/lib/officerEvents";
import {
  getOfficerEvent,
  requestTime,
  requireOfficerPage,
} from "@/lib/officerEvents.server";
import { eventLabels } from "@/lib/tickets/format";

export const metadata = {
  title: "Manage event — Penn State ACM",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function OfficerEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { eventId } = await params;
  const session = await requireOfficerPage(`/dashboard/events/${eventId}`);
  const [result, { created }] = await Promise.all([
    getOfficerEvent(session, eventId),
    searchParams,
  ]);
  if (result === "not-found") notFound();
  if (result === "unavailable")
    return (
      <div className={styles.page}>
        <h1 className={styles.sectionTitle}>Event unavailable</h1>
        <p role="alert" className={styles.error}>
          This event couldn’t load. Refresh the page, and if it keeps happening
          check that the officer event migration has been applied in Supabase.
        </p>
      </div>
    );

  const { event, roster, checkinCode } = result;
  const counts = rosterCounts(roster);
  const labels = eventLabels(event);
  const cancelled = event.cancelled_at !== null;
  const start = toEasternInputs(event.starts_at);
  const committee = COMMITTEES.find((c) => c.id === event.committee_id);

  return (
    <div className={styles.page}>
      <div>
        <Link href="/dashboard/events" className={styles.backLink}>
          ← All events
        </Link>
        <PageHeading
          eyebrow="Officer tools"
          title={event.title}
          subtitle={[
            `${labels.date}, ${labels.year} · ${labels.time}`,
            event.location ?? "Location to be announced",
            committee?.shortName,
          ]
            .filter(Boolean)
            .join(" · ")}
        />
        <p className="mt-4">
          <EventStatus event={event} now={requestTime()} />
        </p>
      </div>

      {created ? (
        <p role="status" className={styles.success}>
          Event added. It’s on the public calendar now.
        </p>
      ) : null}

      <dl className={styles.stats}>
        <div className={styles.stat}>
          <dt>Going</dt>
          <dd>
            {counts.confirmed}
            {event.capacity ? ` / ${event.capacity}` : ""}
          </dd>
        </div>
        <div className={styles.stat}>
          <dt>Cancelled RSVPs</dt>
          <dd>{counts.cancelled}</dd>
        </div>
        <div className={styles.stat}>
          <dt>Checked in</dt>
          <dd>{counts.checkedIn}</dd>
        </div>
      </dl>

      <div className={styles.actions}>
        {cancelled ? null : (
          <Button href={`/dashboard/events/${event.id}/present`}>
            Present code
          </Button>
        )}
        {/* A plain link: this downloads a file rather than opening a page. */}
        <a
          href={`/dashboard/events/${event.id}/attendance.csv`}
          download
          className={buttonClass("secondary")}
        >
          Export CSV
        </a>
        <Button href={`/events/${event.id}`} variant="secondary">
          View public page
        </Button>
        <EventLifecycleActions
          eventId={event.id}
          cancelled={cancelled}
          deletable={roster.length === 0}
          confirmedCount={counts.confirmed}
        />
      </div>

      <section aria-labelledby="code-heading">
        <h2 id="code-heading" className={styles.sectionTitle}>
          Check-in
        </h2>
        <CheckinCodePanel
          eventId={event.id}
          code={checkinCode}
          cancelled={cancelled}
        />
      </section>

      <section aria-labelledby="roster-heading">
        <h2 id="roster-heading" className={styles.sectionTitle}>
          Roster
        </h2>
        <p className={styles.sectionIntro}>
          Everyone who RSVP’d, plus anyone who checked in without one. Use{" "}
          <strong>Check in</strong> for members whose phones died.
        </p>
        <RosterPanel eventId={event.id} roster={roster} cancelled={cancelled} />
      </section>

      <section aria-labelledby="edit-heading">
        <h2 id="edit-heading" className={styles.sectionTitle}>
          Edit details
        </h2>
        <EventForm
          mode="edit"
          eventId={event.id}
          confirmedCount={counts.confirmed}
          defaults={{
            title: event.title,
            date: start.date,
            startTime: start.time,
            endTime: event.ends_at ? toEasternInputs(event.ends_at).time : "",
            location: event.location ?? "",
            category: event.category ?? "",
            committeeId: event.committee_id ?? "",
            description: event.description ?? "",
            capacity: event.capacity ? String(event.capacity) : "",
            rsvpClosesAt: event.rsvp_closes_at
              ? toEasternDatetimeLocal(event.rsvp_closes_at)
              : "",
            rsvpEnabled: event.rsvp_enabled,
          }}
        />
      </section>
    </div>
  );
}
