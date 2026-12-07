"use client";

import {
  useCallback,
  useRef,
  useState,
  type ReactNode,
  type SyntheticEvent,
  type TransitionEvent,
} from "react";

import styles from "@/components/join/join.module.css";

const LAYOUT_MS = 300;

type JoinFaqDetailsProps = {
  question: string;
  children: ReactNode;
};

export function JoinFaqDetails({ question, children }: JoinFaqDetailsProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const closeTimerRef = useRef<number | undefined>(undefined);
  const [closing, setClosing] = useState(false);

  const finishClose = useCallback(() => {
    window.clearTimeout(closeTimerRef.current);
    const details = detailsRef.current;
    if (details) details.open = false;
    setClosing(false);
  }, []);

  const onSummaryClick = (event: SyntheticEvent<HTMLElement>) => {
    const details = detailsRef.current;
    if (!details?.open || closing) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      event.preventDefault();
      details.open = false;
      return;
    }

    event.preventDefault();
    setClosing(true);
    closeTimerRef.current = window.setTimeout(finishClose, LAYOUT_MS + 80);
  };

  const onWrapTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
    if (!closing) return;
    if (event.target !== event.currentTarget) return;
    if (event.propertyName !== "grid-template-rows") return;
    finishClose();
  };

  return (
    <details
      ref={detailsRef}
      className={`${styles.faqItem} ${closing ? styles.faqItemClosing : ""}`}
    >
      <summary className={styles.faqSummary} onClick={onSummaryClick}>
        {question}
      </summary>
      <div
        className={styles.faqAnswerWrap}
        onTransitionEnd={onWrapTransitionEnd}
      >
        <div className={styles.faqAnswer}>{children}</div>
      </div>
    </details>
  );
}
