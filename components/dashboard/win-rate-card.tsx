// TODO: win rate + total trades count.
export function WinRateCard() {
  return (
    <div className="rounded-lg border border-border bg-card p-5 text-card-foreground">
      <p className="text-sm text-muted-foreground">Win rate</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums">—</p>
    </div>
  );
}
