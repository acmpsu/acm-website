import { Code2, Rocket, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { JoinSectionHeading } from "@/components/join/JoinSectionHeading";
import styles from "@/components/join/join.module.css";
import { INTERNSHIP_VALUE_CARDS } from "@/lib/internship";

const ICONS: LucideIcon[] = [Users, Code2, Rocket];

export function JoinValueCards({ title }: { title: string }) {
  return (
    <section className={styles.contentBlock} aria-labelledby="value-heading">
      <JoinSectionHeading id="value-heading" title={title} />
      <ul className={styles.valueGrid}>
        {INTERNSHIP_VALUE_CARDS.map((card, index) => {
          const Icon = ICONS[index] ?? Users;
          return (
            <li key={card.title} className={styles.valueCard}>
              <span className={styles.valueIcon} aria-hidden="true">
                <Icon size={22} strokeWidth={1.75} />
              </span>
              <h3 className={styles.valueCardTitle}>{card.title}</h3>
              <p className={styles.valueCardBody}>{card.description}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
