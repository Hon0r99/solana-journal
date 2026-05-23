import { redirect } from "next/navigation";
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
import { DayGroup } from "@/components/journal/day-group";
import { FilterBar } from "@/components/journal/filter-bar";
import { buildJournal, type JournalFilters } from "./journal-data";
import { loadMoreHistory } from "./actions";

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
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

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Journal</h1>

      <FilterBar
        filters={filters}
        tags={tagRows.map((t) => ({ name: t.name }))}
        templates={templateRows.map((t) => ({ id: t.id, name: t.name }))}
      />

      {days.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {trades.length === 0
            ? "No trades yet. Your journal is ready when you make your first trade."
            : filtersActive
              ? "No trades match these filters."
              : "No trades in the loaded window."}
        </p>
      ) : (
        <div className="space-y-4">
          {days.map((day) => (
            <DayGroup key={day.date} day={day} />
          ))}
        </div>
      )}

      <div className="pt-2 text-center">
        {canLoadMore ? (
          <form action={loadMoreHistory}>
            <Button type="submit" variant="outline" size="sm">
              Load 30 more days
            </Button>
          </form>
        ) : (
          <p className="text-xs text-muted-foreground">
            History limited to 6 months — journals are forward-looking tools.
          </p>
        )}
      </div>
    </div>
  );
}
