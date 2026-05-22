import Link from "next/link";
import type { TradeRow } from "@/lib/db/schema";
import { rawToNumber } from "@/lib/money";
import { formatAmount, shortenAddress } from "@/lib/format";

function leg(symbol: string | null, mint: string, amount: string, decimals: number): string {
  const label = symbol ?? shortenAddress(mint);
  return `${formatAmount(rawToNumber(amount, decimals))} ${label}`;
}

export function RecentTrades({ trades }: { trades: TradeRow[] }) {
  return (
    <div className="rounded-lg border border-border bg-card text-card-foreground">
      <div className="flex items-center justify-between border-b border-border px-5 py-3">
        <p className="text-sm font-medium">Recent trades</p>
        <Link href="/trades" className="text-sm text-muted-foreground hover:text-foreground">
          View all →
        </Link>
      </div>
      {trades.length === 0 ? (
        <p className="px-5 py-6 text-sm text-muted-foreground">No trades yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {trades.map((t) => (
            <li key={t.id}>
              <Link
                href={`/trades/${t.id}`}
                className="flex items-center justify-between px-5 py-3 text-sm hover:bg-accent"
              >
                <span className="tabular-nums">
                  {leg(t.token_in_symbol, t.token_in_mint, t.token_in_amount, t.token_in_decimals)}
                  {"  →  "}
                  {leg(t.token_out_symbol, t.token_out_mint, t.token_out_amount, t.token_out_decimals)}
                </span>
                <span className="text-muted-foreground">{t.block_time.slice(0, 10)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
