import assert from "node:assert/strict";
import { test } from "node:test";

import { easternWallTimeToIso } from "../src/lib/eastern";
import {
  activeInternshipTimelineIndex,
  areInternshipApplicationsOpen,
  INTERNSHIP_APPLICATION_DEADLINE,
} from "../src/lib/internship";

/** Build a Date for an Eastern wall-clock instant via our shared helper. */
function easternInstant(date: string, time: string) {
  const iso = easternWallTimeToIso(date, time);
  assert.ok(iso, `invalid eastern wall time ${date} ${time}`);
  return new Date(iso);
}

function internshipApplicationDeadlineMs(iso: string) {
  return new Date(iso).getTime() + 59_999;
}

test("internship applications stay open through 11:59 PM Eastern on the deadline day", () => {
  const { date } = INTERNSHIP_APPLICATION_DEADLINE;
  assert.equal(
    areInternshipApplicationsOpen(easternInstant(date, "23:58")),
    true,
  );
  assert.equal(
    areInternshipApplicationsOpen(easternInstant(date, "23:59")),
    true,
  );
});

test("internship applications close just after the 11:59 PM Eastern minute", () => {
  const iso = easternWallTimeToIso(
    INTERNSHIP_APPLICATION_DEADLINE.date,
    INTERNSHIP_APPLICATION_DEADLINE.time,
  );
  assert.ok(iso);
  const afterMinute = new Date(new Date(iso).getTime() + 60_000);
  assert.equal(areInternshipApplicationsOpen(afterMinute), false);
});

test("internship applications close at midnight Eastern after the deadline day", () => {
  assert.equal(
    areInternshipApplicationsOpen(easternInstant("2027-01-18", "00:00")),
    false,
  );
  assert.equal(
    areInternshipApplicationsOpen(easternInstant("2027-01-17", "23:59")),
    true,
  );
  assert.equal(
    areInternshipApplicationsOpen(easternInstant("2027-01-18", "00:01")),
    false,
  );
});

test("internship applications are open well before the deadline", () => {
  assert.equal(
    areInternshipApplicationsOpen(easternInstant("2026-12-01", "12:00")),
    true,
  );
});

test("runway highlight follows application and start milestones", () => {
  assert.equal(
    activeInternshipTimelineIndex(easternInstant("2026-12-14", "09:00")),
    0,
    "applications window",
  );
  assert.equal(
    activeInternshipTimelineIndex(easternInstant("2027-01-17", "12:00")),
    0,
  );
  assert.equal(
    activeInternshipTimelineIndex(easternInstant("2027-01-17", "23:59")),
    0,
  );
  const deadlineIso = easternWallTimeToIso(
    INTERNSHIP_APPLICATION_DEADLINE.date,
    INTERNSHIP_APPLICATION_DEADLINE.time,
  );
  assert.ok(deadlineIso);
  const justAfterClose = new Date(
    internshipApplicationDeadlineMs(deadlineIso) + 1,
  );
  assert.equal(
    activeInternshipTimelineIndex(justAfterClose),
    1,
    "after close, before interviews week",
  );
  assert.equal(
    activeInternshipTimelineIndex(easternInstant("2027-01-18", "12:00")),
    2,
    "interviews week",
  );
  assert.equal(
    activeInternshipTimelineIndex(easternInstant("2027-01-25", "12:00")),
    2,
    "program start week",
  );
});
