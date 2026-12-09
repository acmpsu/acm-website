"use client";

import { useState } from "react";
import { TriangleAlert } from "lucide-react";

import styles from "@/components/officer/officer.module.css";

export type RsvpDefaults = {
  description: string;
  capacity: string;
  rsvpClosesAt: string;
  rsvpEnabled: boolean;
};

/**
 * RSVP settings shared by the officer create and edit forms. On edit,
 * `confirmedCount` warns before capacity drops below the people already going;
 * the database rejects that change either way.
 */
export function EventRsvpFields({
  defaults,
  confirmedCount = 0,
}: {
  defaults?: RsvpDefaults;
  confirmedCount?: number;
}) {
  const [capacity, setCapacity] = useState(defaults?.capacity ?? "");
  const tooSmall =
    capacity !== "" && confirmedCount > 0 && Number(capacity) < confirmedCount;
  return (
    <fieldset className={styles.fieldset}>
      <legend>Invitation and RSVPs</legend>
      <div>
        <label htmlFor="event_description" className={styles.label}>
          Invitation / flight notes
        </label>
        <textarea
          id="event_description"
          name="description"
          maxLength={2000}
          rows={4}
          defaultValue={defaults?.description}
          className={styles.field}
        />
      </div>
      <div>
        <label htmlFor="event_capacity" className={styles.label}>
          Capacity
        </label>
        <input
          id="event_capacity"
          name="capacity"
          type="number"
          inputMode="numeric"
          min={Math.max(1, confirmedCount)}
          max={100000}
          value={capacity}
          onChange={(event) => setCapacity(event.target.value)}
          aria-describedby="event_capacity_hint"
          className={styles.field}
        />
        <p id="event_capacity_hint" className={styles.hint}>
          Leave blank for unlimited.
          {confirmedCount > 0 ? ` ${confirmedCount} confirmed so far.` : ""}
        </p>
        {tooSmall ? (
          <p role="alert" className={styles.warning}>
            <TriangleAlert aria-hidden="true" size={18} />
            {confirmedCount} people already RSVP’d. Capacity can’t go below
            that.
          </p>
        ) : null}
      </div>
      <div>
        <label htmlFor="event_rsvp_close" className={styles.label}>
          RSVP deadline
        </label>
        <input
          id="event_rsvp_close"
          name="rsvp_closes_at"
          type="datetime-local"
          defaultValue={defaults?.rsvpClosesAt}
          aria-describedby="event_rsvp_close_hint"
          className={styles.field}
        />
        <p id="event_rsvp_close_hint" className={styles.hint}>
          Eastern time. Leave blank to close RSVPs when the event starts.
        </p>
      </div>
      <label className={styles.checkRow}>
        <input
          type="checkbox"
          name="rsvp_enabled"
          defaultChecked={defaults?.rsvpEnabled ?? true}
          className={styles.check}
        />
        Allow RSVPs
      </label>
    </fieldset>
  );
}
