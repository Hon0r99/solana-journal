import type { ReactNode } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getTradeById, getTradesByUser } from "@/lib/db/queries";
import { aggregateRealizedSells } from "@/lib/pnl/aggregator";
import { formatLeg, formatSignedUsd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoteEditor } from "./note-editor";

export default async function TradeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/start");

  const trade = await getTradeById(id, user.id);
  if (!trade) notFound();

  const realized =
    aggregateRealizedSells(await getTradesByUser(user.id)).find(
      (s) => s.signature === trade.transaction_signature,
    ) ?? null;

  const rows: { label: string; value: ReactNode }[] = [
    { label: "Date", value: new Date(trade.block_time).toUTCString() },
    { label: "DEX", value: trade.dex },
    {
      label: "Sold",
      value: formatLeg(
        trade.token_in_symbol,
        trade.token_in_mint,
        trade.token_in_amount,
        trade.token_in_decimals,
      ),
    },
    {
      label: "Received",
      value: formatLeg(
        trade.token_out_symbol,
        trade.token_out_mint,
        trade.token_out_amount,
        trade.token_out_decimals,
      ),
    },
    {
      label: "SOL price at trade",
      value: trade.sol_price_usd_at_time ? `$${trade.sol_price_usd_at_time}` : "—",
    },
  ];

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <Link href="/trades" className="text-sm text-muted-foreground hover:text-foreground">
          ← Back to trades
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Trade</h1>
      </div>

      <div className="rounded-lg border border-border bg-card text-card-foreground">
        <dl className="divide-y divide-border">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-4 px-5 py-3 text-sm">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="text-right tabular-nums">{row.value}</dd>
            </div>
          ))}
          {realized ? (
            <div className="flex justify-between gap-4 px-5 py-3 text-sm">
              <dt className="text-muted-foreground">Realized P/L</dt>
              <dd
                className={cn(
                  "text-right tabular-nums",
                  realized.pnlUsd > 0 && "text-positive",
                  realized.pnlUsd < 0 && "text-negative",
                )}
              >
                {formatSignedUsd(realized.pnlUsd)}
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-4 px-5 py-3 text-sm">
            <dt className="text-muted-foreground">Transaction</dt>
            <dd className="text-right">
              <a
                href={`https://solscan.io/tx/${trade.transaction_signature}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-foreground"
              >
                View on Solscan ↗
              </a>
            </dd>
          </div>
        </dl>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-medium">Note</h2>
        <NoteEditor tradeId={trade.id} initialNote={trade.note} />
      </div>
    </div>
  );
}
