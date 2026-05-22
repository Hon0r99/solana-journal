// Augments the wrangler-generated `CloudflareEnv` (in cloudflare-env.d.ts) with
// the secrets we set via `.dev.vars` / `wrangler secret put`. These don't appear
// in wrangler.toml, so `pnpm cf-typegen` won't include them — declare them here.
interface CloudflareEnv {
  HELIUS_API_KEY: string;
  RESEND_API_KEY: string;
  STRIPE_WEBHOOK_SECRET: string;
  MAGIC_LINK_SIGNING_SECRET: string;
  NEXT_PUBLIC_APP_URL: string;
  COINGECKO_API_KEY?: string; // optional demo key for CoinGecko historical prices
}
