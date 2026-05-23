"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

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
            <Badge key={t.id} variant="tag" className="pr-1">
              #{t.name}
              <button
                type="button"
                onClick={() => remove(t.id)}
                aria-label={`Remove ${t.name}`}
                className="ml-0.5 rounded-full p-0.5 hover:bg-brand/15"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      ) : null}

      <Input
        type="text"
        value={query}
        placeholder="Add tag (e.g. fomo, planned)"
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (suggestions.length === 1) add(suggestions[0].id);
            else if (q && !exactExists) void create();
            else if (suggestions[0]) add(suggestions[0].id);
          }
        }}
      />

      {suggestions.length > 0 || (q && !exactExists) ? (
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((t) => (
            <button
              type="button"
              key={t.id}
              onClick={() => add(t.id)}
              className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-caption text-muted-foreground transition-colors hover:border-brand/40 hover:bg-brand/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <Plus className="h-3 w-3" />
              {t.name}
            </button>
          ))}
          {q && !exactExists ? (
            <button
              type="button"
              onClick={() => void create()}
              disabled={creating}
              className="rounded-full border border-dashed border-border px-2.5 py-1 text-caption text-foreground transition-colors hover:bg-accent disabled:opacity-50"
            >
              {creating ? "Creating…" : `Create #${q}`}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
