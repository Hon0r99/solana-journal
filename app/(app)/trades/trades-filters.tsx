import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface TradeFilters {
  q: string;
  from: string;
  to: string;
  pnl: string; // "all" | "profit" | "loss"
}

// Plain GET form — filtering happens server-side via URL search params (no JS needed).
export function TradesFilters({ q, from, to, pnl }: TradeFilters) {
  return (
    <form
      action="/trades"
      method="get"
      className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card p-4"
    >
      <div className="space-y-1">
        <Label htmlFor="q">Token</Label>
        <Input id="q" name="q" defaultValue={q} placeholder="Symbol or mint" className="w-44" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="from">From</Label>
        <Input id="from" name="from" type="date" defaultValue={from} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="to">To</Label>
        <Input id="to" name="to" type="date" defaultValue={to} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="pnl">P/L</Label>
        <select
          id="pnl"
          name="pnl"
          defaultValue={pnl || "all"}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="all">All</option>
          <option value="profit">Profit</option>
          <option value="loss">Loss</option>
        </select>
      </div>
      <Button type="submit">Apply</Button>
      <Link
        href="/trades"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        Clear
      </Link>
    </form>
  );
}
