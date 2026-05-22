// TODO: trade detail view with an editable note (PATCH /api/trades/[id]/note).
export default async function TradeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Trade</h1>
      <p className="text-sm text-muted-foreground">
        Detail view for trade <span className="font-mono">{id}</span> — coming soon.
      </p>
    </div>
  );
}
