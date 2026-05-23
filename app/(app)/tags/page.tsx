import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getNoteTagsForUser,
  getNotesByUser,
  getTagsByUser,
  getTradesByUser,
} from "@/lib/db/queries";
import { formatSignedUsd } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  buildTagStats,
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
  const stats = buildTagStats(tagRows, notes, links, pnlById);
  const recentOrder = new Map(
    [...tagRows]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((t, i) => [t.id, i] as const),
  );
  const sorted = sortTagStats(stats, sort, recentOrder);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Tags</h1>
        <form method="get" className="flex items-center gap-2 text-sm">
          <label htmlFor="sort" className="text-muted-foreground">
            Sort
          </label>
          <select
            id="sort"
            name="sort"
            defaultValue={sort}
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </form>
      </div>

      {tagRows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No tags yet. Tag a trade from its reflection page to start spotting patterns.
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/40 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Tag</th>
                <th className="px-4 py-2 text-right font-medium">Trades</th>
                <th className="px-4 py-2 text-right font-medium">Total P/L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sorted.map((tag) => (
                <tr key={tag.id} className="hover:bg-accent/50">
                  <td className="px-4 py-2">
                    <Link
                      href={`/tags/${encodeURIComponent(tag.name)}`}
                      className="font-medium hover:underline"
                    >
                      #{tag.name}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                    {tag.tradeCount}
                  </td>
                  <td
                    className={cn(
                      "px-4 py-2 text-right tabular-nums",
                      tag.pnlUsd > 0 && "text-positive",
                      tag.pnlUsd < 0 && "text-negative",
                    )}
                  >
                    {tag.closedCount > 0 ? formatSignedUsd(tag.pnlUsd) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
