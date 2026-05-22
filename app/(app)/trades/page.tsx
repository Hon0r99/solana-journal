import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getTradesByUser } from "@/lib/db/queries";
import { aggregateRealizedSells } from "@/lib/pnl/aggregator";
import { QUOTE_MINTS } from "@/lib/constants";
import { formatLeg, formatSignedUsd } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TradeRow } from "@/lib/db/schema";
import { TradesFilters } from "./trades-filters";

const MAX_ROWS = 300;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function side(t: TradeRow): "Buy" | "Sell" | "Swap" {
  const inQuote = QUOTE_MINTS.has(t.token_in_mint);
  const outQuote = QUOTE_MINTS.has(t.token_out_mint);
  if (inQuote && !outQuote) return "Buy";
  if (!inQuote && outQuote) return "Sell";
  return "Swap";
}

export default async function TradesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/start");

  const params = await searchParams;
  const filters = {
    q: first(params.q).trim(),
    from: first(params.from),
    to: first(params.to),
    pnl: first(params.pnl) || "all",
  };

  const trades = await getTradesByUser(user.id);
  const pnlBySignature = new Map(
    aggregateRealizedSells(trades).map((s) => [s.signature, s.pnlUsd]),
  );

  let rows = trades.map((trade) => ({
    trade,
    pnlUsd: pnlBySignature.get(trade.transaction_signature) ?? null,
  }));

  if (filters.q) {
    const needle = filters.q.toLowerCase();
    rows = rows.filter(({ trade }) =>
      [
        trade.token_in_symbol,
        trade.token_out_symbol,
        trade.token_in_mint,
        trade.token_out_mint,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }
  if (filters.from) rows = rows.filter(({ trade }) => trade.block_time.slice(0, 10) >= filters.from);
  if (filters.to) rows = rows.filter(({ trade }) => trade.block_time.slice(0, 10) <= filters.to);
  if (filters.pnl === "profit") rows = rows.filter((r) => r.pnlUsd != null && r.pnlUsd > 0);
  if (filters.pnl === "loss") rows = rows.filter((r) => r.pnlUsd != null && r.pnlUsd < 0);

  rows.sort((a, b) => b.trade.block_time.localeCompare(a.trade.block_time));
  const visible = rows.slice(0, MAX_ROWS);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Trades</h1>
      <TradesFilters {...filters} />

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No trades match these filters.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-border bg-muted/40 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Date</th>
                <th className="px-4 py-2 font-medium">Type</th>
                <th className="px-4 py-2 font-medium">Swap</th>
                <th className="px-4 py-2 text-right font-medium">Realized P/L</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.map(({ trade, pnlUsd }) => (
                <tr key={trade.id} className="hover:bg-accent/50">
                  <td className="whitespace-nowrap px-4 py-2 text-muted-foreground">
                    {trade.block_time.slice(0, 10)}
                  </td>
                  <td className="px-4 py-2">{side(trade)}</td>
                  <td className="px-4 py-2 tabular-nums">
                    {formatLeg(trade.token_in_symbol, trade.token_in_mint, trade.token_in_amount, trade.token_in_decimals)}
                    {" → "}
                    {formatLeg(trade.token_out_symbol, trade.token_out_mint, trade.token_out_amount, trade.token_out_decimals)}
                  </td>
                  <td
                    className={cn(
                      "px-4 py-2 text-right tabular-nums",
                      pnlUsd != null && pnlUsd > 0 && "text-positive",
                      pnlUsd != null && pnlUsd < 0 && "text-negative",
                    )}
                  >
                    {pnlUsd != null ? formatSignedUsd(pnlUsd) : "—"}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <Link
                      href={`/trades/${trade.id}`}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rows.length > MAX_ROWS ? (
        <p className="text-sm text-muted-foreground">
          Showing the {MAX_ROWS} most recent of {rows.length} matching trades.
        </p>
      ) : null}
    </div>
  );
}
