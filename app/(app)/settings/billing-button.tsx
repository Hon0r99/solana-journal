"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { openBillingPortal } from "./actions";

export function BillingButton() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function manage() {
    setError(null);
    startTransition(async () => {
      const res = await openBillingPortal();
      if (res.url) {
        window.location.href = res.url;
      } else {
        setError(res.error ?? "Could not open billing");
      }
    });
  }

  return (
    <div className="flex items-center gap-3">
      <Button onClick={manage} disabled={pending} variant="outline" size="sm">
        {pending ? "Opening…" : "Manage billing"}
      </Button>
      {error ? <span className="text-sm text-muted-foreground">{error}</span> : null}
    </div>
  );
}
