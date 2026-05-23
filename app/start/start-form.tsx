"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { startFormSchema, type StartFormValues } from "@/lib/validation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

// The endpoint returns either a manual link (beta) or confirms an email was sent.
type SubmitResult = { mode: "manual"; link: string } | { mode: "email" };

export function StartForm() {
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<StartFormValues>({ resolver: zodResolver(startFormSchema) });

  async function onSubmit(values: StartFormValues) {
    setServerError(null);
    const res = await fetch("/api/auth/magic-link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    if (!res.ok) {
      setServerError("Something went wrong. Please try again.");
      return;
    }
    const data = (await res.json().catch(() => ({}))) as {
      mode?: "manual" | "email";
      link?: string;
    };
    if (data.mode === "manual" && data.link) {
      setResult({ mode: "manual", link: data.link });
    } else {
      setResult({ mode: "email" });
    }
  }

  async function copyLink() {
    if (result?.mode !== "manual") return;
    try {
      await navigator.clipboard.writeText(result.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be unavailable (e.g. insecure context); the link stays selectable.
    }
  }

  // Beta (manual) mode: show the sign-in link directly instead of emailing it.
  if (result?.mode === "manual") {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-6">
        <p className="font-medium">Your sign-in link is ready</p>
        <p className="mt-2 text-sm text-muted-foreground">
          We&apos;re in beta — sign-in works through this temporary link instead of email.
          It&apos;s valid for 15 minutes.
        </p>
        <p className="mt-4 break-all rounded-md border border-amber-200 bg-background/60 px-3 py-2 font-mono text-xs">
          {result.link}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={copyLink}>
            {copied ? "Copied" : "Copy"}
          </Button>
          <a href={result.link} className={cn(buttonVariants())}>
            Sign in now →
          </a>
        </div>
      </div>
    );
  }

  // Email mode: confirm the link was sent.
  if (result) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-card-foreground">
        <p className="font-medium">Check your email</p>
        <p className="mt-2 text-sm text-muted-foreground">
          We sent you a sign-in link. It expires in 15 minutes.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          {...register("email")}
        />
        {errors.email && (
          <p className="text-sm text-negative">{errors.email.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="walletAddress">Solana wallet address</Label>
        <Input
          id="walletAddress"
          placeholder="Your wallet's public address"
          {...register("walletAddress")}
        />
        {errors.walletAddress && (
          <p className="text-sm text-negative">{errors.walletAddress.message}</p>
        )}
      </div>
      {serverError && <p className="text-sm text-negative">{serverError}</p>}
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Getting your link…" : "Get my sign-in link"}
      </Button>
    </form>
  );
}
