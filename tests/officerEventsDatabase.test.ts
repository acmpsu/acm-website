import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const member = "11111111-1111-4111-8111-111111111111";
const walkIn = "22222222-2222-4222-8222-222222222222";
const officer = "33333333-3333-4333-8333-333333333333";
const missing = "44444444-4444-4444-8444-444444444444";

const sql = (path: string) =>
  readFile(new URL(`../supabase/${path}`, import.meta.url), "utf8");

test("officer event management RPCs, guards and cancellation", async (t) => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid; $$;
      grant usage on schema public, auth to anon, authenticated;
      alter default privileges in schema public grant all on tables to anon, authenticated;`);
    await db.exec(await sql("migrations/202610270001_base_schema.sql"));
    await db.query(
      "insert into auth.users(id,email) values($1,'member@example.test'),($2,'walkin@example.test'),($3,'officer@example.test')",
      [member, walkIn, officer],
    );
    await db.exec(await sql("migrations/202610280002_event_tickets.sql"));
    const migration = await sql(
      "migrations/202612090001_officer_event_management.sql",
    );
    await db.exec(migration);
    await db.exec(migration);
    await db.query(
      "update public.profiles set full_name=split_part(email,'@',1), is_officer=(id=$1)",
      [officer],
    );

    async function asUser(id: string | null) {
      await db.exec("reset role");
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
        id ?? "",
      ]);
      await db.exec("set role authenticated");
    }
    async function newEvent(capacity: number | null = null) {
      await db.exec("reset role");
      const { rows } = await db.query<{ id: string }>(
        `insert into public.events(title,starts_at,checkin_code,capacity)
         values('Officer event',now()+interval '2 days','code-'||gen_random_uuid(),$1) returning id`,
        [capacity],
      );
      return rows[0].id;
    }
    const rsvp = (id: string) =>
      db.query("select public.rsvp_for_event($1)", [id]);
    const checkInWith = async (code: string) =>
      (
        await db.query<{ result: string }>(
          "select public.check_in($1) as result",
          [code],
        )
      ).rows[0].result;
    const officerCode = async (id: string) =>
      (
        await db.query<{ code: string }>(
          "select public.officer_event_checkin_code($1) as code",
          [id],
        )
      ).rows[0].code;

    const event = await newEvent();
    await asUser(member);
    await rsvp(event);

    const officerCalls: [string, unknown[]][] = [
      ["select * from public.officer_list_events()", []],
      ["select * from public.officer_event_roster($1)", [event]],
      ["select public.officer_check_in($1,$2)", [event, walkIn]],
      ["select public.officer_undo_check_in($1,$2)", [event, member]],
      ["select public.officer_event_checkin_code($1)", [event]],
      ["select public.officer_regenerate_checkin_code($1)", [event]],
      ["select public.officer_delete_event($1)", [event]],
    ];

    await t.test("anonymous callers cannot execute officer RPCs", async () => {
      await db.exec("reset role; set role anon");
      for (const [query, params] of officerCalls)
        await assert.rejects(db.query(query, params), { code: "42501" }, query);
    });

    await t.test(
      "signed-out and member callers are refused by every officer RPC",
      async () => {
        await asUser(null);
        for (const [query, params] of officerCalls)
          await assert.rejects(
            db.query(query, params),
            { code: "PT401" },
            query,
          );
        await asUser(member);
        for (const [query, params] of officerCalls)
          await assert.rejects(
            db.query(query, params),
            { code: "PT403" },
            query,
          );
        await db.exec("reset role");
        const { rows } = await db.query<{ n: number }>(
          "select count(*)::int as n from public.attendance",
        );
        assert.equal(rows[0].n, 0, "a refused call must not write");
      },
    );

    await t.test(
      "members cannot cancel, edit or delete events directly",
      async () => {
        await asUser(member);
        await db.query(
          "update public.events set cancelled_at=now(), title='Hijacked' where id=$1",
          [event],
        );
        await db.exec("reset role");
        const { rows } = await db.query<{ title: string; c: string | null }>(
          "select title, cancelled_at as c from public.events where id=$1",
          [event],
        );
        assert.deepEqual(rows[0], { title: "Officer event", c: null });
        await asUser(member);
        await assert.rejects(
          db.query("delete from public.events where id=$1", [event]),
          { code: "42501" },
        );
      },
    );

    await t.test(
      "officers see the roster with walk-ins and manage check-ins",
      async () => {
        await asUser(officer);
        assert.equal(
          await db
            .query("select public.officer_check_in($1,$2)", [event, walkIn])
            .then((r) => r.rows.length),
          1,
        );
        // Repeating a manual check-in is harmless.
        await db.query("select public.officer_check_in($1,$2)", [
          event,
          walkIn,
        ]);
        const roster = await db.query<{
          profile_id: string;
          email: string;
          rsvp_status: string | null;
          ticket_number: number | null;
          membership_number: number;
          checked_in_at: string | null;
        }>("select * from public.officer_event_roster($1)", [event]);
        assert.equal(roster.rows.length, 2);
        const byId = new Map(roster.rows.map((r) => [r.profile_id, r]));
        assert.equal(byId.get(member)?.rsvp_status, "confirmed");
        assert.ok(byId.get(member)?.ticket_number);
        assert.equal(byId.get(member)?.checked_in_at, null);
        assert.equal(byId.get(walkIn)?.rsvp_status, null);
        assert.ok(byId.get(walkIn)?.checked_in_at);
        assert.equal(byId.get(walkIn)?.email, "walkin@example.test");

        await db.query("select public.officer_undo_check_in($1,$2)", [
          event,
          walkIn,
        ]);
        const after = await db.query(
          "select * from public.officer_event_roster($1)",
          [event],
        );
        assert.equal(after.rows.length, 1, "undo removes a walk-in");

        await assert.rejects(
          db.query("select public.officer_check_in($1,$2)", [event, missing]),
          { code: "PT404", message: "Member not found" },
        );
        await assert.rejects(
          db.query("select * from public.officer_event_roster($1)", [missing]),
          { code: "PT404" },
        );
        // Officers still have no direct read of tickets or codes.
        assert.equal(
          (await db.query("select * from public.event_registrations")).rows
            .length,
          0,
        );
        await assert.rejects(
          db.query("select checkin_code from public.events"),
          { code: "42501" },
        );
      },
    );

    await t.test("event list reports RSVP and check-in counts", async () => {
      await asUser(walkIn);
      await rsvp(event);
      await db.query(
        "select public.cancel_event_rsvp(id) from public.event_registrations where profile_id=$1",
        [walkIn],
      );
      await asUser(officer);
      await db.query("select public.officer_check_in($1,$2)", [event, member]);
      const { rows } = await db.query<{
        confirmed_count: number;
        cancelled_count: number;
        checkin_count: number;
      }>(
        "select confirmed_count::int, cancelled_count::int, checkin_count::int from public.officer_list_events() where id=$1",
        [event],
      );
      assert.deepEqual(rows[0], {
        confirmed_count: 1,
        cancelled_count: 1,
        checkin_count: 1,
      });
    });

    await t.test(
      "regenerating a code retires the old one immediately",
      async () => {
        await asUser(officer);
        const oldCode = await officerCode(event);
        const { rows } = await db.query<{ code: string }>(
          "select public.officer_regenerate_checkin_code($1) as code",
          [event],
        );
        assert.match(rows[0].code, /^acm-[0-9a-f]{6}$/);
        assert.equal(await officerCode(event), rows[0].code);
        await asUser(walkIn);
        assert.equal(await checkInWith(oldCode), "No event matches that code");
        assert.equal(
          await checkInWith(rows[0].code.toUpperCase()),
          "Checked in to Officer event",
        );
      },
    );

    await t.test(
      "capacity cannot drop below confirmed RSVPs, even for officers",
      async () => {
        const limited = await newEvent(3);
        await asUser(member);
        await rsvp(limited);
        await asUser(walkIn);
        await rsvp(limited);
        await asUser(officer);
        await assert.rejects(
          db.query("update public.events set capacity=1 where id=$1", [
            limited,
          ]),
          {
            code: "PT409",
            message: "Capacity is below the confirmed RSVP count",
          },
        );
        await db.query("update public.events set capacity=2 where id=$1", [
          limited,
        ]);
        await db.query("update public.events set title='Renamed' where id=$1", [
          limited,
        ]);
      },
    );

    await t.test(
      "deleting is only allowed with no RSVPs and no check-ins",
      async () => {
        await asUser(officer);
        await assert.rejects(
          db.query("select public.officer_delete_event($1)", [event]),
          { code: "PT409" },
        );
        await assert.rejects(
          db.query("delete from public.events where id=$1", [event]),
          { code: "42501" },
          "officers cannot bypass the guard with a direct delete",
        );
        // A walk-in check-in alone also blocks deletion.
        const checkInOnly = await newEvent();
        await asUser(officer);
        await db.query("select public.officer_check_in($1,$2)", [
          checkInOnly,
          member,
        ]);
        await assert.rejects(
          db.query("select public.officer_delete_event($1)", [checkInOnly]),
          { code: "PT409" },
        );

        const empty = await newEvent();
        await asUser(officer);
        await db.query("select public.officer_delete_event($1)", [empty]);
        await db.exec("reset role");
        assert.equal(
          (await db.query("select 1 from public.events where id=$1", [empty]))
            .rows.length,
          0,
        );
      },
    );

    await t.test(
      "cancelled events refuse new RSVPs and check-ins but keep tickets",
      async () => {
        const cancelled = await newEvent();
        await asUser(member);
        await rsvp(cancelled);
        await asUser(officer);
        await db.query(
          "update public.events set cancelled_at=now() where id=$1",
          [cancelled],
        );
        const code = await officerCode(cancelled);
        await asUser(walkIn);
        await assert.rejects(rsvp(cancelled), {
          code: "PT409",
          message: "This event was cancelled",
        });
        assert.equal(await checkInWith(code), "This event was cancelled");
        await asUser(officer);
        await assert.rejects(
          db.query("select public.officer_check_in($1,$2)", [
            cancelled,
            walkIn,
          ]),
          { code: "PT409" },
        );
        await asUser(member);
        assert.equal(
          (
            await db.query(
              "select 1 from public.event_registrations where event_id=$1",
              [cancelled],
            )
          ).rows.length,
          1,
          "the member keeps their ticket",
        );
        await db.exec("reset role; set role anon");
        const { rows } = await db.query<{ cancelled_at: string | null }>(
          "select cancelled_at from public.events where id=$1",
          [cancelled],
        );
        assert.ok(rows[0].cancelled_at, "the public can see the cancellation");

        // Restoring reopens RSVPs.
        await asUser(officer);
        await db.query(
          "update public.events set cancelled_at=null where id=$1",
          [cancelled],
        );
        await asUser(walkIn);
        await rsvp(cancelled);
      },
    );
  } finally {
    await db.close();
  }
});
