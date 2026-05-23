import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { JournalFilters } from "@/app/(app)/journal/journal-data";

const selectClass =
  "h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

// Plain GET form — filtering happens server-side via URL search params (no JS needed).
// Collapsed by default; opens to a row of selects.
export function FilterBar({
  filters,
  tags,
  templates,
}: {
  filters: JournalFilters;
  tags: { name: string }[];
  templates: { id: string; name: string }[];
}) {
  const active =
    Boolean(filters.tag) ||
    Boolean(filters.template) ||
    Boolean(filters.journaled) ||
    Boolean(filters.pnl);

  return (
    <details open={active} className="rounded-lg border border-border bg-card">
      <summary className="cursor-pointer select-none px-4 py-2.5 text-sm text-muted-foreground">
        Filters{active ? " (active)" : ""}
      </summary>
      <form
        action="/journal"
        method="get"
        className="flex flex-wrap items-end gap-3 border-t border-border p-4"
      >
        <label className="space-y-1 text-sm">
          <span className="text-muted-foreground">Tag</span>
          <select name="tag" defaultValue={filters.tag ?? ""} className={`${selectClass} block`}>
            <option value="">All</option>
            {tags.map((t) => (
              <option key={t.name} value={t.name}>
                #{t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-muted-foreground">Template</span>
          <select
            name="template"
            defaultValue={filters.template ?? ""}
            className={`${selectClass} block`}
          >
            <option value="">All</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-muted-foreground">Journaled</span>
          <select
            name="journaled"
            defaultValue={filters.journaled ?? ""}
            className={`${selectClass} block`}
          >
            <option value="">All</option>
            <option value="true">Journaled</option>
            <option value="false">Not journaled</option>
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-muted-foreground">P/L</span>
          <select name="pnl" defaultValue={filters.pnl ?? ""} className={`${selectClass} block`}>
            <option value="">All</option>
            <option value="positive">Profit</option>
            <option value="negative">Loss</option>
          </select>
        </label>
        <Button type="submit">Apply</Button>
        <Link href="/journal" className="text-sm text-muted-foreground hover:text-foreground">
          Clear
        </Link>
      </form>
    </details>
  );
}
