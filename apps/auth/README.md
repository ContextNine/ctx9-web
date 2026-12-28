# Login app

The app behind `auth.ctx9.com`. People sign in with a passkey, and Publisher and Testimonials trust the identity it issues. It is one Next.js process and one Postgres database, built on `@ctx9/identity`.

Everyone with an account has full access to both apps. There are no tenants, roles or invitations to manage.

## Accounts

There is no sign-up page. An administrator creates a setup link, and the person uses it to create a passkey and save a recovery kit. Someone who has lost their passkeys enters the kit at `/recovery` and goes through the same setup again.

```bash
node src/server/admin.ts list
node src/server/admin.ts add --email person@example.com --name "Full Name"
node src/server/admin.ts reset --email person@example.com
node src/server/admin.ts remove --email person@example.com
```

`add` and `reset` print a link that works once and expires. In production, run the command inside the running container. Delivery's `apps/README.md` has the exact line.

An account can sign in only after its recovery kit is confirmed. Using a kit signs the account out everywhere and replaces the kit.

## Settings

`.env.base` lists every setting. Production values are encrypted in the private Delivery repository, never here. `AUTH_SECRET` also encrypts the token signing keys in the database, so changing it means clearing the `jwks` table.

## Develop and test

```bash
pnpm install && pnpm build
docker run --rm -d --name ctx9-auth-test -p 127.0.0.1:55432:5432 -e POSTGRES_DB=ctx9_auth_test -e POSTGRES_PASSWORD=NOTENV_SENTINEL_PG postgres:18-alpine
pnpm --filter @ctx9/auth-app test:browser
```

The test empties that database, then runs the production build through setup, passkey sign-in, token exchange, sign-out and recovery.

## Release

Run the `Build images` workflow on `master`. It checks, builds, scans and signs `registry.gitlab.com/ctx9/web/auth`. Delivery deploys it.
