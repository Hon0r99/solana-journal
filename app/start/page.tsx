import { StartForm } from "./start-form";

export default function StartPage() {
  return (
    <div className="mx-auto w-full max-w-md px-6 py-24">
      <h1 className="text-2xl font-semibold tracking-tight">Track your wallet</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Enter your email and Solana wallet address. We will email you a magic link to
        sign in — no password needed.
      </p>
      <div className="mt-8">
        <StartForm />
      </div>
    </div>
  );
}
