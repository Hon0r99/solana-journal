import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getNoteTagsForUser,
  getNotesByUser,
  getSyncJob,
  getTemplatesForUser,
  getTradesByUser,
} from "@/lib/db/queries";
import { defaultTemplateIdForStyle } from "@/lib/notes/system-templates";
import { formatPct, formatSignedUsd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { StatCard } from "@/components/dashboard/stat-card";
import { TradeRow } from "@/components/journal/trade-row";
import { buildJournal } from "../journal/journal-data";
import { computeWeekStats } from "./stats";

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
      <Centered>
        <h1 className="text-2xl font-semibold tracking-tight">
          {syncing ? "Importing your trades…" : "No trades yet"}
        </h1>
        <p className="mt-3 max-w-md text-sm text-muted-foreground">
          {syncing
            ? "We're parsing your wallet's recent swaps. This can take a minute — refresh shortly."
            : syncJob?.status === "failed"
              ? "We couldn't sync your wallet. Check the address in settings."
              : "No trades yet. Your journal is ready when you make your first trade."}
        </p>
      </Centered>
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
  const needingReflection = allVms.filter((v) => !v.hasNote).slice(0, 5);
  const recentJournaled = allVms.filter((v) => v.hasNote).slice(0, 5);

  // Template launchers: most-used first, then the style-matched default.
  const usage = new Map<string, number>();
  for (const n of notes) if (n.template_id) usage.set(n.template_id, (usage.get(n.template_id) ?? 0) + 1);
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
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">This week</h1>
        <LastSynced syncJob={syncJob} />
      </div>

      {/* This week summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Realized P/L this week"
          value={formatSignedUsd(week.pnlThisWeek)}
          sub={`${weekDelta >= 0 ? "+" : ""}${formatSignedUsd(weekDelta)} vs last week`}
          tone={week.pnlThisWeek >= 0 ? "positive" : "negative"}
        />
        <StatCard label="Trades this week" value={String(week.tradesThisWeek)} sub="swaps" />
        <StatCard
          label="Journaling rate"
          value={week.tradesThisWeek ? formatPct(journalRate) : "—"}
          sub={`${week.journaledThisWeek}/${week.tradesThisWeek} journaled`}
        />
      </div>

      {/* Trades needing reflection */}
      <section className="space-y-3">
        <h2 className="text-sm font-medium">Trades needing reflection</h2>
        {needingReflection.length === 0 ? (
          <p className="rounded-lg border border-border bg-card px-5 py-4 text-sm text-muted-foreground">
            All caught up. Nice work.
          </p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border divide-y divide-border">
            {needingReflection.map((trade) => (
              <TradeRow key={trade.id} trade={trade} />
            ))}
          </div>
        )}
      </section>

      {/* Start a journal entry */}
      {launchTargetId && launchers.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm font-medium">Start a journal entry</h2>
          <div className="flex flex-wrap gap-2">
            {launchers.map((t) => (
              <Link
                key={t.id}
                href={`/trade/${launchTargetId}?template=${t.id}`}
                className="rounded-md border border-border bg-card px-3 py-2 text-sm hover:bg-accent"
              >
                {t.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Recent reflections */}
      {recentJournaled.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Recent reflections</h2>
            <Link href="/journal" className="text-sm text-muted-foreground hover:text-foreground">
              View journal →
            </Link>
          </div>
          <div className="overflow-hidden rounded-lg border border-border divide-y divide-border">
            {recentJournaled.map((trade) => (
              <TradeRow key={trade.id} trade={trade} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function LastSynced({
  syncJob,
}: {
  syncJob: { status: string; last_synced_at: string | null } | null;
}) {
  if (!syncJob) return null;
  if (syncJob.status === "syncing") {
    return <span className="text-xs text-muted-foreground">Syncing…</span>;
  }
  if (!syncJob.last_synced_at) return null;
  return (
    <span className="text-xs text-muted-foreground">
      Last synced {new Date(syncJob.last_synced_at).toLocaleString()}
    </span>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      {children}
    </div>
  );
}
