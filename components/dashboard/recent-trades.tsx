// TODO: most recent trades, linking to /trades/[id].
export function RecentTrades() {
  return (
    <div className="rounded-lg border border-border bg-card p-5 text-card-foreground">
      <p className="text-sm text-muted-foreground">Recent trades</p>
      <p className="mt-4 text-sm text-muted-foreground">No trades yet.</p>
    </div>
  );
}
