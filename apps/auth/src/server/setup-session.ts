import "server-only";

import { cookies } from "next/headers";
import { setupCookie } from "./authority";
import type { SetupSession } from "./setup";

const csrfCookie = `${setupCookie}-csrf`;

export function setupCookies(session: SetupSession) {
  return [
    { name: setupCookie, value: session.token },
    { name: csrfCookie, value: session.csrf },
  ].map((cookie) => ({
    ...cookie,
    secure: true,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 30 * 60,
  }));
}

export async function readSetupSession(): Promise<SetupSession | undefined> {
  const store = await cookies();
  const token = store.get(setupCookie)?.value;
  const csrf = store.get(csrfCookie)?.value;
  return token && csrf ? { token, csrf } : undefined;
}

export async function clearSetupSession(): Promise<void> {
  const store = await cookies();
  for (const { name } of setupCookies({ token: "", csrf: "" }))
    store.set({ name, value: "", secure: true, path: "/", maxAge: 0 });
}
