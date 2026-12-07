import { JoinFaqDetails } from "@/components/join/JoinFaqDetails";
import { JoinSerifSectionHeader } from "@/components/join/JoinSerifSectionHeader";
import styles from "@/components/join/join.module.css";
import { INTERNSHIP_CONTACT, INTERNSHIP_FAQ } from "@/lib/internship";

export function JoinFaq() {
  return (
    <section className={styles.contentBlock} aria-labelledby="faq-heading">
      <JoinSerifSectionHeader id="faq-heading" title="FAQ" />
      <div className={styles.faqList}>
        {INTERNSHIP_FAQ.map((item) => (
          <JoinFaqDetails key={item.question} question={item.question}>
            {item.question === "How can I reach the dev team?" ? (
              <p>
                Join our{" "}
                <a
                  href={INTERNSHIP_CONTACT.discord}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Discord
                </a>{" "}
                or email{" "}
                <a href={`mailto:${INTERNSHIP_CONTACT.email}`}>
                  {INTERNSHIP_CONTACT.email}
                </a>
                . We&apos;re happy to chat before you apply.
              </p>
            ) : (
              <p>{item.answer}</p>
            )}
          </JoinFaqDetails>
        ))}
      </div>
    </section>
  );
}
