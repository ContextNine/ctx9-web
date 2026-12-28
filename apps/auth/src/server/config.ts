function origin(name: string, fallback: string): string {
  const parsed = new URL(process.env[name] ?? fallback);
  const local =
    parsed.protocol === "http:" && parsed.hostname.endsWith(".localhost");
  if ((parsed.protocol !== "https:" && !local) || parsed.pathname !== "/")
    throw new Error(`${name}-invalid`);
  return parsed.origin;
}

export const authOrigin = origin("AUTH_ORIGIN", "https://auth.ctx9.com");

/** The apps that sign in here. Adding one needs an entry and its client secret. */
export const clients = [
  {
    clientId: "publisher",
    name: "Publisher",
    audience: origin("PUBLISHER_ORIGIN", "https://publisher.ctx9.com"),
    secretName: "PUBLISHER_OIDC_CLIENT_SECRET",
  },
  {
    clientId: "testimonials",
    name: "Testimonials",
    audience: origin("TESTIMONIALS_ORIGIN", "https://testimonials.ctx9.com"),
    secretName: "TESTIMONIALS_OIDC_CLIENT_SECRET",
  },
] as const;

/** Where someone lands after signing in here directly. */
export const homeOrigin = clients[0].audience;

/**
 * Everyone with an account shares one workspace. App data is keyed by these
 * identifiers, so they never change.
 */
export const workspaceClaims = {
  tenant_id: "019c0000-0000-7000-8000-000000000010",
  tenant_slug: "ctx9",
  deployment_id: "019c0000-0000-7000-8000-000000000101",
  deployment_slug: "primary",
  roles: ["tenant_admin"],
  capabilities: [
    "publisher.read",
    "publisher.write",
    "testimonials.read",
    "testimonials.write",
  ],
};
