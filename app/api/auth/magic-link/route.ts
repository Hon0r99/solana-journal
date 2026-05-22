import { type NextRequest, NextResponse } from "next/server";
import { startFormSchema } from "@/lib/validation";
import { createUser, getUserByEmail } from "@/lib/db/queries";
import { createMagicLink } from "@/lib/auth/magic-link";
import { sendMagicLinkEmail } from "@/lib/email";
import { newId } from "@/lib/ids";

const TRIAL_MS = 7 * 24 * 60 * 60 * 1000; // 7-day free trial

// POST /api/auth/magic-link — { email, walletAddress }: create a pending user (first
// time) and email a magic link. Always returns ok to avoid leaking which emails exist.
export async function POST(req: NextRequest): Promise<Response> {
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
  await sendMagicLinkEmail(email, `${baseUrl}/auth/verify?token=${token}`);

  return NextResponse.json({ ok: true });
}
