"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { FieldType, TemplateField } from "@/lib/notes/fields";
import { TRADING_STYLES } from "@/lib/notes/system-templates";
import { newId } from "@/lib/ids";
import { saveTemplate } from "@/app/(app)/templates/actions";

const FIELD_TYPES: { value: FieldType; label: string }[] = [
  { value: "text", label: "Long text" },
  { value: "text_short", label: "Short text" },
  { value: "number", label: "Number" },
  { value: "select", label: "Select (one)" },
  { value: "multiselect", label: "Select (many)" },
  { value: "boolean", label: "Yes / no" },
  { value: "date", label: "Date" },
];

interface EditableField {
  id: string;
  label: string;
  type: FieldType;
  section: "pre" | "post";
  options: string; // comma-separated while editing
  placeholder: string;
  suffix: string;
}

function toEditable(f: TemplateField): EditableField {
  return {
    id: f.id,
    label: f.label,
    type: f.type,
    section: f.section,
    options: (f.options ?? []).join(", "),
    placeholder: f.placeholder ?? "",
    suffix: f.suffix ?? "",
  };
}

function blankField(): EditableField {
  return {
    id: `f${newId().replace(/-/g, "").slice(0, 8)}`,
    label: "",
    type: "text_short",
    section: "pre",
    options: "",
    placeholder: "",
    suffix: "",
  };
}

const selectClass =
  "h-10 rounded-md border border-input bg-card px-3 text-body-sm transition-colors focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/20";

export function TemplateBuilder({
  templateId,
  isSystemSource,
  initialName,
  initialStyle,
  initialFields,
}: {
  templateId: string | null;
  isSystemSource: boolean;
  initialName: string;
  initialStyle: string | null;
  initialFields: TemplateField[];
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [style, setStyle] = useState(initialStyle ?? "");
  const [fields, setFields] = useState<EditableField[]>(initialFields.map(toEditable));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function update(i: number, patch: Partial<EditableField>) {
    setFields((prev) => prev.map((f, idx) => (idx === i ? { ...f, ...patch } : f)));
  }
  function move(i: number, dir: -1 | 1) {
    setFields((prev) => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }
  function remove(i: number) {
    setFields((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function save() {
    setError(null);
    setSaving(true);
    try {
      const payload: TemplateField[] = fields.map((f) => {
        const field: TemplateField = {
          id: f.id,
          label: f.label.trim(),
          type: f.type,
          section: f.section,
        };
        if (f.placeholder.trim()) field.placeholder = f.placeholder.trim();
        if (f.suffix.trim()) field.suffix = f.suffix.trim();
        if (f.type === "select" || f.type === "multiselect") {
          field.options = f.options
            .split(",")
            .map((o) => o.trim())
            .filter(Boolean);
        }
        return field;
      });
      const res = await saveTemplate({ templateId, name, tradingStyle: style || null, fields: payload });
      if (res.ok) router.push("/templates");
      else setError(res.error ?? "Could not save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {isSystemSource ? (
        <p className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          This is a system template. Saving will create your own editable copy.
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Name</span>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="My template" />
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Trading style (optional)</span>
          <select value={style} onChange={(e) => setStyle(e.target.value)} className={`${selectClass} block w-full`}>
            <option value="">None</option>
            {TRADING_STYLES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="space-y-3">
        <h2 className="text-h3">Fields</h2>
        {fields.length === 0 ? (
          <p className="text-sm text-muted-foreground">No fields yet. Add one below.</p>
        ) : null}
        {fields.map((f, i) => (
          <div key={f.id} className="space-y-3 rounded-lg border border-border p-4">
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex-1 space-y-1 text-sm">
                <span className="text-muted-foreground">Label</span>
                <Input value={f.label} onChange={(e) => update(i, { label: e.target.value })} placeholder="Question" />
              </label>
              <label className="space-y-1 text-sm">
                <span className="text-muted-foreground">Type</span>
                <select value={f.type} onChange={(e) => update(i, { type: e.target.value as FieldType })} className={`${selectClass} block`}>
                  {FIELD_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-sm">
                <span className="text-muted-foreground">Section</span>
                <select value={f.section} onChange={(e) => update(i, { section: e.target.value as "pre" | "post" })} className={`${selectClass} block`}>
                  <option value="pre">Before</option>
                  <option value="post">After</option>
                </select>
              </label>
            </div>

            {f.type === "select" || f.type === "multiselect" ? (
              <label className="block space-y-1 text-sm">
                <span className="text-muted-foreground">Options (comma-separated)</span>
                <Input value={f.options} onChange={(e) => update(i, { options: e.target.value })} placeholder="breakout, pullback, reversal" />
              </label>
            ) : null}

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="hover:text-foreground disabled:opacity-40">
                ↑ Up
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === fields.length - 1} className="hover:text-foreground disabled:opacity-40">
                ↓ Down
              </button>
              <button type="button" onClick={() => remove(i)} className="hover:text-negative">
                Delete
              </button>
            </div>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => setFields((p) => [...p, blankField()])}>
          + Add field
        </Button>
      </div>

      {error ? <p className="text-sm text-negative">{error}</p> : null}

      <div className={cn("flex items-center gap-3 border-t border-border pt-4")}>
        <Button onClick={() => void save()} disabled={saving}>
          {saving ? "Saving…" : "Save template"}
        </Button>
        <button type="button" onClick={() => router.push("/templates")} className="text-sm text-muted-foreground hover:text-foreground">
          Cancel
        </button>
      </div>
    </div>
  );
}
