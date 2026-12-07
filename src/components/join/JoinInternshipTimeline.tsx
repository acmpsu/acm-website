import Image from "next/image";

import styles from "@/components/join/join.module.css";
import { JoinRunwayTicketOutline } from "@/components/join/JoinRunwayTicketOutline";
import {
  activeInternshipTimelineIndex,
  INTERNSHIP_TIMELINE,
} from "@/lib/internship";

export function JoinInternshipTimeline() {
  const activeIndex = activeInternshipTimelineIndex();

  return (
    <ol className={styles.runwayTrack}>
      {INTERNSHIP_TIMELINE.map((entry, index) => {
        const isActive = activeIndex >= 0 && index === activeIndex;
        const isComplete = activeIndex >= 0 && index < activeIndex;
        const isUpcoming = activeIndex < 0 || index > activeIndex;
        return (
          <li
            key={entry.id}
            className={styles.runwayStop}
            data-active={isActive || undefined}
            data-complete={isComplete || undefined}
            data-upcoming={isUpcoming || undefined}
          >
            <div className={styles.runwayNode} aria-hidden="true">
              <span className={styles.runwayStamp}>
                {isComplete ? (
                  <span className={styles.runwayStampCheck} aria-hidden="true">
                    ✓
                  </span>
                ) : isActive ? (
                  <span className={styles.runwayStampDot} aria-hidden="true" />
                ) : null}
              </span>
            </div>

            <article className={styles.runwayTicket}>
              <JoinRunwayTicketOutline />
              <div className={styles.runwayStub}>
                <span className={styles.runwayStubMonth}>{entry.month}</span>
                <span className={styles.runwayStubDay}>{entry.day}</span>
              </div>

              <Image
                src="/resources/tickets/perforation.svg"
                alt=""
                width={4}
                height={120}
                className={styles.runwayTearVertical}
              />
              <Image
                src="/resources/tickets/perforation.svg"
                alt=""
                width={820}
                height={1}
                className={styles.runwayTearHorizontal}
              />

              <div className={styles.runwayBody}>
                <p className={styles.runwayLabel}>{entry.label}</p>
                <p className={styles.runwayDetail}>{entry.detail}</p>
              </div>
            </article>
          </li>
        );
      })}
    </ol>
  );
}
