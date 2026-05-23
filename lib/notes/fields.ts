// Template field definitions — the shape of a note form. A template's `fields` column is a
// JSON array of TemplateField; the note page renders inputs from it, and answers are stored
// keyed by field id. Kept in one place so the renderer, the builder, and validation agree.
import { z } from "zod";

export type FieldType =
  | "text" // multi-line textarea
  | "text_short" // single-line input
  | "number"
  | "select" // single choice
  | "multiselect"
  | "boolean"
  | "date";

export type FieldSection = "pre" | "post";

export interface TemplateField {
  id: string;
  label: string;
  type: FieldType;
  section: FieldSection;
  required?: boolean;
  placeholder?: string;
  options?: string[]; // for select / multiselect
  suffix?: string; // e.g. "x" or "%" shown after a number input
}

export const fieldTypeSchema = z.enum([
  "text",
  "text_short",
  "number",
  "select",
  "multiselect",
  "boolean",
  "date",
]);

export const templateFieldSchema = z.object({
  id: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9_]+$/, "Field id must be lowercase letters, numbers, or underscores"),
  label: z.string().min(1).max(120),
  type: fieldTypeSchema,
  section: z.enum(["pre", "post"]),
  required: z.boolean().optional(),
  placeholder: z.string().max(200).optional(),
  options: z.array(z.string().min(1).max(80)).max(20).optional(),
  suffix: z.string().max(8).optional(),
});

export const templateFieldsSchema = z.array(templateFieldSchema).max(40);

// Parse a template's `fields` JSON defensively — bad data yields an empty form, never a throw.
export function parseTemplateFields(json: string): TemplateField[] {
  try {
    const parsed = templateFieldsSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function fieldsInSection(
  fields: TemplateField[],
  section: FieldSection,
): TemplateField[] {
  return fields.filter((f) => f.section === section);
}
