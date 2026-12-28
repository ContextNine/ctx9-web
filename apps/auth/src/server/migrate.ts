import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createPool, required, transaction } from "./database.ts";

const directory = join(import.meta.dirname, "../../migrations");
const pool = createPool(required("DATABASE_MIGRATION_URL"), 1);

try {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS schema_migration (
       name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`,
  );
  for (const name of (await readdir(directory)).sort()) {
    const applied = await transaction(pool, async (client) => {
      await client.query("LOCK TABLE schema_migration IN EXCLUSIVE MODE");
      const recorded = await client.query(
        "INSERT INTO schema_migration(name) VALUES($1) ON CONFLICT DO NOTHING",
        [name],
      );
      if (!recorded.rowCount) return false;
      await client.query(await readFile(join(directory, name), "utf8"));
      return true;
    });
    if (applied) console.info(`applied ${name}`);
  }
} finally {
  await pool.end();
}
