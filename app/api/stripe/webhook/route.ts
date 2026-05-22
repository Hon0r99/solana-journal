// POST /api/stripe/webhook — verify the Stripe signature, then update the user's
// subscription. See lib/stripe/webhook.ts.
export async function POST(): Promise<Response> {
  return Response.json({ error: "Not implemented" }, { status: 501 });
}
