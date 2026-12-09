"use client";

import { useFormStatus } from "react-dom";
import { CircleAlert, CircleCheck } from "lucide-react";

import { Button, type ButtonVariant } from "@/components/ui/Button";
import type { OfficerActionState } from "@/app/(pages)/dashboard/events/actions";
import styles from "./officer.module.css";

/** Error or success line under a form, announced to screen readers. */
export function FormFeedback({ state }: { state: OfficerActionState }) {
  if (state.error)
    return (
      <p role="alert" className={styles.error}>
        <CircleAlert aria-hidden="true" size={18} />
        {state.error}
      </p>
    );
  if (state.message)
    return (
      <p role="status" className={styles.success}>
        <CircleCheck aria-hidden="true" size={18} />
        {state.message}
      </p>
    );
  return null;
}

/** Submit button that disables itself while its form is sending. */
export function SubmitButton({
  children,
  pendingLabel = "Saving…",
  variant = "primary",
}: {
  children: string;
  pendingLabel?: string;
  variant?: ButtonVariant;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} disabled={pending}>
      {pending ? pendingLabel : children}
    </Button>
  );
}
