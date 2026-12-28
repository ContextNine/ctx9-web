"use client";

import { Button, InlineStatus } from "@ctx9/ui";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { passkeyError, registerPasskey } from "./passkeys";

export function AddPasskey() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function add() {
    setPending(true);
    setError(undefined);
    try {
      await registerPasskey({ name: "Additional passkey" });
      router.refresh();
    } catch (failure) {
      setError(passkeyError(failure));
    }
    setPending(false);
  }

  return (
    <>
      <Button
        surface="auth"
        loading={pending}
        loadingLabel="Waiting for passkey"
        onClick={() => void add()}
      >
        Add a passkey
      </Button>
      {error && <InlineStatus tone="danger">{error}</InlineStatus>}
    </>
  );
}
