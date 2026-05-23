// Note answer data: a record keyed by field id, stored as JSON in trade_notes.
// pre_trade_data / post_trade_data each hold one of these. Values are coerced to the field's
// type; empty answers are dropped so a sparsely-filled note stays small.
import { z } from "zod";
import type { TemplateField, FieldSection } from "./fields";

export type NoteAnswerValue = string | number | boolean | string[];
export type NoteData = Record<string, NoteAnswerValue>;

export const noteAnswerSchema = z.union([
  z.string().max(4000),
  z.number(),
  z.boolean(),
  z.array(z.string().max(200)).max(50),
]);

export const noteDataSchema = z.record(z.string().max(64), noteAnswerSchema);

// Parse stored JSON answer data defensively.
export function parseNoteData(json: string): NoteData {
  try {
    const parsed = noteDataSchema.safeParse(JSON.parse(json));
    return parsed.success ? (parsed.data as NoteData) : {};
  } catch {
    return {};
  }
}

// Build the answer record for one section from a flat client payload, coercing each value to
// the field's type and dropping empties. Only fields defined in the template are kept.
export function collectAnswers(
  fields: TemplateField[],
  section: FieldSection,
  raw: Record<string, NoteAnswerValue | undefined>,
): NoteData {
  const data: NoteData = {};
  for (const field of fields) {
    if (field.section !== section) continue;
    const value = raw[field.id];
    if (value == null) continue;

    switch (field.type) {
      case "number": {
        const num = typeof value === "number" ? value : Number(String(value).trim());
        if (String(value).trim() !== "" && !Number.isNaN(num)) data[field.id] = num;
        break;
      }
      case "boolean": {
        data[field.id] = value === true || value === "true" || value === "1";
        break;
      }
      case "multiselect": {
        const arr = Array.isArray(value) ? value : [String(value)];
        const cleaned = arr.map((s) => String(s).trim()).filter((s) => s !== "");
        if (cleaned.length) data[field.id] = cleaned;
        break;
      }
      default: {
        const str = (Array.isArray(value) ? value[0] : String(value)).trim();
        if (str !== "") data[field.id] = str;
      }
    }
  }
  return data;
}

// A short preview of a note for the timeline — the longest free-text answer (usually the
// thesis or lesson), truncated. Cheap: no template lookup required.
export function notePreview(
  pre: NoteData,
  post: NoteData,
  max = 150,
): string | null {
  const texts: string[] = [];
  for (const data of [pre, post]) {
    for (const value of Object.values(data)) {
      if (typeof value === "string" && value.trim()) texts.push(value.trim());
    }
  }
  if (texts.length === 0) return null;
  const best = texts.reduce((a, b) => (b.length > a.length ? b : a));
  return best.length > max ? `${best.slice(0, max).trimEnd()}…` : best;
}
