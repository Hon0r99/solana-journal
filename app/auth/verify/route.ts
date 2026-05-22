import { type NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { verifyMagicLink } from "@/lib/auth/magic-link";
import { getSyncJob, getUserByEmail } from "@/lib/db/queries";
import { createSession } from "@/lib/auth/session";
import { syncWallet } from "@/lib/sync/sync-wallet";

// GET /auth/verify?token=... — validate the magic link, create a session, redirect.
export async function GET(req: NextRequest): Promise<Response> {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) {
    return NextResponse.redirect(new URL("/start?error=invalid", req.url));
  }

  const email = await verifyMagicLink(token);
  if (!email) {
    return NextResponse.redirect(new URL("/start?error=expired", req.url));
  }

  const user = await getUserByEmail(email);
  if (!user) {
    return NextResponse.redirect(new URL("/start?error=notfound", req.url));
  }

  await createSession(user.id);

  // Kick off the initial sync in the background on first login (or after a failure).
  const job = await getSyncJob(user.wallet_address);
  if (!job || (job.status !== "completed" && job.status !== "syncing")) {
    const { ctx } = getCloudflareContext();
    ctx.waitUntil(syncWallet(user.id, user.wallet_address).catch(() => {}));
  }

  return NextResponse.redirect(new URL("/dashboard", req.url));
}
