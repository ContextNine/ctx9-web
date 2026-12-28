import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import { createPool, required, transaction } from "./database.ts";
import { createSetupLink } from "./setup.ts";

/**
 * Manages who has an account.
 *
 *   list
 *   add --email EMAIL --name NAME   prints a setup link valid for 30 minutes
 *   reset --email EMAIL             prints a link that replaces their passkeys
 *   remove --email EMAIL            deletes the account
 */
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { email: { type: "string" }, name: { type: "string" } },
});

function readEmail(): string {
  const email = values.email?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email))
    throw new Error("--email is required");
  return email;
}

const pool = createPool(required("DATABASE_URL"), 1);

try {
  switch (positionals[0]) {
    case "list": {
      const people = await pool.query(
        `SELECT name,email,
           (SELECT count(*)::int FROM passkey WHERE user_id=person.id) AS passkeys,
           (SELECT max(last_used_at) FROM passkey WHERE user_id=person.id) AS last_sign_in,
           EXISTS(SELECT 1 FROM recovery_kit WHERE user_id=person.id
             AND confirmed_at IS NOT NULL AND consumed_at IS NULL) AS has_access
         FROM "user" person ORDER BY email`,
      );
      console.table(people.rows);
      break;
    }
    case "add": {
      const email = readEmail();
      const name = values.name?.trim();
      if (!name) throw new Error("--name is required");
      const link = await transaction(pool, async (client) => {
        const id = randomUUID();
        await client.query(
          `INSERT INTO "user"(id,name,email,email_verified,created_at,updated_at)
           VALUES($1,$2,$3,false,now(),now())`,
          [id, name, email],
        );
        return createSetupLink(client, id);
      });
      console.info(link);
      break;
    }
    case "reset": {
      const link = await transaction(pool, async (client) => {
        const person = await client.query<{ id: string }>(
          `SELECT id FROM "user" WHERE email=$1`,
          [readEmail()],
        );
        if (!person.rows[0]) throw new Error("account-not-found");
        return createSetupLink(client, person.rows[0].id);
      });
      console.info(link);
      break;
    }
    case "remove": {
      const removed = await pool.query(`DELETE FROM "user" WHERE email=$1`, [
        readEmail(),
      ]);
      if (!removed.rowCount) throw new Error("account-not-found");
      break;
    }
    default:
      throw new Error("usage: admin list|add|reset|remove");
  }
} finally {
  await pool.end();
}
