import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getNoteTagsForUser,
  getNotesByUser,
  getSyncJob,
  getTemplatesForUser,
  getTradesByUser,
} from "@/lib/db/queries";
import { defaultTemplateIdForStyle, descriptionForTemplate } from "@/lib/notes/system-templates";
import { displayCount, formatPct, formatSignedUsd } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatCard } from "@/components/dashboard/stat-card";
import { TradeRow } from "@/components/journal/trade-row";
import { TemplateCard } from "@/components/templates/template-card";
import { buildJournal } from "../journal/journal-data";
import { computeWeekStats } from "./stats";

const monthDay = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function weekRangeLabel(now = new Date()): string {
  const daysSinceMonday = (now.getUTCDay() + 6) % 7;
  const monday = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() - daysSinceMonday,
  );
  const sunday = monday + 6 * 86_400_000;
  return `${monthDay.format(new Date(monday))} – ${monthDay.format(new Date(sunday))}`;
}

function relativeFromNow(iso: string): string {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.round(hr / 24)}d ago`;
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/start");

  const [trades, notes, noteTagLinks, templateRows, syncJob] = await Promise.all([
    getTradesByUser(user.id),
    getNotesByUser(user.id),
    getNoteTagsForUser(user.id),
    getTemplatesForUser(user.id),
    getSyncJob(user.wallet_address),
  ]);

  if (trades.length === 0) {
    const syncing = syncJob?.status === "syncing" || syncJob?.status === "pending";
    return (
      <EmptyState
        title={syncing ? "Importing your trades…" : "No trades yet"}
        description={
          syncing
            ? "We're parsing your wallet's recent swaps. This can take a minute — check back shortly."
            : syncJob?.status === "failed"
              ? "We couldn't sync your wallet. Check the address in settings."
              : "Your journal is ready when you make your first trade."
        }
      />
    );
  }

  const week = computeWeekStats(trades);
  const weekDelta = week.pnlThisWeek - week.pnlLastWeek;
  const journalRate = week.tradesThisWeek
    ? week.journaledThisWeek / week.tradesThisWeek
    : 0;

  const tagsByNoteId = new Map<string, string[]>();
  for (const link of noteTagLinks) {
    const list = tagsByNoteId.get(link.note_id);
    if (list) list.push(link.name);
    else tagsByNoteId.set(link.note_id, [link.name]);
  }
  const templateNameById = new Map(templateRows.map((t) => [t.id, t.name]));
  const allVms = buildJournal(trades, notes, tagsByNoteId, templateNameById, {}).flatMap(
    (d) => d.trades,
  );
  const unjournaled = allVms.filter((v) => !v.hasNote);
  const needingReflection = unjournaled.slice(0, 5);
  const recentJournaled = allVms.filter((v) => v.hasNote).slice(0, 5);

  // Template launchers: most-used first, then the style-matched default.
  const usage = new Map<string, number>();
  for (const n of notes)
    if (n.template_id) usage.set(n.template_id, (usage.get(n.template_id) ?? 0) + 1);
  const styleDefault = defaultTemplateIdForStyle(user.trading_style);
  const launchers = [...templateRows]
    .sort((a, b) => {
      const diff = (usage.get(b.id) ?? 0) - (usage.get(a.id) ?? 0);
      if (diff !== 0) return diff;
      if (a.id === styleDefault) return -1;
      if (b.id === styleDefault) return 1;
      return b.is_system - a.is_system;
    })
    .slice(0, 3);
  const launchTargetId = needingReflection[0]?.id ?? allVms[0]?.id ?? null;

  return (
    <div className="space-y-12">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h1">This week</h1>
          <p className="mt-1 text-caption text-muted-foreground">{weekRangeLabel()}</p>
        </div>
        <SyncIndicator syncJob={syncJob} />
      </div>

      {/* Hero + secondary stats */}
      <div className="space-y-6">
        <StatCard
          size="hero"
          label="Realized P/L this week"
          value={formatSignedUsd(week.pnlThisWeek)}
          tone={week.pnlThisWeek >= 0 ? "positive" : "negative"}
          delta={weekDelta >= 0 ? "up" : "down"}
          sub={`${formatSignedUsd(weekDelta)} vs last week`}
        />
        <div className="grid gap-6 sm:grid-cols-2">
          <StatCard
            label="Trades this week"
            value={String(week.tradesThisWeek)}
            sub={week.tradesThisWeek === 1 ? "swap" : "swaps"}
          />
          <StatCard
            label="Journaling rate"
            value={week.tradesThisWeek ? formatPct(journalRate) : "—"}
            sub={`${week.journaledThisWeek} of ${week.tradesThisWeek} journaled`}
            accent={week.tradesThisWeek > 0 && journalRate < 0.5}
          />
        </div>
      </div>

      {/* Reflection action zone */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <h2 className="text-h2">Trades needing reflection</h2>
          {unjournaled.length > 0 ? (
            <Badge
              variant="warning"
              title={unjournaled.length >= 50 ? `${unjournaled.length} trades` : undefined}
            >
              {displayCount(unjournaled.length)}
            </Badge>
          ) : null}
        </div>
        {needingReflection.length === 0 ? (
          <Card className="flex items-center gap-3 p-6 text-body-sm text-muted-foreground">
            <CheckCircle2 className="h-5 w-5 text-positive" />
            All caught up. Nice work.
          </Card>
        ) : (
          <Card accent className="overflow-hidden p-0">
            <p className="px-5 pt-5 text-body-sm text-muted-foreground">
              Each takes ~30 seconds. Click a trade to start.
            </p>
            <div className="mt-2 divide-y divide-border">
              {needingReflection.map((trade) => (
                <TradeRow key={trade.id} trade={trade} />
              ))}
            </div>
            {unjournaled.length > needingReflection.length ? (
              <div className="border-t border-border px-5 py-3">
                <Link
                  href="/journal?journaled=false"
                  className="text-body-sm text-brand underline-offset-4 hover:underline"
                >
                  {unjournaled.length > 50
                    ? "View all unjournaled trades →"
                    : `View all ${unjournaled.length} unjournaled trades →`}
                </Link>
              </div>
            ) : null}
          </Card>
        )}
      </section>

      {/* Quick start templates */}
      {launchTargetId && launchers.length > 0 ? (
        <section className="space-y-4">
          <div>
            <h2 className="text-h2">Start a journal entry</h2>
            <p className="mt-1 text-caption text-muted-foreground">
              Templates matching your trading style.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {launchers.map((t) => (
              <TemplateCard
                key={t.id}
                name={t.name}
                description={descriptionForTemplate(t.id)}
                href={`/trade/${launchTargetId}?template=${t.id}`}
                system={t.is_system === 1}
                tradeCount={usage.get(t.id) ?? 0}
              />
            ))}
          </div>
          <Link
            href="/templates/new/edit"
            className="inline-block text-caption text-muted-foreground transition-colors hover:text-foreground"
          >
            Or create a custom template →
          </Link>
        </section>
      ) : null}

      {/* Recent reflections */}
      {recentJournaled.length > 0 ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-h2">Recent reflections</h2>
            <Link
              href="/journal"
              className="text-body-sm text-muted-foreground hover:text-foreground"
            >
              View all →
            </Link>
          </div>
          <Card className="divide-y divide-border p-0">
            {recentJournaled.map((trade) => (
              <TradeRow key={trade.id} trade={trade} />
            ))}
          </Card>
        </section>
      ) : null}

      {/* Positions is a tracker view, deliberately unpromoted — quiet link for power users. */}
      <div className="pt-2">
        <Link
          href="/positions"
          className="text-caption text-muted-foreground transition-colors hover:text-foreground"
        >
          Looking for your portfolio holdings? View positions →
        </Link>
      </div>
    </div>
  );
}

// Passive "last synced" indicator (CLAUDE.md: passive sync, no manual refresh button).
function SyncIndicator({
  syncJob,
}: {
  syncJob: { status: string; last_synced_at: string | null } | null;
}) {
  if (!syncJob) return null;
  if (syncJob.status === "syncing" || syncJob.status === "pending") {
    return (
      <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-warning" />
        Syncing…
      </span>
    );
  }
  if (!syncJob.last_synced_at) return null;
  return (
    <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
      <span className="h-1.5 w-1.5 rounded-full bg-positive" />
      Synced {relativeFromNow(syncJob.last_synced_at)}
    </span>
  );
}
