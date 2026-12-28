# CTX9 web

Shared UI components, browser authentication and the login app for Notenv and CTX9 applications. Source is licensed under Apache-2.0; bundled fonts and adapted third-party code retain their accompanying licenses.

- `@ctx9/ui` owns Impression-aligned light/dark tokens, typed components, and shared style enforcement for internal products.
- `@ctx9/web-auth` owns framework-neutral confidential OIDC BFF protocol behavior.
- `@ctx9/identity` supplies the reusable passkey/OIDC authority with application-owned persistence, enrollment, recovery and membership.
- [`apps/auth`](apps/auth/README.md) is the login app behind `auth.ctx9.com`. It is built as a container image and is not published to npm.

The three packages are published to npm under one version. Production settings for the login app are not kept here; they are encrypted in the private Delivery repository.

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm check
```

Consumers pin exact package versions from public npm. Every application retains its own identity issuer, client, database adapter, audience, host-only cookie, session persistence, and capability policy. The authentication package implements the relying-party protocol; the identity server is `@ctx9/identity`.

Release, CI consumption, upgrade, and rollback are documented in [`docs/package-release.md`](docs/package-release.md).
