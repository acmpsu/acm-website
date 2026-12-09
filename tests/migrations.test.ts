import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const folder = new URL("../supabase/migrations/", import.meta.url);

/**
 * Supabase preview branches build a fresh database from supabase/migrations
 * alone, in filename order. A project set up by hand has no migration history,
 * so its first `supabase db push` replays every file over existing tables.
 * Both must work.
 */
test("migrations apply in filename order to an empty database, and again on top", async () => {
  const files = (await readdir(folder))
    .filter((name) => name.endsWith(".sql"))
    .sort();
  assert.match(
    files[0],
    /_base_schema\.sql$/,
    "the base schema must sort first",
  );
  const db = new PGlite();
  try {
    // What a Supabase project provides before any migration runs.
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid; $$;
      grant usage on schema public, auth to anon, authenticated;
      alter default privileges in schema public grant all on tables to anon, authenticated;`);
    for (const pass of [1, 2])
      for (const file of files)
        await db
          .exec(await readFile(new URL(file, folder), "utf8"))
          .catch((error: Error) => {
            throw new Error(`pass ${pass}, ${file}: ${error.message}`);
          });

    // The last definition wins, so later migrations must not be undone by earlier ones on replay.
    await db.exec("set role anon");
    await db.query(
      "select id, description, capacity, cancelled_at from public.events",
    );
    await assert.rejects(db.query("select checkin_code from public.events"), {
      code: "42501",
    });
    await db.exec("reset role");
    const { rows } = await db.query<{ src: string }>(
      "select prosrc as src from pg_proc where proname = 'check_in'",
    );
    assert.match(rows[0].src, /cancelled_at/);
  } finally {
    await db.close();
  }
});
