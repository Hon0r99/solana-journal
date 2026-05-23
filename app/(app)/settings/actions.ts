"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import Stripe from "stripe";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getCurrentUser } from "@/lib/auth/session";
import {
  clearUserTradesAndPositions,
  deleteSyncJob,
  setUserTradingStyle,
  updateUserWallet,
} from "@/lib/db/queries";
import { syncWallet } from "@/lib/sync/sync-wallet";
import { solanaAddressSchema } from "@/lib/validation";
import type { TradingStyle } from "@/lib/db/schema";

const styleSchema = z.enum([
  "memecoin_sniper",
  "swing_trader",
  "dca_accumulator",
  "news_trader",
  "mixed",
]);

// Change the user's preferred trading style (used to default the note template).
export async function updateTradingStyle(
  style: string,
): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Unauthorized" };
  const parsed = styleSchema.safeParse(style);
  if (!parsed.success) return { ok: false, error: "Invalid trading style" };
  await setUserTradingStyle(user.id, parsed.data as TradingStyle);
  revalidatePath("/settings");
  return { ok: true };
}

// Update the tracked wallet, wipe stale synced data, and kick off a fresh sync.
export async function updateWallet(
  walletAddress: string,
): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const parsed = solanaAddressSchema.safeParse(walletAddress);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid address" };
  }
  const wallet = parsed.data;
  if (wallet === user.wallet_address) return { ok: true };

  await updateUserWallet(user.id, wallet);
  await clearUserTradesAndPositions(user.id);
  await deleteSyncJob(user.wallet_address);

  const { ctx } = getCloudflareContext();
  ctx.waitUntil(syncWallet(user.id, wallet).catch(() => {}));

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { ok: true };
}

// Create a Stripe billing portal session so the user can manage/cancel their subscription.
export async function openBillingPortal(): Promise<{ url?: string; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };
  if (!user.stripe_customer_id) return { error: "No billing account on file" };

  const { env } = getCloudflareContext();
  if (!env.STRIPE_SECRET_KEY) return { error: "Billing is not configured" };

  const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
    httpClient: Stripe.createFetchHttpClient(),
  });
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const session = await stripe.billingPortal.sessions.create({
    customer: user.stripe_customer_id,
    return_url: `${baseUrl}/settings`,
  });
  return { url: session.url };
}
