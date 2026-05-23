"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { extendSyncWindow, getSyncJob } from "@/lib/db/queries";
import {
  HISTORY_INITIAL_DAYS,
  HISTORY_MAX_DAYS,
  HISTORY_STEP_DAYS,
} from "@/lib/constants";

// Extend the synced history by one 30-day step (up to the 6-month cap). Rather than syncing
// inline (which would blow the free-plan limits), this grows the window and resets the backfill
// cursor; the (app) layout's BackfillRunner then pages through the new older range. Older pages
// are cached, so re-walking already-synced range is cheap.
export async function loadMoreHistory(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;

  const job = await getSyncJob(user.wallet_address);
  if (job?.status === "syncing") return;

  const current = job?.window_days ?? HISTORY_INITIAL_DAYS;
  if (current >= HISTORY_MAX_DAYS) return;

  const next = Math.min(current + HISTORY_STEP_DAYS, HISTORY_MAX_DAYS);
  await extendSyncWindow(user.wallet_address, next);
  revalidatePath("/journal");
}
