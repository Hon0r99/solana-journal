"use client";

import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { JournalFilters } from "@/app/(app)/journal/journal-data";

const ALL = "all";

// Compact, inline filter dropdowns that apply instantly (no Apply button). Active filters
// also render as removable chips above the timeline (in the page). Fix 2.4 / Problem 4.
export function FilterBar({
  filters,
  tags,
  templates,
}: {
  filters: JournalFilters;
  tags: { name: string }[];
  templates: { id: string; name: string }[];
}) {
  const router = useRouter();
  const active = Boolean(filters.tag || filters.template || filters.journaled || filters.pnl);

  function setParam(key: keyof JournalFilters, value: string) {
    const next: JournalFilters = { ...filters, [key]: value === ALL ? "" : value };
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v) params.set(k, v);
    const qs = params.toString();
    router.push(qs ? `/journal?${qs}` : "/journal");
  }

  const triggerClass = "h-9 w-auto min-w-[7.5rem] text-body-sm";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={filters.tag || ALL} onValueChange={(v) => setParam("tag", v)}>
        <SelectTrigger className={triggerClass} aria-label="Filter by tag">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All tags</SelectItem>
          {tags.map((t) => (
            <SelectItem key={t.name} value={t.name}>
              #{t.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={filters.template || ALL} onValueChange={(v) => setParam("template", v)}>
        <SelectTrigger className={triggerClass} aria-label="Filter by template">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All templates</SelectItem>
          {templates.map((t) => (
            <SelectItem key={t.id} value={t.id}>
              {t.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={filters.journaled || ALL} onValueChange={(v) => setParam("journaled", v)}>
        <SelectTrigger className={triggerClass} aria-label="Filter by journaled state">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All trades</SelectItem>
          <SelectItem value="true">Journaled</SelectItem>
          <SelectItem value="false">Needs reflection</SelectItem>
        </SelectContent>
      </Select>

      <Select value={filters.pnl || ALL} onValueChange={(v) => setParam("pnl", v)}>
        <SelectTrigger className={triggerClass} aria-label="Filter by P/L">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Any P/L</SelectItem>
          <SelectItem value="positive">Profit</SelectItem>
          <SelectItem value="negative">Loss</SelectItem>
        </SelectContent>
      </Select>

      {active ? (
        <button
          type="button"
          onClick={() => router.push("/journal")}
          className="rounded-sm px-1 text-body-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          Clear
        </button>
      ) : null}
    </div>
  );
}
