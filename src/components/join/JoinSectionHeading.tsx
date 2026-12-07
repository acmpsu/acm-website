import styles from "@/components/join/join.module.css";

type JoinSectionHeadingProps = {
  id: string;
  title: string;
  description?: string;
};

export function JoinSectionHeading({
  id,
  title,
  description,
}: JoinSectionHeadingProps) {
  return (
    <header className={styles.sectionHeading}>
      <h2 id={id} className={styles.sectionHeadingRow}>
        <span className={styles.sectionHeadingText}>{title}</span>
        <span className={styles.sectionHeadingLine} aria-hidden="true" />
      </h2>
      {description ? (
        <p className={styles.sectionHeadingNote}>{description}</p>
      ) : null}
    </header>
  );
}
