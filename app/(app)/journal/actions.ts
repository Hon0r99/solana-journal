"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getSyncJob } from "@/lib/db/queries";
import { syncWallet } from "@/lib/sync/sync-wallet";
import {
  HISTORY_INITIAL_DAYS,
  HISTORY_MAX_DAYS,
  HISTORY_STEP_DAYS,
} from "@/lib/constants";

// Extend the synced history by one 30-day step (up to the 6-month cap) and re-sync. Run
// in the foreground since it's a deliberate user action; older pages are cached so repeated
// extensions stay cheap. Helius errors are swallowed so the page still revalidates.
export async function loadMoreHistory(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;

  const job = await getSyncJob(user.wallet_address);
  if (job?.status === "syncing") return;

  const current = job?.window_days ?? HISTORY_INITIAL_DAYS;
  if (current >= HISTORY_MAX_DAYS) return;

  const next = Math.min(current + HISTORY_STEP_DAYS, HISTORY_MAX_DAYS);
  try {
    await syncWallet(user.id, user.wallet_address, next);
  } catch {
    // leave the existing data; the UI will just not have grown
  }
  revalidatePath("/journal");
}
