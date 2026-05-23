import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getNoteTagsForUser,
  getNotesByUser,
  getTagsByUser,
  getTemplatesForUser,
  getTradesByUser,
} from "@/lib/db/queries";
import { formatPct, formatSignedUsd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { StatCard } from "@/components/dashboard/stat-card";
import { DayGroup } from "@/components/journal/day-group";
import { buildJournal } from "../../journal/journal-data";
import { buildTagStats, overallStats, pnlByTradeId } from "../tags-data";

export default async function TagDetailPage({
  params,
}: {
  params: Promise<{ tag: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/start");

  const tagName = decodeURIComponent((await params).tag);

  const [tagRows, notes, links, trades, templateRows] = await Promise.all([
    getTagsByUser(user.id),
    getNotesByUser(user.id),
    getNoteTagsForUser(user.id),
    getTradesByUser(user.id),
    getTemplatesForUser(user.id),
  ]);

  const tag = tagRows.find((t) => t.name === tagName);
  if (!tag) notFound();

  const pnlById = pnlByTradeId(trades);
  const overall = overallStats(pnlById);
  const stat = buildTagStats([tag], notes, links, pnlById)[0];
  const tagAvg = stat.closedCount ? stat.pnlUsd / stat.closedCount : 0;
  const tagWinRate = stat.closedCount ? stat.wins / stat.closedCount : 0;

  const tagsByNoteId = new Map<string, string[]>();
  for (const link of links) {
    const list = tagsByNoteId.get(link.note_id);
    if (list) list.push(link.name);
    else tagsByNoteId.set(link.note_id, [link.name]);
  }
  const templateNameById = new Map(templateRows.map((t) => [t.id, t.name]));
  const days = buildJournal(trades, notes, tagsByNoteId, templateNameById, {
    tag: tag.name,
  });

  return (
    <div className="space-y-6">
      <div>
        <Link href="/tags" className="text-sm text-muted-foreground hover:text-foreground">
          ← All tags
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">#{tag.name}</h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Trades tagged" value={String(stat.tradeCount)} sub={`${stat.closedCount} closed`} />
        <StatCard
          label="Total P/L"
          value={stat.closedCount ? formatSignedUsd(stat.pnlUsd) : "—"}
          tone={stat.pnlUsd >= 0 ? "positive" : "negative"}
        />
        <StatCard
          label="Win rate"
          value={stat.closedCount ? formatPct(tagWinRate) : "—"}
          sub={`${stat.wins}/${stat.closedCount} closed`}
        />
      </div>

      {stat.closedCount > 0 && overall.closedCount > 0 ? (
        <p className="rounded-lg border border-border bg-card px-5 py-3 text-sm text-muted-foreground">
          Your average across all closed trades:{" "}
          <span className={cn("font-medium tabular-nums", overall.avgPerClosed >= 0 ? "text-positive" : "text-negative")}>
            {formatSignedUsd(overall.avgPerClosed)}
          </span>
          . With <span className="font-medium text-foreground">#{tag.name}</span>:{" "}
          <span className={cn("font-medium tabular-nums", tagAvg >= 0 ? "text-positive" : "text-negative")}>
            {formatSignedUsd(tagAvg)}
          </span>
          .
        </p>
      ) : null}

      {days.length === 0 ? (
        <p className="text-sm text-muted-foreground">No trades carry this tag yet.</p>
      ) : (
        <div className="space-y-4">
          {days.map((day) => (
            <DayGroup key={day.date} day={day} />
          ))}
        </div>
      )}
    </div>
  );
}
