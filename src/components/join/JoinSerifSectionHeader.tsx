import styles from "@/components/join/join.module.css";

type JoinSerifSectionHeaderProps = {
  id: string;
  title: string;
  description?: string;
};

export function JoinSerifSectionHeader({
  id,
  title,
  description,
}: JoinSerifSectionHeaderProps) {
  return (
    <header className={styles.serifSectionHeader}>
      <h2 id={id} className={styles.serifSubheading}>
        {title}
      </h2>
      {description ? (
        <p className={styles.serifSectionNote}>{description}</p>
      ) : null}
    </header>
  );
}
