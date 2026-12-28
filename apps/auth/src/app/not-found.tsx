import { AuthShell, NavigationLink } from "@ctx9/ui";
import { homeOrigin } from "../server/config";

export default function NotFound() {
  return (
    <AuthShell title="Page not found" brandHref={homeOrigin}>
      <NavigationLink href="/sign-in">Sign in</NavigationLink>
    </AuthShell>
  );
}
