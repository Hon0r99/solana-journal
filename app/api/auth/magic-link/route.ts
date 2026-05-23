import { type NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { startFormSchema } from "@/lib/validation";
import { createUser, getUserByEmail } from "@/lib/db/queries";
import { createMagicLink } from "@/lib/auth/magic-link";
import { sendMagicLinkEmail } from "@/lib/email";
import { newId } from "@/lib/ids";

const TRIAL_MS = 7 * 24 * 60 * 60 * 1000; // 7-day free trial

// POST /api/auth/magic-link — { email, walletAddress }: create a pending user (first time)
// and issue a 15-minute magic link. Behavior depends on AUTH_MODE:
//   "manual" (beta default): return the link in the response, do NOT send email (Resend
//     not required). The /start UI shows the link with a copy / "Sign in now" action.
//   "email": send the link via Resend (production behavior).
// Always returns ok to avoid leaking which emails exist.
export async function POST(req: NextRequest): Promise<Response> {
  const { env } = getCloudflareContext();
  const body = await req.json().catch(() => null);
  const parsed = startFormSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { email, walletAddress } = parsed.data;
  const existing = await getUserByEmail(email);
  if (!existing) {
    const trialEndsAt = new Date(Date.now() + TRIAL_MS).toISOString();
    await createUser({ id: newId(), email, walletAddress, trialEndsAt });
  }

  const token = await createMagicLink(email);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin;
  const link = `${baseUrl}/auth/verify?token=${token}`;

  // Default to "manual" for beta; only an explicit "email" triggers Resend.
  const mode = env.AUTH_MODE === "email" ? "email" : "manual";
  if (mode === "email") {
    await sendMagicLinkEmail(email, link);
    return NextResponse.json({ ok: true, mode: "email" });
  }

  // Manual mode: hand the link back to the client; no email sent.
  return NextResponse.json({ ok: true, mode: "manual", link });
}
