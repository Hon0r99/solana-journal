import { getWalletsToSync } from "@/lib/db/queries";
import { syncWallet } from "./sync-wallet";

// Daily incremental sync across all users. Sequential to stay gentle on the Helius rate
// limit; each wallet re-syncs its recent window (Helius pages are cached, so this is cheap)
// to pick up new trades. Triggered by /api/cron/sync.
export async function syncAllWallets(): Promise<{ synced: number; failed: number }> {
  const wallets = await getWalletsToSync();
  let synced = 0;
  let failed = 0;
  for (const w of wallets) {
    try {
      await syncWallet(w.user_id, w.wallet_address);
      synced++;
    } catch {
      failed++;
    }
  }
  return { synced, failed };
}
