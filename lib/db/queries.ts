import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { UserRow } from "./schema";

// Access the D1 binding from within a request scope.
// Always use parameterized queries: db.prepare(sql).bind(...args).
export function getDb(): D1Database {
  return getCloudflareContext().env.DB;
}

// --- users ---

export async function getUserByEmail(email: string): Promise<UserRow | null> {
  return getDb()
    .prepare("SELECT * FROM users WHERE email = ?")
    .bind(email)
    .first<UserRow>();
}

export async function getUserById(id: string): Promise<UserRow | null> {
  return getDb().prepare("SELECT * FROM users WHERE id = ?").bind(id).first<UserRow>();
}

export interface CreateUserInput {
  id: string;
  email: string;
  walletAddress: string;
  trialEndsAt: string;
}

export async function createUser(input: CreateUserInput): Promise<void> {
  await getDb()
    .prepare(
      `INSERT INTO users (id, email, wallet_address, subscription_status, trial_ends_at)
       VALUES (?, ?, ?, 'trial', ?)`,
    )
    .bind(input.id, input.email, input.walletAddress, input.trialEndsAt)
    .run();
}

// --- magic links ---

export interface CreateMagicLinkInput {
  id: string;
  email: string;
  tokenHash: string;
  expiresAt: string;
}

export async function createMagicLinkRow(input: CreateMagicLinkInput): Promise<void> {
  await getDb()
    .prepare("INSERT INTO magic_links (id, email, token, expires_at) VALUES (?, ?, ?, ?)")
    .bind(input.id, input.email, input.tokenHash, input.expiresAt)
    .run();
}

// Atomically consume a valid, unused, unexpired magic link. Returns the email or null.
export async function consumeMagicLink(tokenHash: string): Promise<string | null> {
  const now = new Date().toISOString();
  const row = await getDb()
    .prepare(
      `UPDATE magic_links SET used_at = ?
       WHERE token = ? AND used_at IS NULL AND expires_at > ?
       RETURNING email`,
    )
    .bind(now, tokenHash, now)
    .first<{ email: string }>();
  return row?.email ?? null;
}

// --- sessions ---

export interface CreateSessionInput {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
}

export async function createSessionRow(input: CreateSessionInput): Promise<void> {
  await getDb()
    .prepare("INSERT INTO sessions (id, user_id, token, expires_at) VALUES (?, ?, ?, ?)")
    .bind(input.id, input.userId, input.tokenHash, input.expiresAt)
    .run();
}

export async function getUserBySessionToken(tokenHash: string): Promise<UserRow | null> {
  const now = new Date().toISOString();
  return getDb()
    .prepare(
      `SELECT u.* FROM users u
       JOIN sessions s ON s.user_id = u.id
       WHERE s.token = ? AND s.expires_at > ?`,
    )
    .bind(tokenHash, now)
    .first<UserRow>();
}

export async function deleteSession(tokenHash: string): Promise<void> {
  await getDb().prepare("DELETE FROM sessions WHERE token = ?").bind(tokenHash).run();
}

// --- helius response cache ---

export interface HeliusCacheRow {
  payload: string;
  fetched_at: string;
}

export async function getHeliusCache(
  wallet: string,
  beforeSignature: string,
): Promise<HeliusCacheRow | null> {
  return getDb()
    .prepare(
      `SELECT payload, fetched_at FROM helius_tx_cache
       WHERE wallet_address = ? AND before_signature = ?`,
    )
    .bind(wallet, beforeSignature)
    .first<HeliusCacheRow>();
}

export interface UpsertHeliusCacheInput {
  id: string;
  wallet: string;
  before: string;
  payload: string;
}

export async function upsertHeliusCache(input: UpsertHeliusCacheInput): Promise<void> {
  const fetchedAt = new Date().toISOString();
  await getDb()
    .prepare(
      `INSERT INTO helius_tx_cache (id, wallet_address, before_signature, payload, fetched_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (wallet_address, before_signature)
       DO UPDATE SET payload = excluded.payload, fetched_at = excluded.fetched_at`,
    )
    .bind(input.id, input.wallet, input.before, input.payload, fetchedAt)
    .run();
}
