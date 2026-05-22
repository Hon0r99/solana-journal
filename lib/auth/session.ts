import { cookies } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { generateToken, hashToken } from "@/lib/crypto";
import { newId } from "@/lib/ids";
import {
  createSessionRow,
  deleteSession,
  getUserBySessionToken,
} from "@/lib/db/queries";
import type { UserRow } from "@/lib/db/schema";

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const SESSION_COOKIE = "stj_session";

// Create a session for a user and set the httpOnly cookie (raw token in the cookie,
// keyed hash in the DB).
export async function createSession(userId: string): Promise<void> {
  const { env } = getCloudflareContext();
  const token = generateToken();
  const tokenHash = await hashToken(token, env.MAGIC_LINK_SIGNING_SECRET);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await createSessionRow({
    id: newId(),
    userId,
    tokenHash,
    expiresAt: expiresAt.toISOString(),
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

// Resolve the current user from the session cookie, or null.
export async function getCurrentUser(): Promise<UserRow | null> {
  const { env } = getCloudflareContext();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const tokenHash = await hashToken(token, env.MAGIC_LINK_SIGNING_SECRET);
  return getUserBySessionToken(tokenHash);
}

// Delete the current session and clear the cookie.
export async function destroySession(): Promise<void> {
  const { env } = getCloudflareContext();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return;
  const tokenHash = await hashToken(token, env.MAGIC_LINK_SIGNING_SECRET);
  await deleteSession(tokenHash);
  cookieStore.delete(SESSION_COOKIE);
}
