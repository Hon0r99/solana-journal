"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatSignedUsd } from "@/lib/format";
import { TRADING_STYLES, defaultTemplateIdForStyle } from "@/lib/notes/system-templates";
import type { TradingStyle } from "@/lib/db/schema";
import {
  finishOnboarding,
  getFirstTradeToJournal,
  saveTradingStyle,
  type FirstTrade,
} from "./actions";

type Step = 1 | 2 | 3;

export function OnboardingFlow() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [style, setStyle] = useState<TradingStyle | null>(null);
  const [firstTrade, setFirstTrade] = useState<FirstTrade | null>(null);
  const [busy, setBusy] = useState(false);

  async function continueFromStyle() {
    if (!style || busy) return;
    setBusy(true);
    try {
      await saveTradingStyle(style);
      setFirstTrade(await getFirstTradeToJournal());
      setStep(3);
    } finally {
      setBusy(false);
    }
  }

  async function done(href: string) {
    setBusy(true);
    await finishOnboarding();
    router.push(href);
  }

  return (
    <div className="w-full max-w-lg space-y-8">
      <StepDots step={step} />

      {step === 1 ? (
        <div className="space-y-6 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">
            This isn&apos;t just a tracker. It&apos;s a journal.
          </h1>
          <ul className="space-y-3 text-left text-sm text-muted-foreground">
            <li>• Every trade becomes a note — a thesis before, a lesson after.</li>
            <li>• Find your patterns through reflection, not just a P/L number.</li>
            <li>• Templates per trading style make journaling take 30 seconds.</li>
          </ul>
          <Button onClick={() => setStep(2)} className="w-full">
            Set up my journal →
          </Button>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-6">
          <h1 className="text-center text-2xl font-semibold tracking-tight">
            How do you mostly trade?
          </h1>
          <div className="space-y-2">
            {TRADING_STYLES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setStyle(s.value)}
                className={cn(
                  "w-full rounded-lg border px-4 py-3 text-left transition-colors",
                  style === s.value
                    ? "border-primary bg-accent"
                    : "border-border hover:bg-accent/50",
                )}
              >
                <div className="text-sm font-medium">{s.label}</div>
                <div className="text-xs text-muted-foreground">{s.description}</div>
              </button>
            ))}
          </div>
          <Button onClick={() => void continueFromStyle()} disabled={!style || busy} className="w-full">
            {busy ? "Setting up…" : "Continue →"}
          </Button>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-6 text-center">
          {firstTrade ? (
            <>
              <h1 className="text-2xl font-semibold tracking-tight">Journal your first trade</h1>
              <div className="rounded-lg border border-border bg-card px-5 py-4 text-left">
                <div className="text-sm font-medium">{firstTrade.label}</div>
                <div className="text-sm text-positive tabular-nums">
                  {formatSignedUsd(firstTrade.pnlUsd)} realized
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Your biggest recent win. Journal this one — takes 30 seconds.
                </p>
              </div>
              <div className="space-y-2">
                <Button
                  onClick={() =>
                    void done(
                      `/trade/${firstTrade.id}?template=${defaultTemplateIdForStyle(style)}`,
                    )
                  }
                  disabled={busy}
                  className="w-full"
                >
                  Journal this one →
                </Button>
                <button
                  type="button"
                  onClick={() => void done("/dashboard")}
                  disabled={busy}
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Skip — show me my dashboard
                </button>
              </div>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-semibold tracking-tight">You&apos;re all set</h1>
              <p className="text-sm text-muted-foreground">
                No trades to journal yet — we may still be importing, or this wallet has no
                recent swaps. Your journal is ready when you make your first trade.
              </p>
              <Button onClick={() => void done("/dashboard")} disabled={busy} className="w-full">
                Go to my dashboard →
              </Button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

function StepDots({ step }: { step: Step }) {
  return (
    <div className="flex justify-center gap-2" aria-hidden>
      {[1, 2, 3].map((n) => (
        <span
          key={n}
          className={cn(
            "h-1.5 w-8 rounded-full",
            n <= step ? "bg-primary" : "bg-border",
          )}
        />
      ))}
    </div>
  );
}
