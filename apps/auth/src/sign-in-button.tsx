"use client";

import { Button, InlineStatus } from "@ctx9/ui";
import { useState } from "react";
import { authenticatePasskey, passkeyError } from "./passkeys";

export function SignInButton({ homeOrigin }: { homeOrigin: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function signIn() {
    setPending(true);
    setError(undefined);
    try {
      const search = new URLSearchParams(window.location.search);
      const returnTo = search.get("return_to");
      const { redirectUrl } = await authenticatePasskey(
        search.has("sig") ? search.toString() : undefined,
      );
      window.location.assign(
        redirectUrl ?? (returnTo === "/security" ? returnTo : homeOrigin),
      );
    } catch (failure) {
      setError(passkeyError(failure));
      setPending(false);
    }
  }

  return (
    <>
      <Button
        surface="auth"
        loading={pending}
        loadingLabel="Waiting for passkey"
        onClick={() => void signIn()}
      >
        Continue with passkey
      </Button>
      {error && <InlineStatus tone="danger">{error}</InlineStatus>}
    </>
  );
}
