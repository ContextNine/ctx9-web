import { createPool, required } from "../src/server/database.ts";

const url = required("DATABASE_URL");
if (!new URL(url).pathname.endsWith("_test"))
  throw new Error("test-database-name-unsafe");
const pool = createPool(url, 1);
await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
await pool.end();
