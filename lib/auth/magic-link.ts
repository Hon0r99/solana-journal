import { getCloudflareContext } from "@opennextjs/cloudflare";
import { generateToken, hashToken } from "@/lib/crypto";
import { newId } from "@/lib/ids";
import { consumeMagicLink, createMagicLinkRow } from "@/lib/db/queries";

const MAGIC_LINK_TTL_MS = 15 * 60 * 1000; // 15 minutes

// Create a single-use magic link for an email. Stores the keyed hash; returns the
// raw token to embed in the emailed URL.
export async function createMagicLink(email: string): Promise<string> {
  const { env } = getCloudflareContext();
  const token = generateToken();
  const tokenHash = await hashToken(token, env.MAGIC_LINK_SIGNING_SECRET);
  const expiresAt = new Date(Date.now() + MAGIC_LINK_TTL_MS).toISOString();
  await createMagicLinkRow({ id: newId(), email, tokenHash, expiresAt });
  return token;
}

// Validate and consume a magic-link token. Returns the email, or null if the token is
// invalid, expired, or already used.
export async function verifyMagicLink(token: string): Promise<string | null> {
  const { env } = getCloudflareContext();
  const tokenHash = await hashToken(token, env.MAGIC_LINK_SIGNING_SECRET);
  return consumeMagicLink(tokenHash);
}
