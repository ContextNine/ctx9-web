import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { createRemoteJWKSet, customFetch, jwtVerify } from "jose";
import { settings } from "../playwright.config";

const issuer = `${settings.AUTH_ORIGIN}/api/auth`;
const callback = `${settings.PUBLISHER_ORIGIN}/auth/callback`;
const email = "sentinel@ctx9.invalid";

function admin(...args: string[]): string {
  return execFileSync("node", ["src/server/admin.ts", ...args], {
    env: { ...process.env, ...settings },
    encoding: "utf8",
  }).trim();
}

/** Signs in to Publisher the way its server does and returns the verified claims. */
async function signInToPublisher(page: Page, viaPasskey: boolean) {
  const verifier = randomBytes(48).toString("base64url");
  const nonce = randomBytes(16).toString("base64url");
  const authorize = new URL(`${issuer}/oauth2/authorize`);
  authorize.search = new URLSearchParams({
    response_type: "code",
    client_id: "publisher",
    redirect_uri: callback,
    scope: "openid profile email tenant",
    state: "sentinel-state",
    nonce,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    resource: settings.PUBLISHER_ORIGIN,
  }).toString();
  // The callback host does not exist here, so read the code off the request.
  await page.route(`${callback}*`, (route) =>
    route.fulfill({ body: "signed in" }),
  );
  const returned = page.waitForRequest((request) =>
    request.url().startsWith(callback),
  );
  if (viaPasskey) {
    await page.goto(authorize.href);
    await page.getByRole("button", { name: "Continue with passkey" }).click();
    await page.waitForURL(`${callback}*`);
  } else await page.goto(authorize.href).catch(() => undefined);
  const code = new URL((await returned).url()).searchParams.get("code") ?? "";
  const response = await page.request.post(
    `http://127.0.0.1:4510/api/auth/oauth2/token`,
    {
      headers: {
        authorization: `Basic ${Buffer.from(`publisher:${settings.PUBLISHER_OIDC_CLIENT_SECRET}`).toString("base64")}`,
      },
      form: {
        grant_type: "authorization_code",
        code,
        redirect_uri: callback,
        client_id: "publisher",
        code_verifier: verifier,
        resource: settings.PUBLISHER_ORIGIN,
      },
    },
  );
  expect(response.status(), await response.text()).toBe(200);
  const { id_token } = (await response.json()) as { id_token: string };
  const keys = createRemoteJWKSet(new URL(`${issuer}/jwks`), {
    [customFetch]: () => fetch("http://127.0.0.1:4510/api/auth/jwks"),
  });
  const { payload } = await jwtVerify(id_token, keys, {
    issuer,
    audience: "publisher",
  });
  expect(payload.nonce).toBe(nonce);
  return payload;
}

async function finishSetup(page: Page): Promise<string> {
  await page.getByRole("button", { name: "Create passkey" }).click();
  const kit = await page.locator("code").innerText();
  await page.getByLabel("I saved my recovery kit").check();
  await page.getByRole("button", { name: "Finish" }).click();
  await page.waitForURL("**/sign-in");
  return kit;
}

test("a new person sets up an account, signs in and recovers it", async ({
  page,
}) => {
  const client = await page.context().newCDPSession(page);
  await client.send("WebAuthn.enable");
  const authenticator = {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  } as const;
  const first = await client.send(
    "WebAuthn.addVirtualAuthenticator",
    authenticator,
  );
  const blocked: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("Content Security Policy"))
      blocked.push(`${page.url()} ${message.text()}`);
  });

  const link = admin("add", "--email", email, "--name", "Sentinel Person");
  await page.goto(link);
  await expect(page.getByText(`Sentinel Person, ${email}`)).toBeVisible();
  const kit = await finishSetup(page);
  await page.goto(link);
  await expect(
    page.getByRole("heading", { name: "This link has expired" }),
  ).toBeVisible();

  const claims = await signInToPublisher(page, true);
  expect(claims).toMatchObject({
    name: "Sentinel Person",
    email,
    tenant_id: "019c0000-0000-7000-8000-000000000010",
    deployment_id: "019c0000-0000-7000-8000-000000000101",
    capabilities: [
      "publisher.read",
      "publisher.write",
      "testimonials.read",
      "testimonials.write",
    ],
  });
  // The browser session signs in to the next app without another prompt.
  await signInToPublisher(page, false);

  await page.goto("/security");
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await page.getByRole("link", { name: "Sign out" }).click();
  await page.waitForURL("**/sign-in");
  await page.goto("/security");
  await page.waitForURL(/\/sign-in\?return_to=/u);

  await client.send("WebAuthn.removeVirtualAuthenticator", first);
  await client.send("WebAuthn.addVirtualAuthenticator", authenticator);
  await page.goto("/recovery");
  await page.getByLabel("Recovery kit").fill(kit);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL("**/setup");
  const replacement = await finishSetup(page);
  expect(replacement).not.toBe(kit);
  expect((await signInToPublisher(page, true)).sub).toBe(claims.sub);

  await page.goto("/recovery");
  await page.getByLabel("Recovery kit").fill(kit);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("This kit is not valid")).toBeVisible();
  expect(blocked).toEqual([]);
});
