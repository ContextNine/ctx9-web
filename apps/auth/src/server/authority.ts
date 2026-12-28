import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { createIdentityAuthority } from "@ctx9/identity";
import { APIError } from "better-auth/api";
import type { Pool } from "pg";
import { authOrigin, clients, workspaceClaims } from "./config";
import { createPool, required, transaction } from "./database";
import { findSetup } from "./setup";

export const setupCookie = "__Host-ctx9-setup";
export const csrfHeader = "x-ctx9-setup-csrf";
const scopes = ["openid", "profile", "email", "tenant"];

function cookieValue(header: string | null, name: string): string | undefined {
  return header
    ?.split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

async function resolveClaims(pool: Pool, userId: string) {
  const found = await pool.query<{
    membership_version: string;
    passkey_count: number;
  }>(
    `SELECT floor(extract(epoch FROM person.updated_at)*1000)::bigint AS membership_version,
       (SELECT count(*)::int FROM passkey WHERE user_id=person.id) AS passkey_count
     FROM "user" person
     WHERE person.id=$1 AND EXISTS(
       SELECT 1 FROM recovery_kit kit WHERE kit.user_id=person.id
         AND kit.confirmed_at IS NOT NULL AND kit.consumed_at IS NULL)`,
    [userId],
  );
  const person = found.rows[0];
  if (!person)
    throw new APIError("FORBIDDEN", { message: "account-setup-incomplete" });
  return {
    ...workspaceClaims,
    membership_version: Number(person.membership_version),
    passkey_count: person.passkey_count,
    recovery_ready: true,
  };
}

function createAuthority() {
  const pool = createPool(required("DATABASE_URL"));
  const authority = createIdentityAuthority({
    database: pool,
    secret: required("AUTH_SECRET"),
    origin: authOrigin,
    name: "CTX9",
    cookieName: "__Host-ctx9-auth",
    clients,
    // Adding a passkey while signed out always goes through account setup.
    recoveryCsrfHeader: csrfHeader,
    enrollmentCsrfHeader: csrfHeader,
    async resolvePasskeyRegistration(_context, cookieHeader, csrf) {
      const token = cookieValue(cookieHeader, setupCookie);
      const setup =
        token && csrf ? await findSetup(pool, { token, csrf }) : undefined;
      if (!setup)
        throw new APIError("UNAUTHORIZED", {
          message: "setup-session-required",
        });
      return { id: setup.user_id, name: setup.name };
    },
    async recordPasskeyAuthentication(credentialId) {
      const used = await pool.query(
        "UPDATE passkey SET last_used_at=now() WHERE credential_id=$1",
        [credentialId],
      );
      if (used.rowCount !== 1) throw new Error("passkey-not-found");
    },
    resolveMembership: (userId) => resolveClaims(pool, userId),
  });
  return { pool, authority };
}

// Next bundles pages and startup code separately, so share one pool per process.
const shared = globalThis as typeof globalThis & {
  ctx9Auth?: ReturnType<typeof createAuthority>;
};

export function getAuth() {
  return (shared.ctx9Auth ??= createAuthority());
}

/** Writes the app registrations and their current secrets at startup. */
export async function registerClients(): Promise<void> {
  await transaction(getAuth().pool, async (database) => {
    for (const { clientId, name, audience, secretName } of clients) {
      const clientSecret = required(secretName);
      if (Buffer.byteLength(clientSecret) < 32)
        throw new Error(`${secretName}-too-short`);
      await database.query(
        `INSERT INTO oauth_client
           (id,client_id,client_secret,skip_consent,enable_end_session,subject_type,scopes,
            created_at,updated_at,name,redirect_uris,token_endpoint_auth_method,grant_types,
            response_types,public,type,require_pkce)
         VALUES($1,$2,$3,true,true,'public',$4::jsonb,now(),now(),$5,$6::jsonb,
            'client_secret_basic','["authorization_code"]','["code"]',false,'web',true)
         ON CONFLICT(client_id) DO UPDATE SET
           client_secret=EXCLUDED.client_secret,scopes=EXCLUDED.scopes,name=EXCLUDED.name,
           redirect_uris=EXCLUDED.redirect_uris,updated_at=now()`,
        [
          randomUUID(),
          clientId,
          createHash("sha256").update(clientSecret).digest("base64url"),
          JSON.stringify(scopes),
          name,
          JSON.stringify([`${audience}/auth/callback`]),
        ],
      );
      await database.query(
        `INSERT INTO oauth_resource(id,identifier,name,allowed_scopes,created_at,updated_at,policy_version)
         VALUES($1,$2,$3,$4::jsonb,now(),now(),1)
         ON CONFLICT(identifier) DO UPDATE SET allowed_scopes=EXCLUDED.allowed_scopes,updated_at=now()`,
        [randomUUID(), audience, name, JSON.stringify(scopes)],
      );
      await database.query(
        `INSERT INTO oauth_client_resource(id,client_id,resource_id,created_at)
         VALUES($1,$2,$3,now()) ON CONFLICT(client_id,resource_id) DO NOTHING`,
        [randomUUID(), clientId, audience],
      );
    }
  });
}
