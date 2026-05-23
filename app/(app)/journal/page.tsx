import Link from "next/link";
import { redirect } from "next/navigation";
import { Filter, Inbox, NotebookPen, X } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getNoteTagsForUser,
  getNotesByUser,
  getSyncJob,
  getTagsByUser,
  getTemplatesForUser,
  getTradesByUser,
} from "@/lib/db/queries";
import { HISTORY_MAX_DAYS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { DayHeader } from "@/components/journal/day-header";
import { TradeRow } from "@/components/journal/trade-row";
import { FilterBar } from "@/components/journal/filter-bar";
import { buildJournal, type JournalDay, type JournalFilters } from "./journal-data";
import { loadMoreHistory } from "./actions";

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

const weekFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

// Monday (UTC) of the week a YYYY-MM-DD date falls in.
function weekStart(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const daysSinceMonday = (d.getUTCDay() + 6) % 7;
  return new Date(d.getTime() - daysSinceMonday * 86_400_000).toISOString().slice(0, 10);
}

function weekLabel(monday: string): string {
  const start = new Date(`${monday}T00:00:00Z`);
  const end = new Date(start.getTime() + 6 * 86_400_000);
  return `Week of ${weekFmt.format(start)} – ${weekFmt.format(end)}`;
}

function queryWithout(filters: JournalFilters, omit: keyof JournalFilters): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v && k !== omit) p.set(k, v);
  }
  const s = p.toString();
  return s ? `/journal?${s}` : "/journal";
}

export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/start");

  const params = await searchParams;
  const filters: JournalFilters = {
    tag: first(params.tag),
    template: first(params.template),
    journaled: first(params.journaled),
    pnl: first(params.pnl),
  };

  const [trades, notes, noteTagLinks, templateRows, tagRows, syncJob] =
    await Promise.all([
      getTradesByUser(user.id),
      getNotesByUser(user.id),
      getNoteTagsForUser(user.id),
      getTemplatesForUser(user.id),
      getTagsByUser(user.id),
      getSyncJob(user.wallet_address),
    ]);

  const tagsByNoteId = new Map<string, string[]>();
  for (const link of noteTagLinks) {
    const list = tagsByNoteId.get(link.note_id);
    if (list) list.push(link.name);
    else tagsByNoteId.set(link.note_id, [link.name]);
  }
  const templateNameById = new Map(templateRows.map((t) => [t.id, t.name]));

  const days = buildJournal(trades, notes, tagsByNoteId, templateNameById, filters);
  const filtersActive = Boolean(
    filters.tag || filters.template || filters.journaled || filters.pnl,
  );
  const canLoadMore = (syncJob?.window_days ?? 30) < HISTORY_MAX_DAYS;

  // Active filters as removable chips (each link drops just that one filter).
  const chips: { key: keyof JournalFilters; label: string }[] = [];
  if (filters.tag) chips.push({ key: "tag", label: `Tag: #${filters.tag}` });
  if (filters.template)
    chips.push({
      key: "template",
      label: `Template: ${templateNameById.get(filters.template) ?? filters.template}`,
    });
  if (filters.journaled)
    chips.push({
      key: "journaled",
      label: filters.journaled === "true" ? "Journaled" : "Needs reflection",
    });
  if (filters.pnl)
    chips.push({ key: "pnl", label: filters.pnl === "positive" ? "Profit" : "Loss" });

  // Group days into weeks (days are already sorted newest-first).
  const weeks: { start: string; days: JournalDay[] }[] = [];
  for (const day of days) {
    const ws = weekStart(day.date);
    const last = weeks[weeks.length - 1];
    if (last && last.start === ws) last.days.push(day);
    else weeks.push({ start: ws, days: [day] });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-h1">Journal</h1>
        <p className="mt-1 text-caption text-muted-foreground">
          Your trading history, day by day.
        </p>
      </div>

      <FilterBar
        filters={filters}
        tags={tagRows.map((t) => ({ name: t.name }))}
        templates={templateRows.map((t) => ({ id: t.id, name: t.name }))}
      />

      {chips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <Link
              key={chip.key}
              href={queryWithout(filters, chip.key)}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-caption text-muted-foreground transition-colors hover:text-foreground"
            >
              {chip.label}
              <X className="h-3 w-3" />
            </Link>
          ))}
        </div>
      ) : null}

      {days.length === 0 ? (
        trades.length === 0 ? (
          <EmptyState
            icon={NotebookPen}
            title="No trades yet"
            description="Your journal is ready when you make your first trade. We import on-chain swaps automatically."
          />
        ) : filtersActive ? (
          <EmptyState
            icon={Filter}
            title="No trades match these filters"
            description="Try loosening or clearing your filters."
            action={
              <Link href="/journal">
                <Button variant="outline" size="sm">
                  Clear all filters
                </Button>
              </Link>
            }
          />
        ) : (
          <EmptyState
            icon={Inbox}
            title="No trades in the loaded window"
            description="Load more history below to see older trades."
          />
        )
      ) : (
        <div className="space-y-10">
          {weeks.map((week) => (
            <div key={week.start} className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="h-px flex-1 bg-border" />
                <span className="text-caption uppercase tracking-wide text-muted-foreground">
                  {weekLabel(week.start)}
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>
              <div className="space-y-6">
                {week.days.map((day) => (
                  <div key={day.date}>
                    <DayHeader
                      date={day.date}
                      journaledCount={day.journaledCount}
                      tradeCount={day.tradeCount}
                      pnlUsd={day.pnlUsd}
                      hasRealizedPnl={day.trades.some((t) => t.pnlUsd != null)}
                    />
                    <div className="divide-y divide-border border-l border-border/60">
                      {day.trades.map((trade) => (
                        <TradeRow key={trade.id} trade={trade} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="pt-2 text-center">
        {canLoadMore ? (
          <form action={loadMoreHistory}>
            <Button type="submit" variant="outline" size="sm">
              Load 30 more days of history
            </Button>
          </form>
        ) : (
          <p className="text-caption text-muted-foreground">
            History limited to 6 months — journals are forward-looking tools.
          </p>
        )}
      </div>
    </div>
  );
}
