"use client";

import { useActionState, useState, useTransition } from "react";

import {
  checkInByEmail,
  setCheckIn,
  type OfficerActionState,
} from "@/app/(pages)/dashboard/events/actions";
import { buttonClass } from "@/components/ui/Button";
import { EASTERN } from "@/lib/eastern";
import { searchRoster, type RosterEntry } from "@/lib/officerEvents";
import { ticketNumber } from "@/lib/tickets/format";
import { FormFeedback, SubmitButton } from "./FormFeedback";
import styles from "./officer.module.css";

const time = (iso: string) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: EASTERN,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));

const RSVP_LABEL = {
  confirmed: "Going",
  cancelled: "Cancelled RSVP",
  none: "Walk-in",
} as const;

/** Who RSVP'd and who checked in, with manual check-in for dead phones. */
export function RosterPanel({
  eventId,
  roster,
  cancelled,
}: {
  eventId: string;
  roster: RosterEntry[];
  cancelled: boolean;
}) {
  const [query, setQuery] = useState("");
  const [rowState, setRowState] = useState<OfficerActionState>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const [walkInState, walkInAction] = useActionState(checkInByEmail, {});
  const shown = searchRoster(roster, query);

  function toggle(entry: RosterEntry) {
    setBusy(entry.profile_id);
    startTransition(async () => {
      const result = await setCheckIn(
        eventId,
        entry.profile_id,
        !entry.checked_in_at,
      );
      const name = entry.full_name ?? entry.email;
      setRowState(
        result.error ? result : { message: `${result.message} ${name}` },
      );
      setBusy(null);
    });
  }

  return (
    <div className={styles.form}>
      <div>
        <label htmlFor="roster_search" className={styles.label}>
          Search the roster
        </label>
        <input
          id="roster_search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Name, email, major or number"
          className={styles.field}
        />
        <p role="status" className={styles.hint}>
          Showing {shown.length} of {roster.length}
        </p>
      </div>
      <FormFeedback state={rowState} />

      {roster.length === 0 ? (
        <p className={styles.meta}>No one has RSVP’d or checked in yet.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className="sr-only">
              RSVPs and check-ins for this event
            </caption>
            <thead>
              <tr>
                <th scope="col">Member</th>
                <th scope="col">RSVP</th>
                <th scope="col">Checked in</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((entry) => (
                <tr key={entry.profile_id}>
                  <th scope="row">
                    <span className="block font-semibold">
                      {entry.full_name ?? "No name on profile"}
                    </span>
                    <span className={`block ${styles.muted}`}>
                      {entry.email}
                    </span>
                    <span className={`block ${styles.muted}`}>
                      {[
                        entry.major,
                        entry.grad_year ? `Class of ${entry.grad_year}` : null,
                        `Member ${ticketNumber(entry.membership_number)}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </th>
                  <td className={styles.nowrap}>
                    {RSVP_LABEL[entry.rsvp_status ?? "none"]}
                    {entry.ticket_number ? (
                      <span className={`block ${styles.muted}`}>
                        {ticketNumber(entry.ticket_number)}
                      </span>
                    ) : null}
                  </td>
                  <td className={styles.nowrap}>
                    {entry.checked_in_at ? (
                      <>
                        Yes
                        <span className={`block ${styles.muted}`}>
                          {time(entry.checked_in_at)}
                        </span>
                      </>
                    ) : (
                      "No"
                    )}
                  </td>
                  <td className={styles.numeric}>
                    <button
                      type="button"
                      className={buttonClass("secondary")}
                      disabled={
                        busy !== null || (cancelled && !entry.checked_in_at)
                      }
                      onClick={() => toggle(entry)}
                      aria-label={`${entry.checked_in_at ? "Undo check-in for" : "Check in"} ${entry.full_name ?? entry.email}`}
                    >
                      {busy === entry.profile_id
                        ? "Saving…"
                        : entry.checked_in_at
                          ? "Undo"
                          : "Check in"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {cancelled ? null : (
        <form action={walkInAction} className={styles.form}>
          <input type="hidden" name="event_id" value={eventId} />
          <div>
            <label htmlFor="walk_in_email" className={styles.label}>
              Check in someone who didn’t RSVP
            </label>
            <input
              id="walk_in_email"
              name="email"
              type="email"
              required
              aria-required="true"
              autoComplete="off"
              placeholder="their account email"
              className={styles.field}
            />
          </div>
          <FormFeedback state={walkInState} />
          <div>
            <SubmitButton variant="secondary" pendingLabel="Checking in…">
              Check in
            </SubmitButton>
          </div>
        </form>
      )}
    </div>
  );
}
