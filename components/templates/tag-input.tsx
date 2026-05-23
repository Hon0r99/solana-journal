"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface TagOption {
  id: string;
  name: string;
}

// Multi-select tag input: chips for the selected tags, an autocomplete over the user's tag
// pool, and inline creation of a new tag. Controlled by the parent (note form).
export function TagInput({
  pool,
  selectedIds,
  onChange,
  onCreate,
}: {
  pool: TagOption[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  onCreate: (name: string) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);

  const selected = selectedIds
    .map((id) => pool.find((t) => t.id === id))
    .filter((t): t is TagOption => Boolean(t));

  const q = query.trim().toLowerCase().replace(/^#/, "");
  const suggestions = pool
    .filter((t) => !selectedIds.includes(t.id) && (q === "" || t.name.includes(q)))
    .slice(0, 8);
  const exactExists = pool.some((t) => t.name === q);

  function add(id: string) {
    if (!selectedIds.includes(id)) onChange([...selectedIds, id]);
    setQuery("");
  }

  function remove(id: string) {
    onChange(selectedIds.filter((x) => x !== id));
  }

  async function create() {
    if (!q || creating) return;
    setCreating(true);
    try {
      await onCreate(q);
      setQuery("");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-2">
      {selected.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((t) => (
            <span
              key={t.id}
              className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs text-secondary-foreground"
            >
              #{t.name}
              <button
                type="button"
                onClick={() => remove(t.id)}
                aria-label={`Remove ${t.name}`}
                className="text-muted-foreground hover:text-foreground"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <input
        type="text"
        value={query}
        placeholder="Add a tag…"
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (suggestions.length === 1) add(suggestions[0].id);
            else if (q && !exactExists) void create();
            else if (suggestions[0]) add(suggestions[0].id);
          }
        }}
        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />

      {query.trim() ? (
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((t) => (
            <button
              type="button"
              key={t.id}
              onClick={() => add(t.id)}
              className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"
            >
              #{t.name}
            </button>
          ))}
          {q && !exactExists ? (
            <button
              type="button"
              onClick={() => void create()}
              disabled={creating}
              className={cn(
                "rounded-full border border-dashed border-border px-2.5 py-1 text-xs",
                "text-foreground hover:bg-accent disabled:opacity-50",
              )}
            >
              {creating ? "Creating…" : `Create #${q}`}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
