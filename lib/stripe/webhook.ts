// Stripe webhook handling. Verify the signature on every request, then update the
// user's subscription. Events: checkout.session.completed,
// customer.subscription.deleted, customer.subscription.updated.
// See docs/external-apis.md.

// TODO: verify signature and apply the event to the user's subscription.
export async function handleStripeEvent(): Promise<void> {
  throw new Error("Not implemented");
}
