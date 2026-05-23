import { getSyncJob, getWalletsToSync } from "@/lib/db/queries";
import { refreshRecent, syncStep } from "./sync-step";

// Cap wallets processed per cron run so one invocation stays within the free-plan limits
// (10ms CPU / 50 subrequests). The client-driven /api/sync/step loop is the primary path for
// heavy initial backfills; this cron just keeps synced wallets fresh and nudges stalled ones.
const MAX_WALLETS_PER_RUN = 20;

// Daily incremental sync across all users. For each wallet: refresh recent trades if its
// backfill is complete, otherwise advance the backfill by one page. Sequential and bounded
// to stay gentle on Helius and within Worker limits. Triggered by /api/cron/sync.
export async function syncAllWallets(): Promise<{ synced: number; failed: number }> {
  const wallets = (await getWalletsToSync()).slice(0, MAX_WALLETS_PER_RUN);
  let synced = 0;
  let failed = 0;
  for (const w of wallets) {
    try {
      const job = await getSyncJob(w.wallet_address);
      if (job?.status === "completed") {
        await refreshRecent(w.user_id, w.wallet_address);
      } else {
        await syncStep(w.user_id, w.wallet_address);
      }
      synced++;
    } catch {
      failed++;
    }
  }
  return { synced, failed };
}
