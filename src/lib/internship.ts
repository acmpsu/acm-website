import { easternWallTimeToIso } from "@/lib/eastern";

/** Google Form for spring dev intern applications. */
export const INTERNSHIP_APPLICATION_FORM_URL =
  "https://forms.gle/tb9dybazLbBYxrDZ8";

/** Last moment applications stay open: Jan 17, 11:59 PM Eastern. */
export const INTERNSHIP_APPLICATION_DEADLINE = {
  date: "2027-01-17",
  time: "23:59",
} as const;

/** Human-readable close time; must match INTERNSHIP_APPLICATION_DEADLINE. */
export const INTERNSHIP_APPLICATION_DEADLINE_TIME_LABEL = "11:59 PM";

export const INTERNSHIP_APPLICATIONS_CLOSED_BLURB =
  "Applications for spring are closed. Follow us on Instagram for the next round.";

export const INTERNSHIP_REPO_URL = "https://github.com/acmpsu/acm-website";

export const INTERNSHIP_CONTACT = {
  discord: "https://discord.gg/zkqYjGxVsh",
  email: "help@acm.edu",
  instagram: "https://www.instagram.com/pennstateacm/",
} as const;

export type InternshipTimelineEntry = {
  id: string;
  label: string;
  detail: string;
  month: string;
  day: string;
};

export const INTERNSHIP_TIMELINE: InternshipTimelineEntry[] = [
  {
    id: "applications-close",
    label: "Applications close",
    detail: `Sunday, January 17 · ${INTERNSHIP_APPLICATION_DEADLINE_TIME_LABEL}`,
    month: "Jan",
    day: "17",
  },
  {
    id: "interviews",
    label: "Interviews",
    detail: "Week of January 18",
    month: "Jan",
    day: "18",
  },
  {
    id: "start",
    label: "Internships begin",
    detail: "Week of January 25",
    month: "Jan",
    day: "25",
  },
];

export type InternshipFaqItem = { question: string; answer: string };

export const INTERNSHIP_FAQ: InternshipFaqItem[] = [
  {
    question: "What is the time commitment?",
    answer:
      "Plan for about 5–8 hours per week. You’ll pair with your mentor, attend a short weekly dev sync, and work on scoped features that fit around classes.",
  },
  {
    question: "Is this paid or for credit?",
    answer:
      "This is an unpaid volunteer internship with the ACM dev team. It is not tied to course credit; talk to your academic advisor if you want to explore independent study options.",
  },
  {
    question: "Do I need to be an ACM member?",
    answer:
      "You don’t have to be a member to apply, but interns are expected to participate in dev team meetings and ship work through the same channels as the rest of the team.",
  },
  {
    question: "How can I reach the dev team?",
    answer:
      "Join our Discord server or email help@acm.edu with questions about the role or the application. We’re happy to chat before you apply.",
  },
];

export type InternshipValueCard = {
  title: string;
  description: string;
};

export const INTERNSHIP_VALUE_CARDS: InternshipValueCard[] = [
  {
    title: "1-on-1 mentorship",
    description:
      "Paired with a current dev team member who reviews your work and helps you ramp up on our stack.",
  },
  {
    title: "Real technical ownership",
    description:
      "Ship member-facing pages, dashboard tools, and production fixes—not ticket-queue busywork.",
  },
  {
    title: "Contributor pipeline",
    description:
      "Interns who want to stay on can keep building with the team after the spring program ends.",
  },
];

export type InternshipLogistic = { label: string; value: string };

export const INTERNSHIP_LOGISTICS: InternshipLogistic[] = [
  { label: "Weekly time", value: "5–8 hours" },
  { label: "Meetings", value: "1 dev sync / week" },
  { label: "Season", value: "Spring semester" },
  { label: "Format", value: "Remote-friendly hybrid" },
];

export const INTERNSHIP_DELIVERABLES: string[] = [
  "Features on the public ACM site (events, join flows, accessibility)",
  "Officer dashboard and calendar tooling members rely on",
  "Mobile polish and design-system work in Next.js + TypeScript",
  "Code review practice in our open GitHub repo",
];

export const INTERNSHIP_GOOD_FIT: string[] = [
  "You like building things people actually use on campus",
  "You’re reliable about communicating and hitting small deadlines",
  "You want to learn with a team, not grind solo assignments",
  "You’re curious about web development and willing to ask questions",
];

export const INTERNSHIP_NOT_REQUIRED: string[] = [
  "A specific major or class year",
  "Production-level React or TypeScript experience",
  "Prior open-source or internship experience",
  "ACM membership before you apply",
];

export const INTERNSHIP_PAGE_COPY = {
  metadata: {
    title: "Join the dev team — Penn State ACM",
    description:
      "Apply for a spring web development internship on the Penn State ACM website team. Ship real features with a mentor—applications close January 17 at 11:59 PM Eastern.",
  },
  eyebrow: "Spring 2027 internship",
  title: "Join the dev team",
  /** Hero subtitle — two sentences max. */
  summary:
    "A spring internship on the ACM website team where you ship real software to production. Work with a mentor on the same codebase officers use for events, tickets, and member tools.",
  deadlineBadge: `Applications close Sunday, January 17 at ${INTERNSHIP_APPLICATION_DEADLINE_TIME_LABEL}`,
  valueSectionTitle: "What you'll get",
  expectationsSectionTitle: "Expectations & what you'll work on",
  fitSectionTitle: "Who should apply",
} as const;

function internshipApplicationDeadlineMs() {
  const iso = easternWallTimeToIso(
    INTERNSHIP_APPLICATION_DEADLINE.date,
    INTERNSHIP_APPLICATION_DEADLINE.time,
  );
  if (!iso) throw new Error("Invalid internship application deadline");
  return new Date(iso).getTime() + 59_999;
}

/** Whether the public Apply button should be shown (through Jan 17, 11:59 PM Eastern). */
export function areInternshipApplicationsOpen(now = new Date()) {
  return now.getTime() <= internshipApplicationDeadlineMs();
}

/** Interviews week highlight begins noon Eastern on the first day of the window. */
export const INTERNSHIP_INTERVIEWS_BEGIN = {
  date: "2027-01-18",
  time: "12:00",
} as const;

/** First instant interns are expected to start (Eastern). */
export const INTERNSHIP_PROGRAM_BEGIN = {
  date: "2027-01-25",
  time: "00:00",
} as const;

function easternStartMs(boundary: { date: string; time: string }) {
  const iso = easternWallTimeToIso(boundary.date, boundary.time);
  if (!iso)
    throw new Error(
      `Invalid Eastern boundary ${boundary.date} ${boundary.time}`,
    );
  return new Date(iso).getTime();
}

/**
 * Highlighted milestone: 0 = applications window · 1 = post-close · 2 = interviews / start
 */
export function activeInternshipTimelineIndex(now = new Date()) {
  const t = now.getTime();
  if (t <= internshipApplicationDeadlineMs()) return 0;
  if (t < easternStartMs(INTERNSHIP_INTERVIEWS_BEGIN)) return 1;
  if (t < easternStartMs(INTERNSHIP_PROGRAM_BEGIN)) return 2;
  return 2;
}
