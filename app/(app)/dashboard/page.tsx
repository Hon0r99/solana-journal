import { PnlCard } from "@/components/dashboard/pnl-card";
import { WinRateCard } from "@/components/dashboard/win-rate-card";
import { PnlChart } from "@/components/dashboard/pnl-chart";
import { RecentTrades } from "@/components/dashboard/recent-trades";

// TODO: load the current user's aggregated stats; show loading/empty/paywall states.
export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <PnlCard />
        <WinRateCard />
      </div>
      <PnlChart />
      <RecentTrades />
    </div>
  );
}
