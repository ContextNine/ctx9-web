"use client";

import { Button, Checkbox, InlineStatus, Label } from "@ctx9/ui";
import { useState } from "react";
import { passkeyError, registerPasskey } from "./passkeys";
import { finishSetup, issueRecoveryKit } from "./server/actions";

/** Adds a passkey, shows the recovery kit once, then waits until it is saved. */
export function SetupForm({ csrf }: { csrf: string }) {
  const [kit, setKit] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function run(step: () => Promise<void>) {
    setPending(true);
    setError(undefined);
    try {
      await step();
    } catch (failure) {
      setError(passkeyError(failure));
    }
    setPending(false);
  }

  return (
    <div className="stack">
      {kit ? (
        <>
          <p>
            Save this recovery kit somewhere outside CTX9. It is shown once, and
            anyone who has it can take over your account.
          </p>
          <code className="kit">{kit}</code>
          <div className="check">
            <Checkbox
              id="kit-saved"
              checked={saved}
              onCheckedChange={(value) => {
                setSaved(value === true);
              }}
            />
            <Label htmlFor="kit-saved">I saved my recovery kit</Label>
          </div>
          <Button
            surface="auth"
            disabled={!saved}
            loading={pending}
            onClick={() =>
              void run(async () => {
                await finishSetup();
                window.location.assign("/sign-in");
              })
            }
          >
            Finish
          </Button>
        </>
      ) : (
        <Button
          surface="auth"
          loading={pending}
          loadingLabel="Waiting for passkey"
          onClick={() =>
            void run(async () => {
              await registerPasskey({ name: "Passkey", csrf });
              setKit(await issueRecoveryKit());
            })
          }
        >
          Create passkey
        </Button>
      )}
      {error && <InlineStatus tone="danger">{error}</InlineStatus>}
    </div>
  );
}
