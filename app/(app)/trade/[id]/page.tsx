import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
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
import { formatLegParts, formatSignedSol, formatSignedUsd } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NoteForm, type TemplateOption } from "@/components/templates/note-form";

const dateFmt = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const timeFmt = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

export default async function TradeNotePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ template?: string; debug?: string }>;
}) {
  const { id } = await params;
  const { template: templateParam, debug } = await searchParams;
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

  const dt = new Date(trade.block_time);
  const soldLeg = formatLegParts(
    trade.token_in_symbol,
    trade.token_in_mint,
    trade.token_in_amount,
    trade.token_in_decimals,
  );
  const receivedLeg = formatLegParts(
    trade.token_out_symbol,
    trade.token_out_mint,
    trade.token_out_amount,
    trade.token_out_decimals,
  );

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <Link
        href="/journal"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-3")}
      >
        <ArrowLeft className="h-4 w-4" />
        Back to journal
      </Link>

      {/* Narrative summary — what happened, not an accounting table */}
      <Card className="p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <p className="text-body text-foreground">
            {dateFmt.format(dt)}
            <span className="text-muted-foreground"> · </span>
            <span className="font-mono tabular-nums">{timeFmt.format(dt)} UTC</span>
          </p>
          <div className="text-left sm:text-right">
            {realized ? (
              <>
                <p
                  className={cn(
                    "text-h1 tabular-nums sm:text-display",
                    realized.pnlUsd > 0 && "text-positive-strong",
                    realized.pnlUsd < 0 && "text-negative-strong",
                  )}
                >
                  {/* U+2212 minus reads better than a hyphen at hero size (Problem 10). */}
                  {formatSignedUsd(realized.pnlUsd).replace("-", "−")}
                </p>
                <p className="mt-1 text-body-sm tabular-nums text-muted-foreground">
                  {formatSignedSol(realized.pnlSol)}
                </p>
              </>
            ) : (
              <p className="text-body-sm text-muted-foreground">Position opened</p>
            )}
          </div>
        </div>
        <p
          className="mt-6 text-body text-foreground"
          title={`Sold ${soldLeg.exact} for ${receivedLeg.exact} on ${trade.dex}`}
        >
          Sold {soldLeg.compact} for {receivedLeg.compact} on {trade.dex}.
        </p>
      </Card>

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

      {/* Raw trade data — debugging only, not surfaced in normal navigation (?debug=1). */}
      {debug ? (
        <details className="rounded-lg border border-border">
          <summary className="cursor-pointer select-none px-5 py-3 text-body-sm text-muted-foreground">
            View raw trade data
          </summary>
          <div className="space-y-2 border-t border-border px-5 py-4 text-caption">
            <a
              href={`https://solscan.io/tx/${trade.transaction_signature}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand hover:underline"
            >
              View on Solscan ↗
            </a>
            <pre className="overflow-x-auto whitespace-pre-wrap break-all text-muted-foreground">
              {trade.raw_data ?? "(none)"}
            </pre>
          </div>
        </details>
      ) : null}
    </div>
  );
}
