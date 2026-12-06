import { JoinSectionHeading } from "@/components/join/JoinSectionHeading";
import styles from "@/components/join/join.module.css";
import {
  INTERNSHIP_GOOD_FIT,
  INTERNSHIP_NOT_REQUIRED,
} from "@/lib/internship";

export function JoinFitCallout({ title }: { title: string }) {
  return (
    <section className={styles.contentBlock} aria-labelledby="fit-heading">
      <JoinSectionHeading id="fit-heading" title={title} />
      <div className={styles.fitPanel}>
        <div className={styles.fitColumn}>
          <h3 className={styles.fitHeading}>You&apos;ll thrive here if…</h3>
          <ul className={styles.bulletList}>
            {INTERNSHIP_GOOD_FIT.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className={styles.fitColumn}>
          <h3 className={styles.fitHeading}>What you don&apos;t need</h3>
          <ul className={styles.bulletList}>
            {INTERNSHIP_NOT_REQUIRED.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}