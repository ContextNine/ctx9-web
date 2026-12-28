import { createHash, randomBytes, randomUUID } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import type { Pool, PoolClient } from "pg";
import { authOrigin } from "./config.ts";
import { transaction } from "./database.ts";

const setupMinutes = 30;
const kitPattern =
  /^CTX9-RECOVERY-V1\.(rk_[a-f0-9]{16})\.([A-Za-z0-9_-]{43})$/u;

/** Both halves are needed: one cookie alone cannot add a passkey. */
export interface SetupSession {
  token: string;
  csrf: string;
}

interface Setup {
  id: string;
  user_id: string;
  name: string;
  email: string;
  created_at: Date;
}

const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const secret = () => randomBytes(32).toString("base64url");

async function createSetup(
  client: PoolClient,
  userId: string,
  session: { token: string; csrf?: string },
): Promise<void> {
  await client.query(
    "DELETE FROM account_setup WHERE user_id=$1 AND completed_at IS NULL",
    [userId],
  );
  await client.query(
    `INSERT INTO account_setup(id,user_id,token_digest,csrf_digest,created_at,expires_at)
     VALUES($1,$2,$3,$4,now(),now()+make_interval(mins=>$5))`,
    [
      randomUUID(),
      userId,
      digest(session.token),
      session.csrf ? digest(session.csrf) : null,
      setupMinutes,
    ],
  );
}

/** Creates a one-use link for a person who already has a user row. */
export async function createSetupLink(
  client: PoolClient,
  userId: string,
): Promise<string> {
  const token = secret();
  await createSetup(client, userId, { token });
  return `${authOrigin}/setup/start?token=${token}`;
}

/** Exchanges the link for a browser session, so the link cannot be used twice. */
export async function openSetupLink(
  pool: Pool,
  link: string,
): Promise<SetupSession | undefined> {
  const session = { token: secret(), csrf: secret() };
  const opened = await pool.query(
    `UPDATE account_setup SET token_digest=$2,csrf_digest=$3
     WHERE token_digest=$1 AND csrf_digest IS NULL AND completed_at IS NULL AND expires_at>now()`,
    [digest(link), digest(session.token), digest(session.csrf)],
  );
  return opened.rowCount === 1 ? session : undefined;
}

/** Uses up a recovery kit. Every existing passkey and session stops working. */
export async function openRecoveryKit(
  pool: Pool,
  kit: string,
): Promise<SetupSession | undefined> {
  const [, identifier, kitSecret] = kitPattern.exec(kit.trim()) ?? [];
  if (!identifier || !kitSecret) return undefined;
  return transaction(pool, async (client) => {
    const found = await client.query<{
      id: string;
      user_id: string;
      argon2id_verifier: string;
    }>(
      `SELECT id,user_id,argon2id_verifier FROM recovery_kit
       WHERE identifier=$1 AND consumed_at IS NULL FOR UPDATE`,
      [identifier],
    );
    const row = found.rows[0];
    if (!row || !(await verify(row.argon2id_verifier, kitSecret)))
      return undefined;
    await client.query(
      "UPDATE recovery_kit SET consumed_at=now() WHERE id=$1",
      [row.id],
    );
    await client.query("DELETE FROM passkey WHERE user_id=$1", [row.user_id]);
    await client.query("DELETE FROM session WHERE user_id=$1", [row.user_id]);
    const session = { token: secret(), csrf: secret() };
    await createSetup(client, row.user_id, session);
    console.info(
      JSON.stringify({ code: "recovery-kit-used", user_id: row.user_id }),
    );
    return session;
  });
}

export async function findSetup(
  database: Pool | PoolClient,
  session: SetupSession,
): Promise<Setup | undefined> {
  const found = await database.query<Setup>(
    `SELECT setup.id,setup.user_id,setup.created_at,person.name,person.email
     FROM account_setup setup JOIN "user" person ON person.id=setup.user_id
     WHERE setup.token_digest=$1 AND setup.csrf_digest=$2
       AND setup.completed_at IS NULL AND setup.expires_at>now()`,
    [digest(session.token), digest(session.csrf)],
  );
  return found.rows[0];
}

async function lockSetup(
  client: PoolClient,
  session: SetupSession,
): Promise<Setup> {
  const setup = await findSetup(client, session);
  if (!setup) throw new Error("setup-session-required");
  await client.query("SELECT 1 FROM account_setup WHERE id=$1 FOR UPDATE", [
    setup.id,
  ]);
  return setup;
}

/** Issues a kit once a passkey was added during this setup. Shown once. */
export function createRecoveryKit(
  pool: Pool,
  session: SetupSession,
): Promise<string> {
  return transaction(pool, async (client) => {
    const setup = await lockSetup(client, session);
    const added = await client.query(
      "SELECT 1 FROM passkey WHERE user_id=$1 AND created_at>=$2",
      [setup.user_id, setup.created_at],
    );
    if (!added.rowCount) throw new Error("setup-passkey-required");
    const kitSecret = secret();
    const identifier = `rk_${randomBytes(8).toString("hex")}`;
    await client.query(
      `DELETE FROM recovery_kit WHERE user_id=$1 AND confirmed_at IS NULL`,
      [setup.user_id],
    );
    await client.query(
      `INSERT INTO recovery_kit(id,user_id,identifier,argon2id_verifier,created_at)
       VALUES($1,$2,$3,$4,now())`,
      [randomUUID(), setup.user_id, identifier, await hash(kitSecret)],
    );
    return `CTX9-RECOVERY-V1.${identifier}.${kitSecret}`;
  });
}

/** Confirms the saved kit and retires every older kit, passkey and session. */
export function completeSetup(
  pool: Pool,
  session: SetupSession,
): Promise<void> {
  return transaction(pool, async (client) => {
    const setup = await lockSetup(client, session);
    const confirmed = await client.query<{ id: string }>(
      `UPDATE recovery_kit SET confirmed_at=now()
       WHERE user_id=$1 AND confirmed_at IS NULL AND consumed_at IS NULL AND created_at>=$2
       RETURNING id`,
      [setup.user_id, setup.created_at],
    );
    const kit = confirmed.rows[0];
    if (!kit) throw new Error("setup-recovery-kit-required");
    await client.query(
      `UPDATE recovery_kit SET consumed_at=now()
       WHERE user_id=$1 AND id<>$2 AND consumed_at IS NULL`,
      [setup.user_id, kit.id],
    );
    await client.query(
      `DELETE FROM passkey WHERE user_id=$1 AND (created_at IS NULL OR created_at<$2)`,
      [setup.user_id, setup.created_at],
    );
    await client.query("DELETE FROM session WHERE user_id=$1", [setup.user_id]);
    await client.query(
      `UPDATE "user" SET email_verified=true,updated_at=now() WHERE id=$1`,
      [setup.user_id],
    );
    await client.query(
      "UPDATE account_setup SET completed_at=now() WHERE id=$1",
      [setup.id],
    );
    console.info(
      JSON.stringify({
        code: "account-setup-completed",
        user_id: setup.user_id,
      }),
    );
  });
}
