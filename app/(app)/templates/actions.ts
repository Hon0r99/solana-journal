"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import {
  createTemplate,
  deleteTemplate,
  getTemplateForUser,
  updateTemplate,
} from "@/lib/db/queries";
import { newId } from "@/lib/ids";
import { templateFieldsSchema, type TemplateField } from "@/lib/notes/fields";
import type { TradingStyle } from "@/lib/db/schema";

const STYLE_VALUES: TradingStyle[] = [
  "memecoin_sniper",
  "swing_trader",
  "dca_accumulator",
  "news_trader",
  "mixed",
];

export interface SaveTemplateInput {
  templateId: string | null; // null = create new
  name: string;
  tradingStyle: string | null;
  fields: TemplateField[];
}

// Create or update a template. Editing a system template (or anything not owned by the
// user) forks a new user-owned copy — system templates stay immutable.
export async function saveTemplate(
  input: SaveTemplateInput,
): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const name = input.name.trim();
  if (!name) return { ok: false, error: "Name is required" };

  const parsed = templateFieldsSchema.safeParse(input.fields);
  if (!parsed.success) {
    return { ok: false, error: "Check your fields — each needs a label and valid type" };
  }
  const style =
    input.tradingStyle && STYLE_VALUES.includes(input.tradingStyle as TradingStyle)
      ? (input.tradingStyle as TradingStyle)
      : null;
  const fieldsJson = JSON.stringify(parsed.data);

  if (input.templateId) {
    const existing = await getTemplateForUser(input.templateId, user.id);
    if (existing && existing.is_system === 0 && existing.user_id === user.id) {
      await updateTemplate(existing.id, user.id, name, style, fieldsJson);
      revalidatePath("/templates");
      return { ok: true };
    }
    // system template or not owned → fork a copy
  }

  await createTemplate({
    id: newId(),
    userId: user.id,
    name,
    tradingStyle: style,
    fields: fieldsJson,
  });
  revalidatePath("/templates");
  return { ok: true };
}

export async function deleteTemplateAction(
  templateId: string,
): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  await deleteTemplate(templateId, user.id);
  revalidatePath("/templates");
  return { ok: true };
}
