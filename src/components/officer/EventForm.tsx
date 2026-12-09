"use client";

import { useActionState } from "react";

import {
  createEvent,
  updateEvent,
  type OfficerActionState,
} from "@/app/(pages)/dashboard/events/actions";
import {
  EventRsvpFields,
  type RsvpDefaults,
} from "@/components/events/EventRsvpFields";
import { COMMITTEES } from "@/lib/constants";
import { EVENT_CATEGORIES, categoryStyles } from "@/lib/events";
import { FormFeedback, SubmitButton } from "./FormFeedback";
import styles from "./officer.module.css";

export type EventFormDefaults = RsvpDefaults & {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  category: string;
  committeeId: string;
};

type Props =
  | { mode: "create" }
  | {
      mode: "edit";
      eventId: string;
      defaults: EventFormDefaults;
      confirmedCount: number;
    };

const EMPTY: OfficerActionState = {};

function Required() {
  return <span aria-hidden="true"> *</span>;
}

/** Officer create and edit form. Both submit to actions that share one validator (src/lib/eventForm.ts). */
export function EventForm(props: Props) {
  const [state, action] = useActionState(
    props.mode === "create" ? createEvent : updateEvent,
    EMPTY,
  );
  const d = props.mode === "edit" ? props.defaults : undefined;
  return (
    <form action={action} className={styles.form}>
      {props.mode === "edit" ? (
        <input type="hidden" name="event_id" value={props.eventId} />
      ) : null}
      <div>
        <label htmlFor="event_title" className={styles.label}>
          Title
          <Required />
        </label>
        <input
          id="event_title"
          name="title"
          required
          aria-required="true"
          maxLength={160}
          defaultValue={d?.title}
          className={styles.field}
        />
      </div>

      <div className={styles.grid3}>
        <div>
          <label htmlFor="event_date" className={styles.label}>
            Date
            <Required />
          </label>
          <input
            id="event_date"
            name="date"
            type="date"
            required
            aria-required="true"
            defaultValue={d?.date}
            className={styles.field}
          />
        </div>
        <div>
          <label htmlFor="event_start" className={styles.label}>
            Start
            <Required />
          </label>
          <input
            id="event_start"
            name="start_time"
            type="time"
            required
            aria-required="true"
            defaultValue={d?.startTime}
            aria-describedby="event_time_hint"
            className={styles.field}
          />
        </div>
        <div>
          <label htmlFor="event_end" className={styles.label}>
            End
          </label>
          <input
            id="event_end"
            name="end_time"
            type="time"
            defaultValue={d?.endTime}
            aria-describedby="event_time_hint"
            className={styles.field}
          />
        </div>
      </div>
      <p id="event_time_hint" className={styles.hint}>
        Times are Eastern. The event ends on the same day.
      </p>

      <div>
        <label htmlFor="event_location" className={styles.label}>
          Location
        </label>
        <input
          id="event_location"
          name="location"
          maxLength={240}
          defaultValue={d?.location}
          placeholder="Westgate E201"
          className={styles.field}
        />
      </div>

      <div className={styles.grid2}>
        <div>
          <label htmlFor="event_category" className={styles.label}>
            Category
          </label>
          <select
            id="event_category"
            name="category"
            defaultValue={d?.category ?? ""}
            className={styles.field}
          >
            <option value="">None</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {categoryStyles[category].label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="event_committee" className={styles.label}>
            Committee
          </label>
          <select
            id="event_committee"
            name="committee_id"
            defaultValue={d?.committeeId ?? ""}
            className={styles.field}
          >
            <option value="">None</option>
            {COMMITTEES.map((committee) => (
              <option key={committee.id} value={committee.id}>
                {committee.shortName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {props.mode === "create" ? (
        <div>
          <label htmlFor="event_code" className={styles.label}>
            Check-in code
            <Required />
          </label>
          <input
            id="event_code"
            name="checkin_code"
            required
            aria-required="true"
            autoComplete="off"
            pattern="[a-zA-Z0-9\-]{4,64}"
            placeholder="dsa-01-arrays"
            aria-describedby="event_code_hint"
            className={styles.field}
          />
          <p id="event_code_hint" className={styles.hint}>
            4–64 letters, numbers or dashes. Each event needs its own code.
          </p>
        </div>
      ) : null}

      <EventRsvpFields
        defaults={d}
        confirmedCount={props.mode === "edit" ? props.confirmedCount : 0}
      />

      <FormFeedback state={state} />
      <div>
        <SubmitButton>
          {props.mode === "create" ? "Add event" : "Save changes"}
        </SubmitButton>
      </div>
    </form>
  );
}
