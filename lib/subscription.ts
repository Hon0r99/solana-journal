import type { UserRow } from "@/lib/db/schema";

// Whether a user currently has access to the app (active subscription or unexpired trial).
// A trial whose `trial_ends_at` has passed counts as no-access without flipping the DB row.
export function hasActiveAccess(user: UserRow, now: number = Date.now()): boolean {
  // Beta users have full access without a trial window or subscription.
  if (user.subscription_status === "beta") return true;
  if (user.subscription_status === "active") {
    if (user.subscription_type === "lifetime") return true;
    if (!user.subscription_ends_at) return true;
    return new Date(user.subscription_ends_at).getTime() > now;
  }
  if (user.subscription_status === "trial") {
    return new Date(user.trial_ends_at).getTime() > now;
  }
  return false; // cancelled / expired
}
