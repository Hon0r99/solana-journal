import { type NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { handleStripeEvent } from "@/lib/stripe/webhook";

// Stripe disabled in beta — re-enable when going live (flip to true). While false, the
// endpoint acknowledges webhooks with 200 (so Stripe doesn't retry) but never mutates
// subscription state. Typed as boolean so the live path below stays type-reachable.
const STRIPE_ENABLED: boolean = false;

// POST /api/stripe/webhook — verify the Stripe signature, then apply the event.
export async function POST(req: NextRequest): Promise<Response> {
  // Stripe disabled in beta — re-enable when going live.
  if (!STRIPE_ENABLED) {
    return NextResponse.json({ received: true, beta: true });
  }

  const { env } = getCloudflareContext();
  const signature = req.headers.get("stripe-signature");
  if (!signature || !env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const body = await req.text();
  const stripe = new Stripe(env.STRIPE_SECRET_KEY ?? "", {
    httpClient: Stripe.createFetchHttpClient(),
  });

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  await handleStripeEvent(event);
  return NextResponse.json({ received: true });
}
