import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { syncStep } from "@/lib/sync/sync-step";

// POST /api/sync/step — advance the current user's wallet backfill by ONE Helius page.
// The client loops this until { done: true }. Small per-call work keeps it within the
// free-plan 10ms CPU / 50-subrequest limits.
export async function POST(): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const result = await syncStep(user.id, user.wallet_address);
    return NextResponse.json({ ok: true, ...result });
  } catch {
    return NextResponse.json({ error: "Sync step failed" }, { status: 500 });
  }
}
