// Augments the wrangler-generated `CloudflareEnv` (in cloudflare-env.d.ts) with
// the secrets we set via `.dev.vars` / `wrangler secret put`. These don't appear
// in wrangler.toml, so `pnpm cf-typegen` won't include them — declare them here.
interface CloudflareEnv {
  HELIUS_API_KEY: string;
  RESEND_API_KEY?: string; // Required only when AUTH_MODE === "email" (magic-link via Resend)
  AUTH_MODE?: "manual" | "email"; // beta auth flow; "manual" returns the link in the API response
  STRIPE_WEBHOOK_SECRET: string;
  STRIPE_SECRET_KEY?: string; // Stripe API key (SDK init; webhook verify doesn't use it)
  STRIPE_PAYMENT_LINK_MONTHLY?: string; // Payment Link URL ($10/month subscription)
  STRIPE_PAYMENT_LINK_YEARLY?: string; // Payment Link URL ($99/year subscription)
  STRIPE_PAYMENT_LINK_LIFETIME?: string; // Payment Link URL (optional $149 lifetime)
  MAGIC_LINK_SIGNING_SECRET: string;
  NEXT_PUBLIC_APP_URL: string;
  COINGECKO_API_KEY?: string; // optional demo key for CoinGecko historical prices
  CRON_SECRET?: string; // bearer secret for the daily /api/cron/sync endpoint
}
