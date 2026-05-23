import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getSyncJob } from "@/lib/db/queries";
import { refreshRecent } from "@/lib/sync/sync-step";

const RATE_LIMIT_MS = 60 * 60 * 1000; // max one sync per hour per wallet

// POST /api/sync — manual incremental refresh (fetch the freshest page, ingest new trades).
// The initial backfill is handled by the client-driven /api/sync/step loop; this endpoint is
// the "Sync now" action for an already-synced wallet, so it stays a single light request.
export async function POST(): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const job = await getSyncJob(user.wallet_address);
  if (job && job.status !== "completed") {
    // Still backfilling — the client step loop owns this; don't interfere.
    return NextResponse.json({ error: "Initial sync in progress" }, { status: 409 });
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
    const { inserted } = await refreshRecent(user.id, user.wallet_address);
    return NextResponse.json({ ok: true, inserted });
  } catch {
    return NextResponse.json({ error: "Sync failed. Please try again." }, { status: 500 });
  }
}
