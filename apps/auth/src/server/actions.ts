"use server";

import { cookies } from "next/headers";
import { getAuth } from "./authority";
import { completeSetup, createRecoveryKit, openRecoveryKit } from "./setup";
import {
  clearSetupSession,
  readSetupSession,
  setupCookies,
} from "./setup-session";

async function requireSession() {
  const session = await readSetupSession();
  if (!session) throw new Error("setup-session-required");
  return session;
}

export async function startRecovery(kit: string): Promise<boolean> {
  const session = await openRecoveryKit(getAuth().pool, kit);
  if (!session) return false;
  const store = await cookies();
  for (const cookie of setupCookies(session)) store.set(cookie);
  return true;
}

export async function issueRecoveryKit(): Promise<string> {
  return createRecoveryKit(getAuth().pool, await requireSession());
}

export async function finishSetup(): Promise<void> {
  await completeSetup(getAuth().pool, await requireSession());
  await clearSetupSession();
}
