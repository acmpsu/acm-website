import { JoinSectionHeading } from "@/components/join/JoinSectionHeading";
import styles from "@/components/join/join.module.css";
import {
  INTERNSHIP_DELIVERABLES,
  INTERNSHIP_LOGISTICS,
  INTERNSHIP_REPO_URL,
} from "@/lib/internship";

export function JoinExpectations({ title }: { title: string }) {
  return (
    <section
      className={styles.contentBlock}
      aria-labelledby="expectations-heading"
    >
      <JoinSectionHeading id="expectations-heading" title={title} />
      <div className={styles.splitPanel}>
        <div className={styles.splitColumn}>
          <h3 className={styles.splitHeading}>Logistics</h3>
          <ul className={styles.statList}>
            {INTERNSHIP_LOGISTICS.map((item) => (
              <li key={item.label} className={styles.statBadge}>
                <span className={styles.statLabel}>{item.label}</span>
                <span className={styles.statValue}>{item.value}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.splitColumn}>
          <h3 className={styles.splitHeading}>What you&apos;ll build</h3>
          <ul className={styles.bulletList}>
            {INTERNSHIP_DELIVERABLES.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className={styles.repoNote}>
            Stack: Next.js, TypeScript, Tailwind, Supabase. See the{" "}
            <a
              href={INTERNSHIP_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              acm-website repo
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
