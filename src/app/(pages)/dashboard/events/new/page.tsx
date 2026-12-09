import Link from "next/link";

import { PageHeading } from "@/components/ui/Layout";
import { EventForm } from "@/components/officer/EventForm";
import styles from "@/components/officer/officer.module.css";
import { requireOfficerPage } from "@/lib/officerEvents.server";

export const metadata = {
  title: "Add an event — Penn State ACM",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function NewEventPage() {
  await requireOfficerPage("/dashboard/events/new");
  return (
    <div className={styles.page}>
      <div>
        <Link href="/dashboard/events" className={styles.backLink}>
          ← All events
        </Link>
        <PageHeading
          eyebrow="Officer tools"
          title="Add an event"
          subtitle="It appears on the public calendar right away. Members use the check-in code at the event."
        />
      </div>
      <EventForm mode="create" />
      <p className={styles.meta}>
        Adding several at once?{" "}
        <Link href="/dashboard/agents" className={styles.link}>
          Connect the calendar assistant
        </Link>
      </p>
    </div>
  );
}
