function decodeBase64url(value: string): Uint8Array<ArrayBuffer> {
  const normalized = value
    .replaceAll("-", "+")
    .replaceAll("_", "/")
    .padEnd(Math.ceil(value.length / 4) * 4, "=");
  return Uint8Array.from(atob(normalized), (character) =>
    character.charCodeAt(0),
  );
}

function encodeBase64url(value: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(value)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/u, "");
}

interface CredentialDescriptorJson extends Omit<
  PublicKeyCredentialDescriptor,
  "id"
> {
  id: string;
}

interface CreationOptionsJson extends Omit<
  PublicKeyCredentialCreationOptions,
  "challenge" | "user" | "excludeCredentials"
> {
  challenge: string;
  user: Omit<PublicKeyCredentialUserEntity, "id"> & { id: string };
  excludeCredentials?: CredentialDescriptorJson[];
}

interface RequestOptionsJson extends Omit<
  PublicKeyCredentialRequestOptions,
  "challenge" | "allowCredentials"
> {
  challenge: string;
  allowCredentials?: CredentialDescriptorJson[];
}

/** Adds a passkey to the signed-in account, or to the account being set up when `csrf` is given. */
export async function registerPasskey(input: {
  name: string;
  csrf?: string;
}): Promise<void> {
  const query = new URLSearchParams({ name: input.name });
  if (input.csrf) query.set("context", "enrollment");
  const headers: Record<string, string> = input.csrf
    ? { "x-ctx9-setup-csrf": input.csrf }
    : {};
  const optionsResponse = await fetch(
    `/api/auth/passkey/generate-register-options?${query.toString()}`,
    { credentials: "same-origin", headers },
  );
  if (!optionsResponse.ok) throw new Error("passkey-options-failed");
  const json = (await optionsResponse.json()) as CreationOptionsJson;
  const { excludeCredentials, ...creationOptions } = json;
  const options: PublicKeyCredentialCreationOptions = {
    ...creationOptions,
    challenge: decodeBase64url(json.challenge),
    user: { ...json.user, id: decodeBase64url(json.user.id) },
    ...(excludeCredentials
      ? {
          excludeCredentials: excludeCredentials.map((item) => ({
            ...item,
            id: decodeBase64url(item.id),
          })),
        }
      : {}),
    authenticatorSelection: {
      ...json.authenticatorSelection,
      userVerification: "required",
    },
  };
  const credential = await navigator.credentials.create({ publicKey: options });
  if (
    !(credential instanceof PublicKeyCredential) ||
    !(credential.response instanceof AuthenticatorAttestationResponse)
  ) {
    throw new Error("passkey-registration-invalid");
  }
  const verified = await fetch("/api/auth/passkey/verify-registration", {
    method: "POST",
    credentials: "same-origin",
    headers: { ...headers, "content-type": "application/json" },
    body: JSON.stringify({
      name: input.name,
      response: {
        id: credential.id,
        rawId: encodeBase64url(credential.rawId),
        type: credential.type,
        authenticatorAttachment: credential.authenticatorAttachment,
        response: {
          clientDataJSON: encodeBase64url(credential.response.clientDataJSON),
          attestationObject: encodeBase64url(
            credential.response.attestationObject,
          ),
          transports: credential.response.getTransports(),
        },
      },
    }),
  });
  if (!verified.ok) throw new Error("passkey-registration-failed");
}

/** Follows the server's redirect only back to this origin or the app that asked. */
async function readOAuthContinuation(
  response: Response,
  oauthQuery: string,
): Promise<{ redirectUrl: string }> {
  const body: unknown = await response.json();
  if (
    !body ||
    typeof body !== "object" ||
    !("redirect" in body) ||
    body.redirect !== true ||
    !("url" in body) ||
    typeof body.url !== "string"
  )
    throw new Error("oauth-continuation-invalid");
  const callback = new URLSearchParams(oauthQuery).get("redirect_uri");
  if (!callback) throw new Error("oauth-continuation-invalid");
  const destination = new URL(body.url, window.location.origin);
  if (
    (destination.protocol !== "https:" &&
      destination.origin !== window.location.origin) ||
    destination.username ||
    destination.password ||
    ![window.location.origin, new URL(callback).origin].includes(
      destination.origin,
    )
  )
    throw new Error("oauth-continuation-invalid");
  return { redirectUrl: destination.href };
}

export async function authenticatePasskey(
  oauthQuery?: string,
): Promise<{ redirectUrl?: string }> {
  const optionsResponse = await fetch(
    "/api/auth/passkey/generate-authenticate-options",
    {
      credentials: "same-origin",
    },
  );
  if (!optionsResponse.ok) throw new Error("passkey-options-failed");
  const json = (await optionsResponse.json()) as RequestOptionsJson;
  const { allowCredentials, ...requestOptions } = json;
  const options: PublicKeyCredentialRequestOptions = {
    ...requestOptions,
    challenge: decodeBase64url(json.challenge),
    ...(allowCredentials
      ? {
          allowCredentials: allowCredentials.map((item) => ({
            ...item,
            id: decodeBase64url(item.id),
          })),
        }
      : {}),
    userVerification: "required",
  };
  const credential = await navigator.credentials.get({ publicKey: options });
  if (
    !(credential instanceof PublicKeyCredential) ||
    !(credential.response instanceof AuthenticatorAssertionResponse)
  ) {
    throw new Error("passkey-authentication-invalid");
  }
  const verified = await fetch("/api/auth/passkey/verify-authentication", {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      response: {
        id: credential.id,
        rawId: encodeBase64url(credential.rawId),
        type: credential.type,
        authenticatorAttachment: credential.authenticatorAttachment,
        response: {
          clientDataJSON: encodeBase64url(credential.response.clientDataJSON),
          authenticatorData: encodeBase64url(
            credential.response.authenticatorData,
          ),
          signature: encodeBase64url(credential.response.signature),
          userHandle: credential.response.userHandle
            ? encodeBase64url(credential.response.userHandle)
            : null,
        },
      },
      ...(oauthQuery ? { oauth_query: oauthQuery } : {}),
    }),
  });
  if (!verified.ok) throw new Error("passkey-authentication-failed");
  return oauthQuery ? readOAuthContinuation(verified, oauthQuery) : {};
}

/** Explains a failed passkey prompt without exposing the browser's own error text. */
export function passkeyError(error: unknown): string {
  return error instanceof DOMException && error.name === "NotAllowedError"
    ? "The passkey prompt was closed. Try again when you are ready."
    : "That did not work. Try again.";
}
