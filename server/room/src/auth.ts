import {
  parseAvatarConfig,
  type AvatarConfig,
} from "../../../src/lib/room/protocol";

export type VerifiedUser = {
  id: string;
  handle: string;
  avatarConfig: AvatarConfig;
};

export type AuthEnv = {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  DEV_ALLOW_ANON?: string;
};

/**
 * Validate a client-supplied token and resolve the player's identity.
 *
 * Production path: the token is a Supabase access token. We ask Supabase
 * itself (`/auth/v1/user`) instead of verifying JWTs locally — one HTTP
 * round-trip per join, works with both legacy HS256 and current asymmetric
 * signing keys, and can never drift from Supabase's own validation. The
 * handle is then read via PostgREST *with the user's own token*, so RLS
 * stays the authority on what they can see.
 *
 * Dev path (DEV_ALLOW_ANON only): "dev:<handle>" tokens let two browser
 * tabs share a room with no Supabase configured. Never enabled in prod.
 */
export async function verifyToken(
  env: AuthEnv,
  token: string | null,
): Promise<VerifiedUser | null> {
  if (!token) return null;

  if (token.startsWith("dev:")) {
    if (env.DEV_ALLOW_ANON !== "true") return null;
    const handle = token
      .slice(4)
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 20);
    if (handle.length < 3) return null;
    return { id: `dev-${handle}`, handle, avatarConfig: {} };
  }

  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;

  const userRes = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      authorization: `Bearer ${token}`,
    },
  });
  if (!userRes.ok) return null;
  const user = (await userRes.json()) as { id?: string };
  if (!user.id) return null;

  const profileRes = await fetch(
    `${env.SUPABASE_URL}/rest/v1/profiles?id=eq.${user.id}&select=handle,avatar_config`,
    {
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        authorization: `Bearer ${token}`,
      },
    },
  );
  if (!profileRes.ok) return null;
  const rows = (await profileRes.json()) as Array<{
    handle?: string;
    avatar_config?: unknown;
  }>;
  const handle = rows[0]?.handle;
  if (!handle) return null;

  return {
    id: user.id,
    handle,
    avatarConfig: parseAvatarConfig(rows[0]?.avatar_config),
  };
}

/**
 * Private rooms: knowing the uuid IS the invite, but the room must exist.
 * Checked through the get_room RPC with the joining user's own token.
 */
export async function privateRoomExists(
  env: AuthEnv,
  token: string,
  roomUuid: string,
): Promise<boolean> {
  if (token.startsWith("dev:")) {
    return env.DEV_ALLOW_ANON === "true";
  }
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return false;

  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/get_room`, {
    method: "POST",
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ p_room_id: roomUuid }),
  });
  if (!res.ok) return false;
  const room = (await res.json()) as { id?: string } | null;
  return room?.id === roomUuid;
}
