import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";

import { COMMITTEES } from "../src/lib/constants";

const migrations = new URL("../supabase/migrations/", import.meta.url);

/** Committee ids allowed by the newest migration that defines agent_create_event. */
async function sqlCommitteeIds() {
  const files = (await readdir(migrations))
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .reverse();
  for (const file of files) {
    const sql = await readFile(new URL(file, migrations), "utf8");
    if (!/function public\.agent_create_event/.test(sql)) continue;
    const list = sql.match(/'committee_id' not in\s*\(([^)]*)\)/);
    assert.ok(
      list,
      `${file} defines agent_create_event without a committee check`,
    );
    return { file, ids: [...list[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) };
  }
  assert.fail("No migration defines agent_create_event");
}

test("agent_create_event accepts exactly the committees in constants.ts", async () => {
  const { file, ids } = await sqlCommitteeIds();
  assert.deepEqual(
    [...ids].sort(),
    COMMITTEES.map((committee) => committee.id).sort(),
    `Committee ids in ${file} and COMMITTEES in src/lib/constants.ts differ. Add a migration that updates agent_create_event.`,
  );
});
