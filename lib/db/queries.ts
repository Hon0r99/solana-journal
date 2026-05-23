import { getCloudflareContext } from "@opennextjs/cloudflare";
import { newId } from "@/lib/ids";
import type { PositionInput } from "@/lib/pnl/aggregator";
import type {
  PositionRow,
  SubscriptionType,
  SyncJobRow,
  TagRow,
  TemplateRow,
  TradeNoteRow,
  TradeRow,
  TradingStyle,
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
      // Beta: new users get 'beta' status (full access, no trial countdown / no Stripe).
      // Switch back to 'trial' when leaving beta. trial_ends_at is still set but unused
      // for beta users (see hasActiveAccess).
      `INSERT INTO users (id, email, wallet_address, subscription_status, trial_ends_at)
       VALUES (?, ?, ?, 'beta', ?)`,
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

// Every user's wallet, for the daily incremental sync.
export async function getWalletsToSync(): Promise<
  { user_id: string; wallet_address: string }[]
> {
  const { results } = await getDb()
    .prepare(
      "SELECT id AS user_id, wallet_address FROM users WHERE wallet_address IS NOT NULL",
    )
    .all<{ user_id: string; wallet_address: string }>();
  return results;
}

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
  windowDays: number,
): Promise<void> {
  // window_days only ever grows — a routine recent sync must not shrink a loaded window.
  // cursor is cleared: backfill is done, nothing more to page through.
  await getDb()
    .prepare(
      `UPDATE sync_jobs
       SET status = 'completed', last_signature = ?, last_synced_at = ?,
           window_days = MAX(window_days, ?), cursor = NULL
       WHERE wallet_address = ?`,
    )
    .bind(lastSignature, lastSyncedAt, windowDays, wallet)
    .run();
}

// Mark a backfill in progress and store the pagination cursor for the NEXT page (the `before`
// signature). Upserts so the first step creates the job. cursor = NULL means "start from the top".
export async function advanceSyncJob(wallet: string, cursor: string | null): Promise<void> {
  await getDb()
    .prepare(
      `INSERT INTO sync_jobs (id, wallet_address, status, cursor)
       VALUES (?, ?, 'syncing', ?)
       ON CONFLICT (wallet_address) DO UPDATE SET status = 'syncing', cursor = excluded.cursor`,
    )
    .bind(newId(), wallet, cursor)
    .run();
}

// Grow the synced window and restart the backfill from the top so the client re-pages through
// the new, larger range (older pages are cached, so re-walking is cheap). window_days only grows.
export async function extendSyncWindow(wallet: string, windowDays: number): Promise<void> {
  await getDb()
    .prepare(
      `UPDATE sync_jobs
       SET window_days = MAX(window_days, ?), status = 'pending', cursor = NULL
       WHERE wallet_address = ?`,
    )
    .bind(windowDays, wallet)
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

// Like getTradesByUser but omits the heavy `raw_data` column. FIFO aggregation over all
// trades only needs the swap fields; skipping raw_data keeps CPU/memory within the worker
// budget for large wallets. raw_data is left undefined on the returned rows.
export async function getTradesForAggregation(userId: string): Promise<TradeRow[]> {
  const { results } = await getDb()
    .prepare(
      `SELECT id, user_id, wallet_address, transaction_signature, block_time, dex,
              token_in_mint, token_in_symbol, token_in_amount, token_in_decimals,
              token_out_mint, token_out_symbol, token_out_amount, token_out_decimals,
              sol_price_usd_at_time, note, note_id, template_id, has_note, created_at
       FROM trades WHERE user_id = ? ORDER BY block_time ASC`,
    )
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

// The batch insert sets only the core swap columns; the journal columns
// (note_id/template_id/has_note) default at the DB level until the user writes a note.
export async function insertTradesBatch(
  rows: Omit<TradeRow, "id" | "created_at" | "note_id" | "template_id" | "has_note">[],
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

// Wipe a user's synced data (used when switching wallets, before a fresh sync). Also drops
// the structured notes attached to those trades (and their tag links) — done explicitly
// rather than relying on FK cascades. Tags themselves (user-level) are kept.
export async function clearUserTradesAndPositions(userId: string): Promise<void> {
  const db = getDb();
  await db.batch([
    db
      .prepare(
        `DELETE FROM trade_note_tags
         WHERE note_id IN (SELECT id FROM trade_notes WHERE user_id = ?)`,
      )
      .bind(userId),
    db.prepare("DELETE FROM trade_notes WHERE user_id = ?").bind(userId),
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

// --- onboarding / user preferences ---

export async function setUserTradingStyle(
  userId: string,
  style: TradingStyle,
): Promise<void> {
  await getDb()
    .prepare("UPDATE users SET trading_style = ?, updated_at = ? WHERE id = ?")
    .bind(style, new Date().toISOString(), userId)
    .run();
}

export async function completeOnboarding(userId: string): Promise<void> {
  const now = new Date().toISOString();
  await getDb()
    .prepare(
      "UPDATE users SET onboarding_completed_at = ?, updated_at = ? WHERE id = ?",
    )
    .bind(now, now, userId)
    .run();
}

// --- templates ---

// All templates the user can use: their own + the system ones (system first, then by name).
export async function getTemplatesForUser(userId: string): Promise<TemplateRow[]> {
  const { results } = await getDb()
    .prepare(
      `SELECT * FROM templates WHERE user_id = ? OR is_system = 1
       ORDER BY is_system DESC, name ASC`,
    )
    .bind(userId)
    .all<TemplateRow>();
  return results;
}

// How many of the user's notes use each template (for the /templates list).
export async function getTemplateUsageCounts(
  userId: string,
): Promise<Map<string, number>> {
  const { results } = await getDb()
    .prepare(
      `SELECT template_id, COUNT(*) AS c FROM trade_notes
       WHERE user_id = ? AND template_id IS NOT NULL
       GROUP BY template_id`,
    )
    .bind(userId)
    .all<{ template_id: string; c: number }>();
  return new Map(results.map((r) => [r.template_id, r.c]));
}

// A template visible to the user (system or owned). Used for rendering + edit guards.
export async function getTemplateForUser(
  id: string,
  userId: string,
): Promise<TemplateRow | null> {
  return getDb()
    .prepare("SELECT * FROM templates WHERE id = ? AND (user_id = ? OR is_system = 1)")
    .bind(id, userId)
    .first<TemplateRow>();
}

export interface CreateTemplateInput {
  id: string;
  userId: string;
  name: string;
  tradingStyle: TradingStyle | null;
  fields: string; // JSON
}

export async function createTemplate(input: CreateTemplateInput): Promise<void> {
  await getDb()
    .prepare(
      `INSERT INTO templates (id, user_id, name, trading_style, is_system, fields)
       VALUES (?, ?, ?, ?, 0, ?)`,
    )
    .bind(input.id, input.userId, input.name, input.tradingStyle, input.fields)
    .run();
}

// Update a user-owned template only (system templates are immutable — the WHERE blocks them).
export async function updateTemplate(
  id: string,
  userId: string,
  name: string,
  tradingStyle: TradingStyle | null,
  fields: string,
): Promise<void> {
  await getDb()
    .prepare(
      `UPDATE templates SET name = ?, trading_style = ?, fields = ?, updated_at = ?
       WHERE id = ? AND user_id = ? AND is_system = 0`,
    )
    .bind(name, tradingStyle, fields, new Date().toISOString(), id, userId)
    .run();
}

// Delete a user-owned template; detach it from any notes/trades that referenced it (set
// null) rather than deleting those. System templates can't be deleted (the WHERE blocks it).
export async function deleteTemplate(id: string, userId: string): Promise<void> {
  const db = getDb();
  await db.batch([
    db
      .prepare("UPDATE trade_notes SET template_id = NULL WHERE template_id = ? AND user_id = ?")
      .bind(id, userId),
    db
      .prepare("UPDATE trades SET template_id = NULL WHERE template_id = ? AND user_id = ?")
      .bind(id, userId),
    db
      .prepare("DELETE FROM templates WHERE id = ? AND user_id = ? AND is_system = 0")
      .bind(id, userId),
  ]);
}

// --- trade notes ---

export async function getNoteByTradeId(
  tradeId: string,
  userId: string,
): Promise<TradeNoteRow | null> {
  return getDb()
    .prepare("SELECT * FROM trade_notes WHERE trade_id = ? AND user_id = ?")
    .bind(tradeId, userId)
    .first<TradeNoteRow>();
}

export async function getNotesByUser(userId: string): Promise<TradeNoteRow[]> {
  const { results } = await getDb()
    .prepare("SELECT * FROM trade_notes WHERE user_id = ? ORDER BY created_at ASC")
    .bind(userId)
    .all<TradeNoteRow>();
  return results;
}

export interface UpsertTradeNoteInput {
  userId: string;
  tradeId: string;
  templateId: string | null;
  preTradeData: string; // JSON object keyed by field id
  postTradeData: string; // JSON object keyed by field id
  externalLink: string | null;
  screenshotUrl: string | null;
}

// Insert or update the (single) note for a trade, then sync the denormalized pointers on
// the trade row. Returns the note id. Ownership is enforced via user_id in both writes.
export async function upsertTradeNote(input: UpsertTradeNoteInput): Promise<string> {
  const db = getDb();
  const now = new Date().toISOString();
  const candidateId = newId();
  const row = await db
    .prepare(
      `INSERT INTO trade_notes
         (id, user_id, trade_id, template_id, pre_trade_data, post_trade_data,
          external_link, screenshot_url, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (trade_id) DO UPDATE SET
         template_id = excluded.template_id,
         pre_trade_data = excluded.pre_trade_data,
         post_trade_data = excluded.post_trade_data,
         external_link = excluded.external_link,
         screenshot_url = excluded.screenshot_url,
         updated_at = excluded.updated_at
       RETURNING id`,
    )
    .bind(
      candidateId,
      input.userId,
      input.tradeId,
      input.templateId,
      input.preTradeData,
      input.postTradeData,
      input.externalLink,
      input.screenshotUrl,
      now,
    )
    .first<{ id: string }>();
  const noteId = row?.id ?? candidateId;
  await db
    .prepare(
      "UPDATE trades SET note_id = ?, template_id = ?, has_note = 1 WHERE id = ? AND user_id = ?",
    )
    .bind(noteId, input.templateId, input.tradeId, input.userId)
    .run();
  return noteId;
}

// Delete a trade's note (and its tag links), and clear the trade's denormalized pointers.
export async function deleteTradeNote(tradeId: string, userId: string): Promise<void> {
  const db = getDb();
  await db.batch([
    db
      .prepare(
        `DELETE FROM trade_note_tags
         WHERE note_id IN (SELECT id FROM trade_notes WHERE trade_id = ? AND user_id = ?)`,
      )
      .bind(tradeId, userId),
    db
      .prepare("DELETE FROM trade_notes WHERE trade_id = ? AND user_id = ?")
      .bind(tradeId, userId),
    db
      .prepare("UPDATE trades SET note_id = NULL, has_note = 0 WHERE id = ? AND user_id = ?")
      .bind(tradeId, userId),
  ]);
}

// --- tags ---

export async function getTagsByUser(userId: string): Promise<TagRow[]> {
  const { results } = await getDb()
    .prepare("SELECT * FROM tags WHERE user_id = ? ORDER BY name ASC")
    .bind(userId)
    .all<TagRow>();
  return results;
}

export interface CreateTagInput {
  id: string;
  userId: string;
  name: string;
  color?: string | null;
  isSystemSuggested?: boolean;
}

// Create a tag; no-op if the user already has one with that name (UNIQUE(user_id, name)).
export async function createTag(input: CreateTagInput): Promise<void> {
  await getDb()
    .prepare(
      `INSERT OR IGNORE INTO tags (id, user_id, name, color, is_system_suggested)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .bind(
      input.id,
      input.userId,
      input.name,
      input.color ?? null,
      input.isSystemSuggested ? 1 : 0,
    )
    .run();
}

// Seed the per-user system-suggested tags on onboarding (idempotent).
export async function ensureSystemSuggestedTags(
  userId: string,
  names: readonly string[],
): Promise<void> {
  if (names.length === 0) return;
  const db = getDb();
  const stmt = db.prepare(
    `INSERT OR IGNORE INTO tags (id, user_id, name, is_system_suggested) VALUES (?, ?, ?, 1)`,
  );
  await db.batch(names.map((name) => stmt.bind(newId(), userId, name)));
}

export async function getTagByName(userId: string, name: string): Promise<TagRow | null> {
  return getDb()
    .prepare("SELECT * FROM tags WHERE user_id = ? AND name = ?")
    .bind(userId, name)
    .first<TagRow>();
}

export async function getTagsForNote(noteId: string): Promise<TagRow[]> {
  const { results } = await getDb()
    .prepare(
      `SELECT t.* FROM tags t
       JOIN trade_note_tags tnt ON tnt.tag_id = t.id
       WHERE tnt.note_id = ? ORDER BY t.name ASC`,
    )
    .bind(noteId)
    .all<TagRow>();
  return results;
}

// Replace a note's tag set with exactly the given tag ids (all belonging to the user).
export async function setNoteTags(noteId: string, tagIds: string[]): Promise<void> {
  const db = getDb();
  const statements: D1PreparedStatement[] = [
    db.prepare("DELETE FROM trade_note_tags WHERE note_id = ?").bind(noteId),
  ];
  const insert = db.prepare(
    "INSERT OR IGNORE INTO trade_note_tags (note_id, tag_id) VALUES (?, ?)",
  );
  for (const tagId of tagIds) statements.push(insert.bind(noteId, tagId));
  await db.batch(statements);
}

export interface NoteTagLink {
  note_id: string;
  tag_id: string;
  name: string;
  color: string | null;
}

// All note→tag links for a user (for building per-trade tag chips and tag analytics).
export async function getNoteTagsForUser(userId: string): Promise<NoteTagLink[]> {
  const { results } = await getDb()
    .prepare(
      `SELECT tnt.note_id, t.id AS tag_id, t.name, t.color
       FROM trade_note_tags tnt
       JOIN tags t ON t.id = tnt.tag_id
       WHERE t.user_id = ?`,
    )
    .bind(userId)
    .all<NoteTagLink>();
  return results;
}
