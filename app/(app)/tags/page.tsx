import Link from "next/link";
import { redirect } from "next/navigation";
import { Tags as TagsIcon } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getNoteTagsForUser,
  getNotesByUser,
  getTagsByUser,
  getTradesByUser,
} from "@/lib/db/queries";
import { displayCount, formatPct, formatSignedUsd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  buildTagStats,
  overallStats,
  pnlByTradeId,
  sortTagStats,
  type TagSort,
} from "./tags-data";

const SORTS: { value: TagSort; label: string }[] = [
  { value: "most_used", label: "Most used" },
  { value: "highest_pnl", label: "Highest P/L" },
  { value: "lowest_pnl", label: "Lowest P/L" },
  { value: "recent", label: "Most recent" },
];

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function TagsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/start");

  const sortParam = first((await searchParams).sort);
  const sort: TagSort = SORTS.some((s) => s.value === sortParam)
    ? (sortParam as TagSort)
    : "most_used";

  const [tagRows, notes, links, trades] = await Promise.all([
    getTagsByUser(user.id),
    getNotesByUser(user.id),
    getNoteTagsForUser(user.id),
    getTradesByUser(user.id),
  ]);

  const pnlById = pnlByTradeId(trades);
  const overall = overallStats(pnlById);
  const stats = buildTagStats(tagRows, notes, links, pnlById);
  const recentOrder = new Map(
    [...tagRows]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((t, i) => [t.id, i] as const),
  );
  const sorted = sortTagStats(stats, sort, recentOrder);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h1">Tags</h1>
          <p className="mt-1 text-caption text-muted-foreground">Patterns by category.</p>
        </div>
        <form method="get" className="flex items-center gap-2 text-caption">
          <label htmlFor="sort" className="text-muted-foreground">
            Sort
          </label>
          <select
            id="sort"
            name="sort"
            defaultValue={sort}
            className="h-10 rounded-md border border-input bg-card px-3 text-body-sm transition-colors focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/20"
            // GET form submits on change without JS via the native control + Apply fallback
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <noscript>
            <button type="submit" className="text-brand">
              Apply
            </button>
          </noscript>
        </form>
      </div>

      {tagRows.length === 0 ? (
        <EmptyState
          icon={TagsIcon}
          title="No tags yet"
          description="Tags appear here as you label trade reflections. Add one from any trade's note page to start spotting patterns."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((tag) => {
            const tagAvg = tag.closedCount ? tag.pnlUsd / tag.closedCount : 0;
            const delta = tagAvg - overall.avgPerClosed;
            const showComparison = tag.closedCount > 0 && overall.closedCount > 0;
            return (
              <Link
                key={tag.id}
                href={`/tags/${encodeURIComponent(tag.name)}`}
                className="group flex flex-col rounded-lg border border-border bg-card p-5 transition-colors hover:border-foreground/20 hover:bg-accent/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-h3 text-foreground">#{tag.name}</h2>
                  <span
                    className="text-caption text-muted-foreground"
                    title={tag.tradeCount >= 50 ? `${tag.tradeCount} trades` : undefined}
                  >
                    {displayCount(tag.tradeCount)} {tag.tradeCount === 1 ? "trade" : "trades"}
                  </span>
                </div>
                {tag.closedCount > 0 ? (
                  <>
                    <p
                      className={cn(
                        "mt-3 text-h2 tabular-nums",
                        tag.pnlUsd > 0 && "text-positive",
                        tag.pnlUsd < 0 && "text-negative",
                      )}
                    >
                      {formatSignedUsd(tag.pnlUsd)}
                    </p>
                    <p className="mt-1 text-caption text-muted-foreground">
                      {formatPct(tag.wins / tag.closedCount)} win rate · {tag.closedCount} closed
                    </p>
                  </>
                ) : (
                  <p className="mt-3 text-caption text-muted-foreground">No closed trades yet.</p>
                )}
                {showComparison ? (
                  <p className="mt-3 text-caption text-muted-foreground">
                    <span
                      className={cn(
                        "font-medium tabular-nums",
                        delta >= 0 ? "text-positive" : "text-negative",
                      )}
                    >
                      {formatSignedUsd(delta)}
                    </span>{" "}
                    vs your average per trade
                  </p>
                ) : null}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
