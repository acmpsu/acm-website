"use client";

import { useActionState } from "react";

import {
  cancelEvent,
  deleteEvent,
  regenerateCheckinCode,
  restoreEvent,
} from "@/app/(pages)/dashboard/events/actions";
import { ConfirmAction } from "./ConfirmAction";
import { FormFeedback, SubmitButton } from "./FormFeedback";
import styles from "./officer.module.css";

/** Cancel or restore, and delete when nothing would be lost. */
export function EventLifecycleActions({
  eventId,
  cancelled,
  deletable,
  confirmedCount,
}: {
  eventId: string;
  cancelled: boolean;
  deletable: boolean;
  confirmedCount: number;
}) {
  const [restoreState, restoreAction] = useActionState(restoreEvent, {});
  return (
    <>
      {cancelled ? (
        <form action={restoreAction}>
          <input type="hidden" name="event_id" value={eventId} />
          <SubmitButton variant="secondary" pendingLabel="Restoring…">
            Restore event
          </SubmitButton>
          <FormFeedback state={restoreState} />
        </form>
      ) : (
        <ConfirmAction
          action={cancelEvent}
          eventId={eventId}
          label="Cancel event"
          title="Cancel this event?"
          body={`It stays on the calendar marked “Cancelled”, and no one can RSVP or check in.${confirmedCount > 0 ? ` The ${confirmedCount} people who RSVP’d keep their tickets, shown as cancelled. Let them know through Discord or GroupMe.` : ""} You can restore it later.`}
          confirmLabel="Cancel event"
          pendingLabel="Cancelling…"
        />
      )}
      {deletable ? (
        <ConfirmAction
          action={deleteEvent}
          eventId={eventId}
          label="Delete event"
          title="Delete this event?"
          body="No one has RSVP’d or checked in, so nothing else is lost. This can’t be undone."
          confirmLabel="Delete event"
          pendingLabel="Deleting…"
        />
      ) : null}
    </>
  );
}

export function CheckinCodePanel({
  eventId,
  code,
  cancelled,
}: {
  eventId: string;
  code: string;
  cancelled: boolean;
}) {
  return (
    <div className={`${styles.panel} ${styles.form}`}>
      <p className={styles.eyebrow}>Check-in code</p>
      <p className={styles.code}>{code}</p>
      <p className={styles.meta}>
        {cancelled
          ? "This event is cancelled, so the code doesn’t check anyone in."
          : "Members enter this on their membership page during the event. If it leaks before the event, regenerate it."}
      </p>
      <div className={styles.actions}>
        <ConfirmAction
          action={regenerateCheckinCode}
          eventId={eventId}
          label="Regenerate code"
          title="Regenerate the check-in code?"
          body="The current code stops working right away. Anyone already checked in stays checked in."
          confirmLabel="Regenerate"
          cancelLabel="Keep code"
          pendingLabel="Regenerating…"
        />
      </div>
    </div>
  );
}
