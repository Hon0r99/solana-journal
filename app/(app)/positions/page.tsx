import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getPositionsByUser } from "@/lib/db/queries";
import { formatAmount, formatPrice, formatSignedUsd, shortenAddress } from "@/lib/format";
import { cn } from "@/lib/utils";

export default async function PositionsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/start");

  const positions = await getPositionsByUser(user.id);
  const rows = [...positions].sort(
    (a, b) => Number(b.realized_pnl_usd) - Number(a.realized_pnl_usd),
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Positions</h1>

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No positions yet. Sync your wallet from the dashboard.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="border-b border-border bg-muted/40 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Token</th>
                <th className="px-4 py-2 text-right font-medium">Holding</th>
                <th className="px-4 py-2 text-right font-medium">Avg buy price</th>
                <th className="px-4 py-2 text-right font-medium">Realized P/L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((p) => {
                const realized = Number(p.realized_pnl_usd);
                return (
                  <tr key={p.id} className="hover:bg-accent/50">
                    <td className="px-4 py-2 font-medium">
                      {p.token_symbol ?? shortenAddress(p.token_mint)}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {formatAmount(Number(p.current_holding))}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {formatPrice(Number(p.average_buy_price_usd))}
                    </td>
                    <td
                      className={cn(
                        "px-4 py-2 text-right tabular-nums",
                        realized > 0 && "text-positive",
                        realized < 0 && "text-negative",
                      )}
                    >
                      {formatSignedUsd(realized)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Unrealized PnL on current holdings is coming in a later update.
      </p>
    </div>
  );
}
