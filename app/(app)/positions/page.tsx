import { redirect } from "next/navigation";
import { Wallet } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getPositionsByUser } from "@/lib/db/queries";
import { formatAmount, formatPrice, formatSignedUsd, shortenAddress } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import type { PositionRow } from "@/lib/db/schema";

// A deprioritized utility view (not a journal feature — reached from Settings). Grouped and
// filtered so it isn't a flat 50-row table mostly full of $0.00 (Fix 2.5).
const tokenName = (p: PositionRow) => p.token_symbol ?? shortenAddress(p.token_mint);
const holdingValue = (p: PositionRow) =>
  Number(p.current_holding) * Number(p.average_buy_price_usd);

export default async function PositionsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/start");

  const positions = await getPositionsByUser(user.id);
  const active = positions
    .filter((p) => Number(p.current_holding) > 0)
    .sort((a, b) => holdingValue(b) - holdingValue(a));
  const closed = positions
    .filter((p) => Number(p.current_holding) <= 0 && Number(p.realized_pnl_usd) !== 0)
    .sort((a, b) => Math.abs(Number(b.realized_pnl_usd)) - Math.abs(Number(a.realized_pnl_usd)));
  const closedFlat = positions.filter(
    (p) => Number(p.current_holding) <= 0 && Number(p.realized_pnl_usd) === 0,
  );

  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-h1">Positions</h1>
          <Badge variant="warning" title="Limited data accuracy on token-to-token swaps.">
            alpha
          </Badge>
        </div>
        <p className="mt-2 max-w-prose text-body-sm text-muted-foreground">
          Active holdings and realized P/L by token. Unrealized P/L is coming in a later update.
        </p>
      </div>

      {positions.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No positions yet"
          description="Positions appear here once your wallet syncs from the dashboard."
        />
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <SectionTitle title="Active positions" count={active.length} />
            {active.length > 0 ? (
              <PositionsTable
                head={["Token", "Holding", "Avg buy price", "Realized P/L"]}
                rows={active.map((p) => ({
                  id: p.id,
                  token: tokenName(p),
                  cells: [
                    formatAmount(Number(p.current_holding)),
                    formatPrice(Number(p.average_buy_price_usd)),
                  ],
                  pnl: Number(p.realized_pnl_usd),
                }))}
              />
            ) : (
              <p className="text-body-sm text-muted-foreground">No active token holdings.</p>
            )}
          </section>

          {closed.length > 0 ? (
            <section className="space-y-3">
              <SectionTitle title="Closed positions with realized P/L" count={closed.length} />
              <PositionsTable
                head={["Token", "Realized P/L"]}
                rows={closed.map((p) => ({
                  id: p.id,
                  token: tokenName(p),
                  cells: [],
                  pnl: Number(p.realized_pnl_usd),
                }))}
              />
            </section>
          ) : null}

          {closedFlat.length > 0 ? (
            <details className="rounded-lg border border-border bg-card">
              <summary className="cursor-pointer select-none px-4 py-3 text-body-sm text-muted-foreground">
                Closed positions with no P/L ({closedFlat.length})
              </summary>
              <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border px-4 py-3 text-caption text-muted-foreground">
                {closedFlat.map((p) => (
                  <span key={p.id}>{tokenName(p)}</span>
                ))}
              </div>
            </details>
          ) : null}
        </div>
      )}
    </div>
  );
}

function SectionTitle({ title, count }: { title: string; count: number }) {
  return (
    <div className="flex items-baseline gap-2">
      <h2 className="text-h3 text-foreground">{title}</h2>
      <span className="text-caption tabular-nums text-muted-foreground">{count}</span>
    </div>
  );
}

interface PositionTableRow {
  id: string;
  token: string;
  cells: string[];
  pnl: number;
}

function PositionsTable({ head, rows }: { head: string[]; rows: PositionTableRow[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="w-full text-body-sm">
        <thead className="border-b border-border bg-muted/40 text-left text-caption text-muted-foreground">
          <tr>
            {head.map((h, i) => (
              <th key={h} className={cn("px-4 py-2.5 font-medium", i > 0 && "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => (
            <tr key={r.id} className="transition-colors hover:bg-accent/40">
              <td className="px-4 py-2.5 font-medium">{r.token}</td>
              {r.cells.map((c, i) => (
                <td key={`${r.id}-c${i}`} className="px-4 py-2.5 text-right tabular-nums">
                  {c}
                </td>
              ))}
              <td
                className={cn(
                  "px-4 py-2.5 text-right tabular-nums",
                  r.pnl > 0 && "text-positive",
                  r.pnl < 0 && "text-negative",
                )}
              >
                {formatSignedUsd(r.pnl)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
