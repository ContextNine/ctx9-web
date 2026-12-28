import { AuthShell, NavigationLink } from "@ctx9/ui";
import { homeOrigin } from "../../server/config";
import { SignInButton } from "../../sign-in-button";

export default function Page() {
  return (
    <AuthShell title="Sign in" brandHref={homeOrigin}>
      <SignInButton homeOrigin={homeOrigin} />
      <NavigationLink href="/recovery">Lost your passkey?</NavigationLink>
    </AuthShell>
  );
}
