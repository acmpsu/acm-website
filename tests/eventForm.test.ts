import assert from "node:assert/strict";
import { test } from "node:test";

import {
  parseEventForm,
  parseNewEventForm,
  toEasternDatetimeLocal,
  toEasternInputs,
} from "../src/lib/eventForm";

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const valid = {
  title: "  DSA Night: Arrays and hashing ",
  date: "2027-01-21",
  start_time: "19:00",
  end_time: "20:30",
  location: "Westgate E201",
  category: "workshop",
  committee_id: "acm-icpc",
  description: "Bring a laptop.",
  capacity: "40",
  rsvp_closes_at: "2027-01-21T12:00",
  rsvp_enabled: "on",
  checkin_code: "dsa-01-arrays",
};

const errorFor = (overrides: Record<string, string>) =>
  parseNewEventForm(form({ ...valid, ...overrides })).error;

test("a complete event parses to database values in Eastern time", () => {
  const { data, error } = parseNewEventForm(form(valid));
  assert.equal(error, undefined);
  assert.deepEqual(data, {
    title: "DSA Night: Arrays and hashing",
    starts_at: "2027-01-22T00:00:00.000Z",
    ends_at: "2027-01-22T01:30:00.000Z",
    location: "Westgate E201",
    category: "workshop",
    committee_id: "acm-icpc",
    description: "Bring a laptop.",
    capacity: 40,
    rsvp_closes_at: "2027-01-21T17:00:00.000Z",
    rsvp_enabled: true,
    checkin_code: "dsa-01-arrays",
  });
});

test("optional fields become null and an unchecked box disables RSVPs", () => {
  const { data } = parseEventForm(
    form({ title: "GBM", date: "2027-07-01", start_time: "18:00" }),
  );
  assert.deepEqual(data, {
    title: "GBM",
    starts_at: "2027-07-01T22:00:00.000Z",
    ends_at: null,
    location: null,
    category: null,
    committee_id: null,
    description: null,
    capacity: null,
    rsvp_closes_at: null,
    rsvp_enabled: false,
  });
});

test("unknown categories and committees are dropped, not trusted", () => {
  const { data } = parseEventForm(
    form({ ...valid, category: "party", committee_id: "acm-hack" }),
  );
  assert.equal(data?.category, null);
  assert.equal(data?.committee_id, null);
});

test("create and edit reject the same invalid events", () => {
  const cases: [Record<string, string>, string][] = [
    [{ title: "   " }, "Enter a title"],
    [{ title: "x".repeat(161) }, "Keep the title under 160 characters"],
    [{ date: "" }, "Enter a date and start time"],
    [{ start_time: "" }, "Enter a date and start time"],
    [{ date: "2027-02-30" }, "Enter a valid start time"],
    // 2:30 AM doesn't exist on the spring daylight-saving day.
    [
      {
        date: "2027-03-14",
        start_time: "02:30",
        end_time: "",
        rsvp_closes_at: "",
      },
      "Enter a valid start time",
    ],
    [{ end_time: "25:00" }, "Enter a valid end time"],
    [{ end_time: "19:00" }, "End time must be after the start time"],
    [{ end_time: "18:00" }, "End time must be after the start time"],
    [{ location: "x".repeat(241) }, "Keep the location under 240 characters"],
    [
      { description: "x".repeat(2001) },
      "Flight notes must be at most 2000 characters",
    ],
    [{ capacity: "0" }, "Capacity must be a whole number from 1 to 100000"],
    [{ capacity: "2.5" }, "Capacity must be a whole number from 1 to 100000"],
    [
      { capacity: "100001" },
      "Capacity must be a whole number from 1 to 100000",
    ],
    [{ capacity: "ten" }, "Capacity must be a whole number from 1 to 100000"],
    [
      { rsvp_closes_at: "2027-01-21T19:01" },
      "Choose an RSVP deadline at or before the event start",
    ],
    [
      { rsvp_closes_at: "soon" },
      "Choose an RSVP deadline at or before the event start",
    ],
  ];
  for (const [overrides, message] of cases) {
    assert.equal(errorFor(overrides), message, JSON.stringify(overrides));
    assert.equal(
      parseEventForm(form({ ...valid, ...overrides })).error,
      message,
      `edit: ${JSON.stringify(overrides)}`,
    );
  }
});

test("an RSVP deadline exactly at the start is allowed", () => {
  assert.equal(errorFor({ rsvp_closes_at: "2027-01-21T19:00" }), undefined);
});

test("check-in codes follow the same rule as the calendar assistant", () => {
  assert.equal(errorFor({ checkin_code: "" }), "Enter a check-in code");
  for (const code of ["abc", "has space", "emoji-🎉", "x".repeat(65)])
    assert.equal(
      errorFor({ checkin_code: code }),
      "Use 4–64 letters, numbers or dashes for the check-in code",
      code,
    );
  assert.equal(
    parseNewEventForm(form({ ...valid, checkin_code: " GBM-1 " })).data
      ?.checkin_code,
    "GBM-1",
  );
  // Edits never touch the code.
  assert.equal(
    "checkin_code" in (parseEventForm(form(valid)).data ?? {}),
    false,
  );
});

test("toEasternInputs round-trips with the form, across daylight saving", () => {
  assert.deepEqual(toEasternInputs("2027-01-22T00:00:00.000Z"), {
    date: "2027-01-21",
    time: "19:00",
  });
  assert.deepEqual(toEasternInputs("2027-07-01T22:00:00.000Z"), {
    date: "2027-07-01",
    time: "18:00",
  });
  assert.deepEqual(toEasternInputs("2027-01-22T04:59:00.000Z"), {
    date: "2027-01-21",
    time: "23:59",
  });
  assert.equal(
    toEasternDatetimeLocal("2027-01-21T17:00:00.000Z"),
    "2027-01-21T12:00",
  );
  // What the edit form shows parses back to the same instant.
  for (const iso of ["2026-12-10T23:15:00.000Z", "2027-04-02T16:00:00.000Z"]) {
    const { date, time } = toEasternInputs(iso);
    const { data } = parseEventForm(
      form({ title: "Round trip", date, start_time: time }),
    );
    assert.equal(data?.starts_at, iso);
  }
});
