import assert from "node:assert/strict";
import { test } from "node:test";

import {
  csvCell,
  csvFilename,
  eventPhase,
  filterOfficerEvents,
  officerError,
  officerEventSchema,
  parseEventFilters,
  rosterCounts,
  rosterCsv,
  rosterEntrySchema,
  searchRoster,
  type OfficerEvent,
  type RosterEntry,
} from "../src/lib/officerEvents";

const now = Date.parse("2026-12-09T17:00:00Z");
let n = 0;
function event(overrides: Partial<OfficerEvent>): OfficerEvent {
  n += 1;
  return officerEventSchema.parse({
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    title: `Event ${n}`,
    starts_at: "2026-12-10T23:00:00+00:00",
    ends_at: null,
    location: null,
    category: null,
    committee_id: null,
    capacity: null,
    rsvp_enabled: true,
    cancelled_at: null,
    // PostgREST returns bigint counts as numbers or strings depending on size.
    confirmed_count: "0",
    cancelled_count: 0,
    checkin_count: 0,
    ...overrides,
  });
}

const soon = event({
  title: "GBM",
  starts_at: "2026-12-10T23:00:00Z",
  category: "gbm",
});
const later = event({
  title: "DSA Night",
  starts_at: "2027-01-21T00:00:00Z",
  category: "workshop",
  committee_id: "acm-icpc",
  location: "Westgate E201",
});
const recent = event({
  title: "Social",
  starts_at: "2026-12-01T23:00:00Z",
  category: "social",
});
const old = event({
  title: "Old workshop",
  starts_at: "2026-09-01T23:00:00Z",
  category: "workshop",
});
// Started an hour ago but still running counts as upcoming.
const running = event({
  title: "Running",
  starts_at: "2026-12-09T16:00:00Z",
  ends_at: "2026-12-09T18:00:00Z",
});
const cancelled = event({
  title: "Cancelled",
  starts_at: "2026-12-12T23:00:00Z",
  cancelled_at: "2026-12-08T10:00:00Z",
});
const all = [old, later, recent, cancelled, soon, running];

const filters = (overrides: Record<string, string>) =>
  parseEventFilters(overrides, ["acm-icpc", "acm-web"]);

test("officer event rows parse bigint counts and ignore unknown categories", () => {
  assert.equal(soon.confirmed_count, 0);
  assert.equal(event({ category: "party" as never }).category, null);
});

test("event phase puts cancellation first, then end time", () => {
  assert.equal(eventPhase(cancelled, now), "cancelled");
  assert.equal(eventPhase(running, now), "upcoming");
  assert.equal(eventPhase(recent, now), "past");
});

test("list shows upcoming soonest first, then past most recent first", () => {
  const titles = (when: string) =>
    filterOfficerEvents(all, filters({ when }), now).map((e) => e.title);
  assert.deepEqual(titles("upcoming"), [
    "Running",
    "GBM",
    "Cancelled",
    "DSA Night",
  ]);
  assert.deepEqual(titles("past"), ["Social", "Old workshop"]);
  assert.deepEqual(titles("all"), [
    "Running",
    "GBM",
    "Cancelled",
    "DSA Night",
    "Social",
    "Old workshop",
  ]);
  assert.deepEqual(titles("bogus"), titles("upcoming"));
});

test("category, committee and search filters combine", () => {
  const run = (params: Record<string, string>) =>
    filterOfficerEvents(all, filters({ when: "all", ...params }), now).map(
      (e) => e.title,
    );
  assert.deepEqual(run({ category: "workshop" }), [
    "DSA Night",
    "Old workshop",
  ]);
  assert.deepEqual(run({ committee: "acm-icpc" }), ["DSA Night"]);
  assert.deepEqual(run({ q: "westgate" }), ["DSA Night"]);
  assert.deepEqual(run({ q: "  gbm " }), ["GBM"]);
  assert.deepEqual(run({ category: "social", q: "gbm" }), []);
  // Values outside the known lists are ignored rather than matching nothing.
  assert.deepEqual(filters({ category: "party", committee: "acm-hack" }), {
    when: "upcoming",
    category: null,
    committee: null,
    q: "",
  });
  assert.equal(filters({ q: "x".repeat(500) }).q.length, 100);
  assert.equal(parseEventFilters({ when: ["past", "all"] }, []).when, "past");
});

function entry(overrides: Partial<RosterEntry>): RosterEntry {
  return rosterEntrySchema.parse({
    profile_id: "11111111-1111-4111-8111-111111111111",
    full_name: "Ada Lovelace",
    email: "ada@psu.edu",
    major: "Computer Science",
    grad_year: 2027,
    membership_number: "12",
    ticket_number: 34,
    rsvp_status: "confirmed",
    issued_at: "2026-12-01T15:00:00+00:00",
    checked_in_at: null,
    ...overrides,
  });
}

const roster = [
  entry({}),
  entry({
    full_name: null,
    email: "walkin@psu.edu",
    major: null,
    ticket_number: null,
    rsvp_status: null,
    issued_at: null,
    checked_in_at: "2026-12-10T23:05:00+00:00",
    membership_number: 7,
  }),
  entry({
    full_name: "Grace Hopper",
    email: "grace@psu.edu",
    rsvp_status: "cancelled",
    ticket_number: 35,
  }),
];

test("roster counts and search", () => {
  assert.deepEqual(rosterCounts(roster), {
    confirmed: 1,
    cancelled: 1,
    checkedIn: 1,
  });
  assert.equal(searchRoster(roster, "").length, 3);
  assert.deepEqual(
    searchRoster(roster, "GRACE").map((e) => e.email),
    ["grace@psu.edu"],
  );
  assert.deepEqual(
    searchRoster(roster, "walkin").map((e) => e.membership_number),
    [7],
  );
  assert.deepEqual(
    searchRoster(roster, "35").map((e) => e.email),
    ["grace@psu.edu"],
  );
});

test("CSV cells are quoted and formula-like values are neutralized", () => {
  assert.equal(csvCell(null), "");
  assert.equal(csvCell(2027), "2027");
  assert.equal(csvCell("plain"), "plain");
  assert.equal(csvCell('Say "hi", then\nleave'), '"Say ""hi"", then\nleave"');
  assert.equal(csvCell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"');
  for (const risky of ["+1", "-1", "@SUM(A1)", "\tx"])
    assert.ok(csvCell(risky).replace(/^"/, "").startsWith("'"), risky);
});

test("roster CSV has a header, one row per person and walk-ins marked", () => {
  const csv = rosterCsv(roster);
  assert.ok(csv.startsWith("﻿Name,Email,"));
  const lines = csv.slice(1).trimEnd().split("\r\n");
  assert.equal(lines.length, 4);
  assert.equal(
    lines[1],
    "Ada Lovelace,ada@psu.edu,Computer Science,2027,12,34,confirmed,2026-12-01T15:00:00+00:00,no,",
  );
  assert.equal(
    lines[2],
    ",walkin@psu.edu,,2027,7,,walk-in,,yes,2026-12-10T23:05:00+00:00",
  );
});

test("CSV filename uses a slug and the Eastern date", () => {
  // 7 PM Eastern on Jan 20 is already Jan 21 in UTC.
  assert.equal(
    csvFilename("DSA Night: Arrays & hashing!", "2027-01-21T00:00:00Z"),
    "dsa-night-arrays-hashing-2027-01-20.csv",
  );
  assert.equal(
    csvFilename("🎉", "2027-01-21T17:00:00Z"),
    "event-2027-01-21.csv",
  );
});

test("only known database errors are shown to officers", () => {
  assert.equal(officerError("PT403"), "Only officers can do that.");
  assert.equal(
    officerError("PT409", "Events with RSVPs or check-ins cannot be deleted"),
    "Events with RSVPs or check-ins cannot be deleted.",
  );
  assert.equal(
    officerError("PT409", "secret internals"),
    "Something went wrong. Refresh and try again.",
  );
  assert.equal(
    officerError("XX000", "boom"),
    "Something went wrong. Refresh and try again.",
  );
});
