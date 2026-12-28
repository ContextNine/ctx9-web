import { AuthShell, NavigationLink } from "@ctx9/ui";
import { RecoveryForm } from "../../recovery-form";
import { homeOrigin } from "../../server/config";

export default function Page() {
  return (
    <AuthShell
      title="Recover your account"
      description="Your recovery kit replaces every passkey and signs you out everywhere."
      brandHref={homeOrigin}
    >
      <RecoveryForm />
      <NavigationLink href="/sign-in">Back to sign in</NavigationLink>
    </AuthShell>
  );
}
