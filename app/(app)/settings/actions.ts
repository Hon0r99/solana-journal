"use server";

import { revalidatePath } from "next/cache";
import Stripe from "stripe";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getCurrentUser } from "@/lib/auth/session";
import {
  clearUserTradesAndPositions,
  deleteSyncJob,
  updateUserWallet,
} from "@/lib/db/queries";
import { syncWallet } from "@/lib/sync/sync-wallet";
import { solanaAddressSchema } from "@/lib/validation";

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
