import Link from "next/link";

import { Button } from "@/components/ui/Button";
import { PageHeading } from "@/components/ui/Layout";
import { EventFilters } from "@/components/officer/EventFilters";
import { EventStatus } from "@/components/officer/EventStatus";
import styles from "@/components/officer/officer.module.css";
import { COMMITTEES } from "@/lib/constants";
import { EASTERN } from "@/lib/eastern";
import { categoryStyles } from "@/lib/events";
import { filterOfficerEvents, parseEventFilters } from "@/lib/officerEvents";
import {
  listOfficerEvents,
  requestTime,
  requireOfficerPage,
} from "@/lib/officerEvents.server";

export const metadata = {
  title: "Manage events — Penn State ACM",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

const when = new Intl.DateTimeFormat("en-US", {
  timeZone: EASTERN,
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export default async function OfficerEventsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireOfficerPage("/dashboard/events");
  const params = await searchParams;
  const filters = parseEventFilters(
    params,
    COMMITTEES.map((committee) => committee.id),
  );
  const events = await listOfficerEvents(session);
  const now = requestTime();
  const shown = events ? filterOfficerEvents(events, filters, now) : [];

  return (
    <div className={styles.page}>
      <div>
        <Link href="/dashboard" className={styles.backLink}>
          ← Back to membership
        </Link>
        <div className={styles.headerRow}>
          <PageHeading eyebrow="Officer tools" title="Manage events" />
          <Button href="/dashboard/events/new">Add event</Button>
        </div>
      </div>

      {params.deleted ? (
        <p role="status" className={styles.success}>
          Event deleted.
        </p>
      ) : null}

      <section aria-labelledby="events-list-heading">
        <h2 id="events-list-heading" className="sr-only">
          Events
        </h2>
        <EventFilters filters={filters} />
        <p role="status" className={`${styles.hint} mt-4`}>
          {events
            ? `${shown.length} ${shown.length === 1 ? "event" : "events"}`
            : ""}
        </p>
        {!events ? (
          <p role="alert" className={styles.error}>
            Events couldn’t load. If this keeps happening, check that the
            officer event migration has been applied in Supabase.
          </p>
        ) : shown.length === 0 ? (
          <p className={styles.meta}>No events match these filters.</p>
        ) : (
          <div className={`${styles.tableWrap} mt-2`}>
            <table className={styles.table}>
              <caption className="sr-only">
                Events, with RSVPs and check-ins
              </caption>
              <thead>
                <tr>
                  <th scope="col">Event</th>
                  <th scope="col">Date</th>
                  <th scope="col">Category</th>
                  <th scope="col">Committee</th>
                  <th scope="col" className={styles.numeric}>
                    RSVPs
                  </th>
                  <th scope="col" className={styles.numeric}>
                    Check-ins
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((event) => (
                  <tr key={event.id}>
                    <th scope="row">
                      <Link
                        href={`/dashboard/events/${event.id}`}
                        className={styles.link}
                      >
                        {event.title}
                      </Link>
                      <span className="mt-1 block">
                        <EventStatus event={event} now={now} />
                      </span>
                    </th>
                    <td className={styles.nowrap}>
                      {when.format(new Date(event.starts_at))}
                    </td>
                    <td>
                      {event.category
                        ? categoryStyles[event.category].label
                        : "—"}
                    </td>
                    <td>
                      {COMMITTEES.find((c) => c.id === event.committee_id)
                        ?.shortName ?? "—"}
                    </td>
                    <td className={styles.numeric}>
                      {event.confirmed_count}
                      {event.capacity ? ` / ${event.capacity}` : ""}
                    </td>
                    <td className={styles.numeric}>{event.checkin_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
