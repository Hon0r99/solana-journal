import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Lightbulb } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getNoteTagsForUser,
  getNotesByUser,
  getTagsByUser,
  getTemplatesForUser,
  getTradesByUser,
} from "@/lib/db/queries";
import { formatPct, formatSignedUsd } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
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

  // Insight only when statistically meaningful (design: > 5 closed trades).
  const showInsight = stat.closedCount >= 5 && overall.closedCount > 0;
  const winDiff = tagWinRate - overall.winRate;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/tags"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-3")}
        >
          <ArrowLeft className="h-4 w-4" />
          All tags
        </Link>
        <h1 className="text-h1">#{tag.name}</h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Trades tagged"
          value={String(stat.tradeCount)}
          sub={`${stat.closedCount} closed`}
        />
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

      {showInsight ? (
        <Card accent className="flex items-start gap-3 p-5">
          <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
          <p className="text-body-sm text-foreground/80">
            Your <span className="font-medium text-foreground">#{tag.name}</span> trades win{" "}
            <span className="font-medium tabular-nums">{formatPct(tagWinRate)}</span> of the time
            vs your overall{" "}
            <span className="font-medium tabular-nums">{formatPct(overall.winRate)}</span>.{" "}
            {Math.abs(winDiff) >= 0.05
              ? winDiff > 0
                ? "This pattern is working for you."
                : "Worth a closer look at this pattern."
              : "Roughly in line with your average."}
          </p>
        </Card>
      ) : null}

      {days.length === 0 ? (
        <p className="text-body-sm text-muted-foreground">No trades carry this tag yet.</p>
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
