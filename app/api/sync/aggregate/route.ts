import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { aggregateUserPositions } from "@/lib/sync/sync-step";

// POST /api/sync/aggregate — recompute the current user's positions (FIFO) from all trades.
// Called once by the client after a backfill finishes; kept separate so the per-page sync
// steps stay light. Best-effort: positions are a deprioritized view, trades work without them.
export async function POST(): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const result = await aggregateUserPositions(user.id);
    return NextResponse.json({ ok: true, ...result });
  } catch {
    return NextResponse.json({ error: "Aggregate failed" }, { status: 500 });
  }
}
