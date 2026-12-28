import { defineConfig } from "@playwright/test";

/** Runs the production build against an empty Postgres database. */
export const settings = {
  DATABASE_URL:
    process.env.AUTH_TEST_DATABASE_URL ??
    "postgres://postgres:NOTENV_SENTINEL_PG@127.0.0.1:55432/ctx9_auth_test",
  AUTH_SECRET: "NOTENV_SENTINEL_AUTH_SECRET_0000000000000000",
  PUBLISHER_OIDC_CLIENT_SECRET: "NOTENV_SENTINEL_PUBLISHER_0000000000000000",
  TESTIMONIALS_OIDC_CLIENT_SECRET: "NOTENV_SENTINEL_TESTIMONIALS_000000000000",
  AUTH_ORIGIN: "http://auth.localhost:4510",
  PUBLISHER_ORIGIN: "https://publisher.example.test",
  TESTIMONIALS_ORIGIN: "https://testimonials.example.test",
};

export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    baseURL: settings.AUTH_ORIGIN,
    navigationTimeout: 8_000,
    actionTimeout: 5_000,
    ...(process.env.CI ? {} : { channel: "chrome" }),
    trace: "retain-on-failure",
  },
  webServer: {
    command:
      "node tests/reset-database.ts && node src/server/migrate.ts && cp -R .next/static .next/standalone/apps/auth/.next/ && node .next/standalone/apps/auth/server.js",
    url: "http://127.0.0.1:4510/readyz",
    env: {
      ...settings,
      DATABASE_MIGRATION_URL: settings.DATABASE_URL,
      HOSTNAME: "127.0.0.1",
      PORT: "4510",
    },
    reuseExistingServer: false,
  },
});
