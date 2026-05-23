"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TRADING_STYLES } from "@/lib/notes/system-templates";
import type { TradingStyle } from "@/lib/db/schema";
import { updateTradingStyle } from "./actions";

export function TradingStyleForm({ initial }: { initial: TradingStyle | null }) {
  const [style, setStyle] = useState(initial ?? "");
  const [pending, start] = useTransition();

  return (
    <div className="flex flex-wrap items-end gap-3">
      <select
        value={style}
        onChange={(e) => setStyle(e.target.value)}
        className="h-10 rounded-md border border-input bg-card px-3 text-body-sm transition-colors focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/20"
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
            if (res.ok) toast.success("Trading style saved");
            else toast.error(res.error ?? "Failed to save");
          })
        }
      >
        {pending ? "Saving…" : "Save"}
      </Button>
    </div>
  );
}
