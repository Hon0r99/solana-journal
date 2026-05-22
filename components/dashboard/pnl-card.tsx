// TODO: total realized PnL (USD). Color via text-positive / text-negative.
export function PnlCard() {
  return (
    <div className="rounded-lg border border-border bg-card p-5 text-card-foreground">
      <p className="text-sm text-muted-foreground">Realized PnL</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums">—</p>
    </div>
  );
}
