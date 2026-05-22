import type Stripe from "stripe";
import {
  activateSubscription,
  cancelSubscriptionByCustomer,
  updateSubscriptionPeriod,
} from "@/lib/db/queries";
import { sendPaymentConfirmationEmail } from "@/lib/email";

// Fallback paid-through window if checkout.session.completed lacks a period end;
// refined by the customer.subscription.updated event.
const MONTHLY_FALLBACK_MS = 31 * 24 * 60 * 60 * 1000;

function customerId(customer: string | { id: string } | null): string | null {
  if (!customer) return null;
  return typeof customer === "string" ? customer : customer.id;
}

// Apply a verified Stripe event to the user's subscription.
export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      const userId = session.client_reference_id;
      if (!userId) return;

      const type = session.mode === "subscription" ? "monthly" : "lifetime";
      const endsAt =
        type === "monthly"
          ? new Date(Date.now() + MONTHLY_FALLBACK_MS).toISOString()
          : null;

      await activateSubscription(userId, type, customerId(session.customer), endsAt);

      const email = session.customer_details?.email;
      if (email) await sendPaymentConfirmationEmail(email, type).catch(() => {});
      return;
    }

    case "customer.subscription.updated": {
      const sub = event.data.object;
      const id = customerId(sub.customer);
      // `current_period_end` placement varies across Stripe API versions; read it loosely.
      const periodEnd = (sub as { current_period_end?: number }).current_period_end;
      if (id && periodEnd) {
        await updateSubscriptionPeriod(id, new Date(periodEnd * 1000).toISOString());
      }
      return;
    }

    case "customer.subscription.deleted": {
      const id = customerId(event.data.object.customer);
      if (id) await cancelSubscriptionByCustomer(id);
      return;
    }

    default:
      return;
  }
}
