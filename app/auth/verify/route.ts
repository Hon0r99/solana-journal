import { type NextRequest, NextResponse } from "next/server";
import { verifyMagicLink } from "@/lib/auth/magic-link";
import { getUserByEmail } from "@/lib/db/queries";
import { createSession } from "@/lib/auth/session";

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

  // The initial sync runs as a client-driven chunked backfill once the user is in the app
  // (see BackfillRunner in the (app) layout) — this keeps each request within the free-plan
  // CPU / subrequest limits instead of doing one giant sync here.
  return NextResponse.redirect(new URL("/dashboard", req.url));
}
