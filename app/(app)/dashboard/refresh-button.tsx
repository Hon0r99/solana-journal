"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function RefreshButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    setMessage(null);
    const res = await fetch("/api/sync", { method: "POST" });
    setLoading(false);

    if (res.status === 429) {
      setMessage("You can refresh once per hour.");
      return;
    }
    if (res.status === 409) {
      setMessage("A sync is already running.");
      return;
    }
    if (!res.ok) {
      setMessage("Refresh failed. Try again.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex items-center gap-3">
      {message ? <span className="text-sm text-muted-foreground">{message}</span> : null}
      <Button onClick={refresh} disabled={loading} variant="outline" size="sm">
        {loading ? "Refreshing…" : "Refresh"}
      </Button>
    </div>
  );
}
