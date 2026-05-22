import { getCloudflareContext } from "@opennextjs/cloudflare";
import { newId } from "@/lib/ids";
import type { PositionInput } from "@/lib/pnl/aggregator";
import type {
  PositionRow,
  SubscriptionType,
  SyncJobRow,
  TradeRow,
  UserRow,
} from "./schema";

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

export async function getUserByStripeCustomerId(
  customerId: string,
): Promise<UserRow | null> {
  return getDb()
    .prepare("SELECT * FROM users WHERE stripe_customer_id = ?")
    .bind(customerId)
    .first<UserRow>();
}

// Mark a subscription active (checkout completed). For lifetime, ends_at is null.
export async function activateSubscription(
  userId: string,
  type: SubscriptionType,
  stripeCustomerId: string | null,
  subscriptionEndsAt: string | null,
): Promise<void> {
  await getDb()
    .prepare(
      `UPDATE users
       SET subscription_status = 'active', subscription_type = ?,
           stripe_customer_id = COALESCE(?, stripe_customer_id),
           subscription_ends_at = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(type, stripeCustomerId, subscriptionEndsAt, new Date().toISOString(), userId)
    .run();
}

// Refresh the paid-through date (subscription renewed/updated).
export async function updateSubscriptionPeriod(
  customerId: string,
  subscriptionEndsAt: string,
): Promise<void> {
  await getDb()
    .prepare(
      `UPDATE users SET subscription_status = 'active', subscription_ends_at = ?, updated_at = ?
       WHERE stripe_customer_id = ?`,
    )
    .bind(subscriptionEndsAt, new Date().toISOString(), customerId)
    .run();
}

export async function cancelSubscriptionByCustomer(customerId: string): Promise<void> {
  await getDb()
    .prepare(
      "UPDATE users SET subscription_status = 'cancelled', updated_at = ? WHERE stripe_customer_id = ?",
    )
    .bind(new Date().toISOString(), customerId)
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

// --- sync jobs ---

export async function getSyncJob(wallet: string): Promise<SyncJobRow | null> {
  return getDb()
    .prepare("SELECT * FROM sync_jobs WHERE wallet_address = ?")
    .bind(wallet)
    .first<SyncJobRow>();
}

export async function startSyncJob(wallet: string): Promise<void> {
  await getDb()
    .prepare(
      `INSERT INTO sync_jobs (id, wallet_address, status) VALUES (?, ?, 'syncing')
       ON CONFLICT (wallet_address) DO UPDATE SET status = 'syncing'`,
    )
    .bind(newId(), wallet)
    .run();
}

export async function completeSyncJob(
  wallet: string,
  lastSignature: string | null,
  lastSyncedAt: string,
): Promise<void> {
  await getDb()
    .prepare(
      `UPDATE sync_jobs SET status = 'completed', last_signature = ?, last_synced_at = ?
       WHERE wallet_address = ?`,
    )
    .bind(lastSignature, lastSyncedAt, wallet)
    .run();
}

export async function failSyncJob(wallet: string): Promise<void> {
  await getDb()
    .prepare("UPDATE sync_jobs SET status = 'failed' WHERE wallet_address = ?")
    .bind(wallet)
    .run();
}

// --- trades ---

export async function getTradesByUser(userId: string): Promise<TradeRow[]> {
  const { results } = await getDb()
    .prepare("SELECT * FROM trades WHERE user_id = ? ORDER BY block_time ASC")
    .bind(userId)
    .all<TradeRow>();
  return results;
}

// Insert trades, ignoring ones already stored (unique wallet + signature). Returns the
// number of newly inserted rows.
export async function getTradeById(id: string, userId: string): Promise<TradeRow | null> {
  return getDb()
    .prepare("SELECT * FROM trades WHERE id = ? AND user_id = ?")
    .bind(id, userId)
    .first<TradeRow>();
}

export async function updateTradeNote(
  id: string,
  userId: string,
  note: string | null,
): Promise<void> {
  await getDb()
    .prepare("UPDATE trades SET note = ? WHERE id = ? AND user_id = ?")
    .bind(note, id, userId)
    .run();
}

export async function insertTradesBatch(
  rows: Omit<TradeRow, "id" | "created_at">[],
): Promise<number> {
  if (rows.length === 0) return 0;
  const db = getDb();
  const stmt = db.prepare(
    `INSERT OR IGNORE INTO trades
       (id, user_id, wallet_address, transaction_signature, block_time, dex,
        token_in_mint, token_in_symbol, token_in_amount, token_in_decimals,
        token_out_mint, token_out_symbol, token_out_amount, token_out_decimals,
        sol_price_usd_at_time, raw_data, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const batch = rows.map((r) =>
    stmt.bind(
      newId(),
      r.user_id,
      r.wallet_address,
      r.transaction_signature,
      r.block_time,
      r.dex,
      r.token_in_mint,
      r.token_in_symbol,
      r.token_in_amount,
      r.token_in_decimals,
      r.token_out_mint,
      r.token_out_symbol,
      r.token_out_amount,
      r.token_out_decimals,
      r.sol_price_usd_at_time,
      r.raw_data,
      r.note,
    ),
  );
  const results = await db.batch(batch);
  return results.reduce((sum, res) => sum + (res.meta?.changes ?? 0), 0);
}

// --- positions ---

export async function updateUserWallet(userId: string, wallet: string): Promise<void> {
  await getDb()
    .prepare("UPDATE users SET wallet_address = ?, updated_at = ? WHERE id = ?")
    .bind(wallet, new Date().toISOString(), userId)
    .run();
}

// Wipe a user's synced data (used when switching wallets, before a fresh sync).
export async function clearUserTradesAndPositions(userId: string): Promise<void> {
  const db = getDb();
  await db.batch([
    db.prepare("DELETE FROM trades WHERE user_id = ?").bind(userId),
    db.prepare("DELETE FROM positions WHERE user_id = ?").bind(userId),
  ]);
}

export async function deleteSyncJob(wallet: string): Promise<void> {
  await getDb()
    .prepare("DELETE FROM sync_jobs WHERE wallet_address = ?")
    .bind(wallet)
    .run();
}

export async function getPositionsByUser(userId: string): Promise<PositionRow[]> {
  const { results } = await getDb()
    .prepare("SELECT * FROM positions WHERE user_id = ?")
    .bind(userId)
    .all<PositionRow>();
  return results;
}

// Replace all of a user's positions with a freshly recomputed set (one batch).
export async function replaceUserPositions(
  userId: string,
  positions: PositionInput[],
): Promise<void> {
  const db = getDb();
  const statements: D1PreparedStatement[] = [
    db.prepare("DELETE FROM positions WHERE user_id = ?").bind(userId),
  ];
  const insert = db.prepare(
    `INSERT INTO positions
       (id, user_id, token_mint, token_symbol, total_bought_amount, total_sold_amount,
        current_holding, realized_pnl_usd, realized_pnl_sol, average_buy_price_usd)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const p of positions) {
    statements.push(
      insert.bind(
        newId(),
        userId,
        p.token_mint,
        p.token_symbol,
        String(p.total_bought_amount),
        String(p.total_sold_amount),
        String(p.current_holding),
        String(p.realized_pnl_usd),
        String(p.realized_pnl_sol),
        String(p.average_buy_price_usd),
      ),
    );
  }
  await db.batch(statements);
}

// --- token metadata cache ---

export async function getTokenMetadata(
  mints: string[],
): Promise<Map<string, { symbol: string | null }>> {
  const map = new Map<string, { symbol: string | null }>();
  if (mints.length === 0) return map;
  const placeholders = mints.map(() => "?").join(",");
  const { results } = await getDb()
    .prepare(`SELECT mint, symbol FROM token_metadata WHERE mint IN (${placeholders})`)
    .bind(...mints)
    .all<{ mint: string; symbol: string | null }>();
  for (const row of results) map.set(row.mint, { symbol: row.symbol });
  return map;
}

export interface TokenMetadataRow {
  mint: string;
  symbol: string | null;
  name: string | null;
}

export async function upsertTokenMetadata(rows: TokenMetadataRow[]): Promise<void> {
  if (rows.length === 0) return;
  const db = getDb();
  const stmt = db.prepare(
    `INSERT INTO token_metadata (mint, symbol, name) VALUES (?, ?, ?)
     ON CONFLICT (mint) DO UPDATE SET symbol = excluded.symbol, name = excluded.name`,
  );
  await db.batch(rows.map((r) => stmt.bind(r.mint, r.symbol, r.name)));
}

// --- sol price daily cache ---

export async function getSolPriceDaily(
  date: string,
): Promise<{ price_usd: string } | null> {
  return getDb()
    .prepare("SELECT price_usd FROM sol_price_daily WHERE date = ?")
    .bind(date)
    .first<{ price_usd: string }>();
}

export async function upsertSolPriceDaily(date: string, priceUsd: number): Promise<void> {
  await getDb()
    .prepare(
      `INSERT INTO sol_price_daily (date, price_usd) VALUES (?, ?)
       ON CONFLICT (date) DO UPDATE SET price_usd = excluded.price_usd`,
    )
    .bind(date, String(priceUsd))
    .run();
}
