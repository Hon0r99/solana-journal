// Onboarding: email + wallet address. Submits to POST /api/auth/magic-link.
// TODO: build the form with react-hook-form + zod and wire up submission.
export default function StartPage() {
  return (
    <div className="mx-auto w-full max-w-md px-6 py-24">
      <h1 className="text-2xl font-semibold tracking-tight">Track your wallet</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Enter your email and Solana wallet address. We&apos;ll email you a magic link
        to sign in — no password needed.
      </p>
      <p className="mt-8 text-sm text-muted-foreground">Onboarding form — coming soon.</p>
    </div>
  );
}
