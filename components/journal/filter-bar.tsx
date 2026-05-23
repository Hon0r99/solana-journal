import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { JournalFilters } from "@/app/(app)/journal/journal-data";

const selectClass =
  "h-10 rounded-md border border-input bg-card px-3 text-body-sm transition-colors focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/20";

// Plain GET form — filtering happens server-side via URL search params (no JS needed).
// Always visible; active filters also render as removable chips above the timeline.
export function FilterBar({
  filters,
  tags,
  templates,
}: {
  filters: JournalFilters;
  tags: { name: string }[];
  templates: { id: string; name: string }[];
}) {
  const active = Boolean(
    filters.tag || filters.template || filters.journaled || filters.pnl,
  );

  return (
    <form
      action="/journal"
      method="get"
      className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card p-4"
    >
      <label className="space-y-1 text-caption">
        <span className="text-muted-foreground">Tag</span>
        <select name="tag" defaultValue={filters.tag ?? ""} className={`${selectClass} block`}>
          <option value="">All tags</option>
          {tags.map((t) => (
            <option key={t.name} value={t.name}>
              #{t.name}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1 text-caption">
        <span className="text-muted-foreground">Template</span>
        <select
          name="template"
          defaultValue={filters.template ?? ""}
          className={`${selectClass} block`}
        >
          <option value="">All templates</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1 text-caption">
        <span className="text-muted-foreground">Journaled</span>
        <select
          name="journaled"
          defaultValue={filters.journaled ?? ""}
          className={`${selectClass} block`}
        >
          <option value="">All</option>
          <option value="true">Journaled</option>
          <option value="false">Needs reflection</option>
        </select>
      </label>
      <label className="space-y-1 text-caption">
        <span className="text-muted-foreground">P/L</span>
        <select name="pnl" defaultValue={filters.pnl ?? ""} className={`${selectClass} block`}>
          <option value="">All</option>
          <option value="positive">Profit</option>
          <option value="negative">Loss</option>
        </select>
      </label>
      <Button type="submit" size="sm">
        Apply
      </Button>
      {active ? (
        <Link
          href="/journal"
          className="self-center text-body-sm text-muted-foreground hover:text-foreground"
        >
          Clear all
        </Link>
      ) : null}
    </form>
  );
}
