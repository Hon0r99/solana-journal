"use client";

import type { TemplateField } from "@/lib/notes/fields";
import type { NoteAnswerValue } from "@/lib/notes/serialize";
import { cn } from "@/lib/utils";

const inputClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const textareaClass =
  "min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm leading-relaxed shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

// Renders one note field by type. Value/onChange are loosely typed (NoteAnswerValue) so a
// single component covers every field type the template can declare.
export function FieldInput({
  field,
  value,
  onChange,
}: {
  field: TemplateField;
  value: NoteAnswerValue | undefined;
  onChange: (value: NoteAnswerValue | undefined) => void;
}) {
  const id = `field-${field.id}`;

  function control() {
    switch (field.type) {
      case "text":
        return (
          <textarea
            id={id}
            value={typeof value === "string" ? value : ""}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
            className={textareaClass}
          />
        );

      case "number":
        return (
          <div className="flex items-center gap-2">
            <input
              id={id}
              type="number"
              inputMode="decimal"
              value={typeof value === "number" ? value : ""}
              placeholder={field.placeholder}
              onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
              className={inputClass}
            />
            {field.suffix ? (
              <span className="text-sm text-muted-foreground">{field.suffix}</span>
            ) : null}
          </div>
        );

      case "select":
        return (
          <select
            id={id}
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value || undefined)}
            className={inputClass}
          >
            <option value="">—</option>
            {(field.options ?? []).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        );

      case "multiselect": {
        const selected = Array.isArray(value) ? value : [];
        return (
          <div className="flex flex-wrap gap-2">
            {(field.options ?? []).map((opt) => {
              const on = selected.includes(opt);
              return (
                <button
                  type="button"
                  key={opt}
                  onClick={() =>
                    onChange(
                      on ? selected.filter((s) => s !== opt) : [...selected, opt],
                    )
                  }
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition-colors",
                    on
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        );
      }

      case "boolean":
        return (
          <label className="flex items-center gap-2 text-sm">
            <input
              id={id}
              type="checkbox"
              checked={value === true}
              onChange={(e) => onChange(e.target.checked)}
              className="h-4 w-4 rounded border-input"
            />
            <span className="text-muted-foreground">Yes</span>
          </label>
        );

      case "date":
        return (
          <input
            id={id}
            type="date"
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value || undefined)}
            className={inputClass}
          />
        );

      default:
        return (
          <input
            id={id}
            type="text"
            value={typeof value === "string" ? value : ""}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
            className={inputClass}
          />
        );
    }
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {field.label}
        {field.required ? <span className="text-negative"> *</span> : null}
      </label>
      {control()}
    </div>
  );
}
