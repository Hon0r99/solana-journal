"use client";

import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TemplateField } from "@/lib/notes/fields";
import type { NoteAnswerValue } from "@/lib/notes/serialize";
import { cn } from "@/lib/utils";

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
          <Textarea
            id={id}
            minRows={3}
            value={typeof value === "string" ? value : ""}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
          />
        );

      case "text_short":
        return (
          <Input
            id={id}
            value={typeof value === "string" ? value : ""}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
          />
        );

      case "number":
        return (
          <div className="flex items-center gap-2">
            <Input
              id={id}
              type="number"
              inputMode="decimal"
              value={typeof value === "number" ? value : ""}
              placeholder={field.placeholder}
              onChange={(e) =>
                onChange(e.target.value === "" ? undefined : Number(e.target.value))
              }
            />
            {field.suffix ? (
              <span className="text-body-sm text-muted-foreground">{field.suffix}</span>
            ) : null}
          </div>
        );

      case "select":
        return (
          <Select
            value={typeof value === "string" && value ? value : undefined}
            onValueChange={(v) => onChange(v || undefined)}
          >
            <SelectTrigger id={id}>
              <SelectValue placeholder="Select…" />
            </SelectTrigger>
            <SelectContent>
              {(field.options ?? []).map((opt) => (
                <SelectItem key={opt} value={opt}>
                  {opt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
                    onChange(on ? selected.filter((s) => s !== opt) : [...selected, opt])
                  }
                  className={cn(
                    "rounded-full border px-3 py-1 text-caption transition-colors",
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
          <label className="flex items-center gap-2 text-body-sm">
            <input
              id={id}
              type="checkbox"
              checked={value === true}
              onChange={(e) => onChange(e.target.checked)}
              className="h-4 w-4 rounded border-input accent-[color:var(--brand)]"
            />
            <span className="text-muted-foreground">Yes</span>
          </label>
        );

      case "date":
        return (
          <Input
            id={id}
            type="date"
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value || undefined)}
          />
        );

      default:
        return (
          <Input
            id={id}
            value={typeof value === "string" ? value : ""}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
          />
        );
    }
  }

  return (
    <FormField label={field.required ? `${field.label} *` : field.label} htmlFor={id}>
      {control()}
    </FormField>
  );
}
