import type { Metadata } from "next";

import { JoinExpectations } from "@/components/join/JoinExpectations";
import { JoinFaq } from "@/components/join/JoinFaq";
import { JoinFitCallout } from "@/components/join/JoinFitCallout";
import { JoinInternshipTimeline } from "@/components/join/JoinInternshipTimeline";
import { JoinSerifSectionHeader } from "@/components/join/JoinSerifSectionHeader";
import { JoinValueCards } from "@/components/join/JoinValueCards";
import styles from "@/components/join/join.module.css";
import { BackdropScene } from "@/components/ui/BackdropScene";
import { Button } from "@/components/ui/Button";
import { PageHeading } from "@/components/ui/Layout";
import {
  areInternshipApplicationsOpen,
  INTERNSHIP_APPLICATION_FORM_URL,
  INTERNSHIP_APPLICATIONS_CLOSED_BLURB,
  INTERNSHIP_CONTACT,
  INTERNSHIP_PAGE_COPY,
} from "@/lib/internship";

const { metadata: pageMeta } = INTERNSHIP_PAGE_COPY;

export const metadata: Metadata = {
  title: pageMeta.title,
  description: pageMeta.description,
  openGraph: {
    title: pageMeta.title,
    description: pageMeta.description,
    type: "website",
  },
};

export default function JoinPage() {
  const applicationsOpen = areInternshipApplicationsOpen();

  return (
    <BackdropScene
      image="/resources/tickets/meadow.png"
      panelClassName={styles.panel}
    >
      <div className={styles.hero}>
        <PageHeading
          eyebrow={INTERNSHIP_PAGE_COPY.eyebrow}
          title={INTERNSHIP_PAGE_COPY.title}
        />
        <p className={styles.heroSummary}>{INTERNSHIP_PAGE_COPY.summary}</p>
      </div>

      <div className={styles.programBody}>
        <JoinValueCards title={INTERNSHIP_PAGE_COPY.valueSectionTitle} />
        <JoinExpectations
          title={INTERNSHIP_PAGE_COPY.expectationsSectionTitle}
        />
        <JoinFitCallout title={INTERNSHIP_PAGE_COPY.fitSectionTitle} />
      </div>

      <hr className={styles.rule} />

      <section className={styles.section} aria-labelledby="timeline-heading">
        <JoinSerifSectionHeader
          id="timeline-heading"
          title="Timeline"
          description="Key dates (Eastern time)."
        />
        <JoinInternshipTimeline />
        <div className={styles.applyCta}>
          <p className={styles.deadlineBadge}>
            {INTERNSHIP_PAGE_COPY.deadlineBadge}
          </p>
          {applicationsOpen ? (
            <Button
              href={INTERNSHIP_APPLICATION_FORM_URL}
              external
              className={styles.applyButton}
            >
              Apply now
            </Button>
          ) : (
            <Button disabled className={styles.applyButton}>
              Apply now
            </Button>
          )}
          {!applicationsOpen ? (
            <p className={styles.closedBlurb} role="status">
              {INTERNSHIP_APPLICATIONS_CLOSED_BLURB}{" "}
              <a href={INTERNSHIP_CONTACT.instagram}>Instagram</a>.
            </p>
          ) : null}
        </div>
      </section>

      <hr className={styles.rule} />

      <JoinFaq />
    </BackdropScene>
  );
}