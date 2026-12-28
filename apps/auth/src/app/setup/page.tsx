import { AuthShell, NavigationLink } from "@ctx9/ui";
import { getAuth } from "../../server/authority";
import { homeOrigin } from "../../server/config";
import { findSetup } from "../../server/setup";
import { readSetupSession } from "../../server/setup-session";
import { SetupForm } from "../../setup-form";

export default async function Page() {
  const session = await readSetupSession();
  const setup = session && (await findSetup(getAuth().pool, session));
  if (!setup)
    return (
      <AuthShell
        title="This link has expired"
        description="Setup links work once, for 30 minutes. Ask for a new one."
        brandHref={homeOrigin}
      >
        <NavigationLink href="/sign-in">Back to sign in</NavigationLink>
      </AuthShell>
    );
  return (
    <AuthShell
      title="Set up your account"
      description={`${setup.name}, ${setup.email}`}
      brandHref={homeOrigin}
    >
      <SetupForm csrf={session.csrf} />
    </AuthShell>
  );
}
