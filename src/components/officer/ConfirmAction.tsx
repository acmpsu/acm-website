"use client";

import { useActionState, useEffect, useId, useRef } from "react";

import { Button, buttonClass } from "@/components/ui/Button";
import type { OfficerActionState } from "@/app/(pages)/dashboard/events/actions";
import { FormFeedback, SubmitButton } from "./FormFeedback";
import styles from "./officer.module.css";

type Action = (
  previous: OfficerActionState,
  form: FormData,
) => Promise<OfficerActionState>;

/**
 * A button that opens a modal confirmation before running a server action.
 * Native <dialog> traps focus and closes on Esc; focus returns to the trigger.
 */
export function ConfirmAction({
  action,
  eventId,
  label,
  title,
  body,
  confirmLabel,
  cancelLabel = "Keep event",
  pendingLabel,
}: {
  action: Action;
  eventId: string;
  label: string;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  pendingLabel: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const bodyId = useId();

  // Close once the action reports success; keep it open to show an error.
  useEffect(() => {
    if (state.message) dialog.current?.close();
  }, [state]);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={buttonClass("secondary")}
        onClick={() => dialog.current?.showModal()}
        aria-haspopup="dialog"
      >
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        className={styles.dialog}
        onClose={() => trigger.current?.focus()}
      >
        <h2 id={titleId} className={styles.dialogTitle}>
          {title}
        </h2>
        <p id={bodyId} className={styles.meta}>
          {body}
        </p>
        <form action={formAction} className={styles.form}>
          <input type="hidden" name="event_id" value={eventId} />
          <FormFeedback state={state.error ? state : {}} />
          <div className={styles.actions}>
            <SubmitButton pendingLabel={pendingLabel}>
              {confirmLabel}
            </SubmitButton>
            <Button
              variant="secondary"
              onClick={() => dialog.current?.close()}
              autoFocus
            >
              {cancelLabel}
            </Button>
          </div>
        </form>
      </dialog>
      {state.message ? <FormFeedback state={state} /> : null}
    </>
  );
}
