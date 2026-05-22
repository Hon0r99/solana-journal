"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { startFormSchema, type StartFormValues } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function StartForm() {
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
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
    setSubmitted(true);
  }

  if (submitted) {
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
        {isSubmitting ? "Sending…" : "Email me a sign-in link"}
      </Button>
    </form>
  );
}
