import { eventPhase, type OfficerEvent } from "@/lib/officerEvents";
import styles from "./officer.module.css";

const LABELS = {
  upcoming: "Upcoming",
  past: "Past",
  cancelled: "Cancelled",
} as const;

/** Upcoming / Past / Cancelled pill. The word carries the meaning, not the colour. */
export function EventStatus({
  event,
  now,
}: {
  event: Pick<OfficerEvent, "starts_at" | "ends_at" | "cancelled_at">;
  now: number;
}) {
  const phase = eventPhase(event, now);
  return (
    <span className={`${styles.status} ${styles[phase]}`}>{LABELS[phase]}</span>
  );
}
