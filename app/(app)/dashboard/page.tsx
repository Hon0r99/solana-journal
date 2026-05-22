import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSyncJob, getTradesByUser } from "@/lib/db/queries";
import { StatCard } from "@/components/dashboard/stat-card";
import { PnlChart } from "@/components/dashboard/pnl-chart";
import { RecentTrades } from "@/components/dashboard/recent-trades";
import { formatPct, formatSignedSol, formatSignedUsd, shortenAddress } from "@/lib/format";
import { computeDashboardStats, type BestWorst } from "./stats";
import { RefreshButton } from "./refresh-button";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/start");

  const [trades, syncJob] = await Promise.all([
    getTradesByUser(user.id),
    getSyncJob(user.wallet_address),
  ]);

  if (trades.length === 0) {
    const syncing = syncJob?.status === "syncing" || syncJob?.status === "pending";
    return (
      <Centered>
        <h1 className="text-2xl font-semibold tracking-tight">
          {syncing ? "Importing your trades…" : "No trades yet"}
        </h1>
        <p className="mt-3 max-w-md text-sm text-muted-foreground">
          {syncing
            ? "We're parsing your wallet's swaps. This can take a minute — refresh the page shortly."
            : syncJob?.status === "failed"
              ? "We couldn't sync your wallet. Try refreshing."
              : "We didn't find any SOL- or stablecoin-paired swaps for this wallet yet."}
        </p>
        <div className="mt-6">
          <RefreshButton />
        </div>
      </Centered>
    );
  }

  const stats = computeDashboardStats(trades);
  const recent = [...trades].slice(-8).reverse();

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <RefreshButton />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Realized PnL"
          value={formatSignedUsd(stats.totalRealizedUsd)}
          sub={formatSignedSol(stats.totalRealizedSol)}
          tone={stats.totalRealizedUsd >= 0 ? "positive" : "negative"}
        />
        <StatCard
          label="Win rate"
          value={formatPct(stats.winRate)}
          sub={`${stats.wins}/${stats.sellCount} closed trades`}
        />
        <StatCard label="Total trades" value={String(stats.totalTrades)} sub="swaps tracked" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <BestWorstCard label="Best trade" value={stats.best} />
        <BestWorstCard label="Worst trade" value={stats.worst} />
      </div>

      <PnlChart data={stats.series} />
      <RecentTrades trades={recent} />
    </div>
  );
}

function BestWorstCard({ label, value }: { label: string; value: BestWorst | null }) {
  if (!value) {
    return <StatCard label={label} value="—" />;
  }
  return (
    <StatCard
      label={label}
      value={formatSignedUsd(value.pnlUsd)}
      sub={value.symbol ?? shortenAddress(value.mint)}
      tone={value.pnlUsd >= 0 ? "positive" : "negative"}
    />
  );
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      {children}
    </div>
  );
}
