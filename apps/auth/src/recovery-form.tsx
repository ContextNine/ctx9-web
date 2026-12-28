"use client";

import { Button, Field, InlineStatus, Input } from "@ctx9/ui";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { startRecovery } from "./server/actions";

export function RecoveryForm() {
  const router = useRouter();
  const [failed, submit, pending] = useActionState(
    async (_previous: boolean, form: FormData) => {
      const kit = form.get("kit");
      const opened = typeof kit === "string" && (await startRecovery(kit));
      if (opened) router.push("/setup");
      return !opened;
    },
    false,
  );
  return (
    <form className="stack" action={submit}>
      <Field label="Recovery kit">
        {(id) => (
          <Input
            surface="auth"
            effect="standard"
            id={id}
            name="kit"
            type="password"
            autoComplete="off"
            required
          />
        )}
      </Field>
      <Button surface="auth" type="submit" loading={pending}>
        Continue
      </Button>
      {failed && (
        <InlineStatus tone="danger">
          This kit is not valid or was already used.
        </InlineStatus>
      )}
    </form>
  );
}
