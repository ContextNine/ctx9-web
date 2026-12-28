import { AuthShell, NavigationLink } from "@ctx9/ui";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AddPasskey } from "../../add-passkey";
import { getAuth } from "../../server/authority";
import { homeOrigin } from "../../server/config";

const date = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

export default async function Page() {
  const { authority, pool } = getAuth();
  const session = await authority.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in?return_to=/security");
  const passkeys = await pool.query<{
    id: string;
    name: string | null;
    created_at: Date | null;
    last_used_at: Date | null;
  }>(
    `SELECT id,name,created_at,last_used_at FROM passkey
     WHERE user_id=$1 ORDER BY created_at`,
    [session.user.id],
  );
  return (
    <AuthShell
      title="Your account"
      description={`${session.user.name}, ${session.user.email}`}
      brandHref={homeOrigin}
    >
      <ul className="passkeys" aria-label="Passkeys">
        {passkeys.rows.map((passkey) => (
          <li key={passkey.id}>
            <span>{passkey.name ?? "Passkey"}</span>
            <span>
              {passkey.last_used_at
                ? `Last used ${date.format(passkey.last_used_at)}`
                : passkey.created_at
                  ? `Added ${date.format(passkey.created_at)}`
                  : "Not used yet"}
            </span>
          </li>
        ))}
      </ul>
      <AddPasskey />
      <NavigationLink href="/recovery">Use your recovery kit</NavigationLink>
      <a href="/sign-out">Sign out</a>
    </AuthShell>
  );
}
