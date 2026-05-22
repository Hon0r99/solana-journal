import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getSyncJob } from "@/lib/db/queries";
import { syncWallet } from "@/lib/sync/sync-wallet";

const RATE_LIMIT_MS = 60 * 60 * 1000; // max one sync per hour per wallet

// POST /api/sync — trigger a wallet sync for the current user (manual refresh).
export async function POST(): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const job = await getSyncJob(user.wallet_address);
  if (job?.status === "syncing") {
    return NextResponse.json({ error: "Sync already in progress" }, { status: 409 });
  }
  if (
    job?.last_synced_at &&
    Date.now() - new Date(job.last_synced_at).getTime() < RATE_LIMIT_MS
  ) {
    return NextResponse.json(
      { error: "Rate limited. Try again in a bit." },
      { status: 429 },
    );
  }

  try {
    const { inserted } = await syncWallet(user.id, user.wallet_address);
    return NextResponse.json({ ok: true, inserted });
  } catch {
    return NextResponse.json({ error: "Sync failed. Please try again." }, { status: 500 });
  }
}
