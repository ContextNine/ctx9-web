-- Better Auth tables use the column names mapped in @ctx9/identity.
CREATE TABLE "user" (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  email_verified boolean NOT NULL,
  image text,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);
CREATE TABLE account (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  account_id text NOT NULL,
  provider_id text NOT NULL,
  access_token text,
  refresh_token text,
  id_token text,
  access_token_expires_at timestamptz,
  refresh_token_expires_at timestamptz,
  scope text,
  password text,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);
CREATE TABLE session (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);
CREATE TABLE verification (
  id text PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz,
  updated_at timestamptz
);
CREATE TABLE rate_limit (
  id text PRIMARY KEY,
  key text NOT NULL UNIQUE,
  count integer NOT NULL,
  last_request bigint NOT NULL
);
CREATE TABLE jwks (
  id text PRIMARY KEY,
  public_key text NOT NULL,
  private_key text NOT NULL,
  created_at timestamptz NOT NULL,
  expires_at timestamptz,
  alg text,
  crv text
);
CREATE TABLE passkey (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  name text,
  public_key text NOT NULL,
  credential_id text NOT NULL UNIQUE,
  counter integer NOT NULL,
  device_type text NOT NULL,
  backed_up boolean NOT NULL,
  transports text,
  aaguid text,
  created_at timestamptz,
  last_used_at timestamptz
);

CREATE TABLE oauth_client (
  id text PRIMARY KEY,
  client_id text NOT NULL UNIQUE,
  client_discovery_id text,
  client_credentials_scopes jsonb,
  application_type text NOT NULL DEFAULT 'web',
  client_secret text,
  disabled boolean NOT NULL DEFAULT false,
  skip_consent boolean NOT NULL DEFAULT false,
  enable_end_session boolean,
  subject_type text,
  scopes jsonb,
  user_id text,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  name text,
  uri text,
  icon text,
  contacts jsonb,
  tos text,
  policy text,
  software_id text,
  software_version text,
  software_statement text,
  redirect_uris jsonb NOT NULL,
  post_logout_redirect_uris jsonb,
  backchannel_logout_uri text,
  backchannel_logout_session_required boolean,
  token_endpoint_auth_method text,
  jwks text,
  jwks_uri text,
  grant_types jsonb,
  response_types jsonb,
  public boolean,
  type text,
  require_pkce boolean NOT NULL DEFAULT true,
  dpop_bound_access_tokens boolean NOT NULL DEFAULT false,
  reference_id text,
  metadata jsonb
);
CREATE TABLE oauth_resource (
  id text PRIMARY KEY,
  identifier text NOT NULL UNIQUE,
  name text NOT NULL,
  access_token_ttl integer,
  refresh_token_ttl integer,
  signing_algorithm text,
  signing_key_id text,
  allowed_scopes jsonb,
  custom_claims jsonb,
  dpop_bound_access_tokens_required boolean NOT NULL DEFAULT false,
  disabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  policy_version integer NOT NULL,
  metadata jsonb
);
CREATE TABLE oauth_client_resource (
  id text PRIMARY KEY,
  client_id text NOT NULL REFERENCES oauth_client(client_id) ON DELETE CASCADE,
  resource_id text NOT NULL REFERENCES oauth_resource(identifier) ON DELETE CASCADE,
  metadata jsonb,
  created_at timestamptz NOT NULL,
  UNIQUE (client_id, resource_id)
);
CREATE TABLE oauth_refresh_token (
  id text PRIMARY KEY,
  token text NOT NULL UNIQUE,
  client_id text NOT NULL,
  session_id text REFERENCES session(id) ON DELETE SET NULL,
  user_id text REFERENCES "user"(id) ON DELETE CASCADE,
  reference_id text,
  authorization_code_id text,
  resources jsonb,
  requested_user_info_claims jsonb,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL,
  revoked timestamptz,
  rotated_at timestamptz,
  rotation_replay_response text,
  rotation_replay_expires_at timestamptz,
  auth_time timestamptz,
  confirmation jsonb,
  scopes jsonb
);
CREATE TABLE oauth_access_token (
  id text PRIMARY KEY,
  token text NOT NULL UNIQUE,
  client_id text NOT NULL,
  session_id text REFERENCES session(id) ON DELETE SET NULL,
  user_id text REFERENCES "user"(id) ON DELETE CASCADE,
  reference_id text,
  authorization_code_id text,
  resources jsonb,
  requested_user_info_claims jsonb,
  refresh_id text,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL,
  revoked timestamptz,
  confirmation jsonb,
  scopes jsonb
);
CREATE TABLE oauth_consent (
  id text PRIMARY KEY,
  client_id text NOT NULL,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  reference_id text,
  resources jsonb,
  requested_user_info_claims jsonb,
  scopes jsonb NOT NULL,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  UNIQUE (client_id, user_id)
);
CREATE TABLE oauth_client_assertion (
  id text PRIMARY KEY,
  expires_at timestamptz NOT NULL
);

-- An offline kit replaces lost passkeys. Someone has access to the apps once
-- their newest kit is confirmed as saved and has not been used.
CREATE TABLE recovery_kit (
  id uuid PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  identifier text NOT NULL UNIQUE,
  argon2id_verifier text NOT NULL,
  created_at timestamptz NOT NULL,
  confirmed_at timestamptz,
  consumed_at timestamptz
);

-- One attempt to add a passkey and save a kit: a new account, or an existing one
-- whose passkeys were lost.
CREATE TABLE account_setup (
  id uuid PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  token_digest text NOT NULL UNIQUE,
  csrf_digest text,
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  completed_at timestamptz
);

-- Better Auth extends a session on use. Nobody stays signed in past 180 days.
CREATE FUNCTION limit_session_lifetime() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.expires_at := LEAST(NEW.expires_at, NEW.created_at + interval '180 days');
  RETURN NEW;
END;
$$;
CREATE TRIGGER limit_session_lifetime BEFORE INSERT OR UPDATE ON session
  FOR EACH ROW EXECUTE FUNCTION limit_session_lifetime();
