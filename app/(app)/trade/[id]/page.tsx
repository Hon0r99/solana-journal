import type { ReactNode } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getNoteByTradeId,
  getTagsByUser,
  getTagsForNote,
  getTemplatesForUser,
  getTradeById,
  getTradesByUser,
} from "@/lib/db/queries";
import { aggregateRealizedSells } from "@/lib/pnl/aggregator";
import { parseTemplateFields } from "@/lib/notes/fields";
import { parseNoteData } from "@/lib/notes/serialize";
import { defaultTemplateIdForStyle } from "@/lib/notes/system-templates";
import { formatLeg, formatSignedSol, formatSignedUsd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoteForm, type TemplateOption } from "@/components/templates/note-form";

export default async function TradeNotePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ template?: string }>;
}) {
  const { id } = await params;
  const { template: templateParam } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/start");

  const trade = await getTradeById(id, user.id);
  if (!trade) notFound();

  const [note, templateRows, tagRows, allTrades] = await Promise.all([
    getNoteByTradeId(trade.id, user.id),
    getTemplatesForUser(user.id),
    getTagsByUser(user.id),
    getTradesByUser(user.id),
  ]);

  const noteTags = note ? await getTagsForNote(note.id) : [];
  const realized =
    aggregateRealizedSells(allTrades).find(
      (s) => s.signature === trade.transaction_signature,
    ) ?? null;

  const templates: TemplateOption[] = templateRows.map((t) => ({
    id: t.id,
    name: t.name,
    isSystem: t.is_system === 1,
    fields: parseTemplateFields(t.fields),
  }));

  // Existing note's template wins; otherwise honor a launcher's ?template; else style default.
  const paramTemplate = templates.some((t) => t.id === templateParam)
    ? (templateParam ?? null)
    : null;
  const initialTemplateId =
    note?.template_id ?? paramTemplate ?? defaultTemplateIdForStyle(user.trading_style);

  const headerRows: { label: string; value: ReactNode }[] = [
    { label: "When", value: new Date(trade.block_time).toUTCString() },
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
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <Link href="/journal" className="text-sm text-muted-foreground hover:text-foreground">
          ← Back to journal
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Trade reflection</h1>
      </div>

      {/* Header card: the trade facts */}
      <div className="rounded-lg border border-border bg-card text-card-foreground">
        <dl className="divide-y divide-border">
          {headerRows.map((row) => (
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
                <span className="ml-2 text-muted-foreground">
                  {formatSignedSol(realized.pnlSol)}
                </span>
              </dd>
            </div>
          ) : null}
        </dl>
      </div>

      {/* The note — the central artifact */}
      <NoteForm
        tradeId={trade.id}
        templates={templates}
        initialTemplateId={initialTemplateId}
        initialPre={parseNoteData(note?.pre_trade_data ?? "{}")}
        initialPost={parseNoteData(note?.post_trade_data ?? "{}")}
        initialExternalLink={note?.external_link ?? null}
        initialTagIds={noteTags.map((t) => t.id)}
        allTags={tagRows.map((t) => ({ id: t.id, name: t.name }))}
        hasNote={Boolean(note)}
      />

      {/* Raw trade data for the curious / debugging */}
      <details className="rounded-lg border border-border">
        <summary className="cursor-pointer select-none px-5 py-3 text-sm text-muted-foreground">
          View raw trade data
        </summary>
        <div className="space-y-2 border-t border-border px-5 py-4 text-xs">
          <p>
            <a
              href={`https://solscan.io/tx/${trade.transaction_signature}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground"
            >
              View on Solscan ↗
            </a>
          </p>
          <pre className="overflow-x-auto whitespace-pre-wrap break-all text-muted-foreground">
            {trade.raw_data ?? "—"}
          </pre>
        </div>
      </details>
    </div>
  );
}
