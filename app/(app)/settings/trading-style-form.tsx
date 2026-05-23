"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { TRADING_STYLES } from "@/lib/notes/system-templates";
import type { TradingStyle } from "@/lib/db/schema";
import { updateTradingStyle } from "./actions";

export function TradingStyleForm({ initial }: { initial: TradingStyle | null }) {
  const [style, setStyle] = useState(initial ?? "");
  const [status, setStatus] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="flex flex-wrap items-end gap-3">
      <select
        value={style}
        onChange={(e) => {
          setStyle(e.target.value);
          setStatus(null);
        }}
        className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="">Not set</option>
        {TRADING_STYLES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <Button
        size="sm"
        disabled={pending || !style}
        onClick={() =>
          start(async () => {
            const res = await updateTradingStyle(style);
            setStatus(res.ok ? "Saved" : (res.error ?? "Failed"));
          })
        }
      >
        {pending ? "Saving…" : "Save"}
      </Button>
      {status ? <span className="text-sm text-muted-foreground">{status}</span> : null}
    </div>
  );
}
