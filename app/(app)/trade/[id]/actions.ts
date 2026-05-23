"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import {
  createTag,
  deleteTradeNote,
  getTagByName,
  getTagsByUser,
  getTemplateForUser,
  getTradeById,
  setNoteTags,
  upsertTradeNote,
} from "@/lib/db/queries";
import { newId } from "@/lib/ids";
import { parseTemplateFields } from "@/lib/notes/fields";
import { collectAnswers, noteDataSchema } from "@/lib/notes/serialize";

const savePayloadSchema = z.object({
  tradeId: z.string().min(1),
  templateId: z.string().min(1).nullable(),
  pre: noteDataSchema,
  post: noteDataSchema,
  externalLink: z.string().trim().max(500).nullable(),
  tagIds: z.array(z.string().min(1)).max(50),
});

export type SaveNotePayload = z.input<typeof savePayloadSchema>;

// Save (insert or update) the structured note for a trade. Autosaved from the client and
// also bound to the explicit Save button. Coerces/validates answers against the template's
// fields so only known, typed values are stored.
export async function saveNote(
  payload: SaveNotePayload,
): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const parsed = savePayloadSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: "Invalid note data" };
  const data = parsed.data;

  // Ownership: the trade must belong to the user.
  const trade = await getTradeById(data.tradeId, user.id);
  if (!trade) return { ok: false, error: "Trade not found" };

  // Resolve the template (must be visible to the user); fall back to no template.
  let templateId: string | null = null;
  let fields = parseTemplateFields("[]");
  if (data.templateId) {
    const template = await getTemplateForUser(data.templateId, user.id);
    if (template) {
      templateId = template.id;
      fields = parseTemplateFields(template.fields);
    }
  }

  const preData = collectAnswers(fields, "pre", data.pre);
  const postData = collectAnswers(fields, "post", data.post);
  const externalLink = data.externalLink?.trim() ? data.externalLink.trim() : null;

  const noteId = await upsertTradeNote({
    userId: user.id,
    tradeId: data.tradeId,
    templateId,
    preTradeData: JSON.stringify(preData),
    postTradeData: JSON.stringify(postData),
    externalLink,
    screenshotUrl: null,
  });

  // Keep only tags that belong to the user.
  const ownTagIds = new Set((await getTagsByUser(user.id)).map((t) => t.id));
  await setNoteTags(
    noteId,
    data.tagIds.filter((id) => ownTagIds.has(id)),
  );

  revalidatePath(`/trade/${data.tradeId}`);
  revalidatePath("/journal");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteNote(
  tradeId: string,
): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Unauthorized" };
  await deleteTradeNote(tradeId, user.id);
  revalidatePath(`/trade/${tradeId}`);
  revalidatePath("/journal");
  revalidatePath("/dashboard");
  return { ok: true };
}

const tagNameSchema = z
  .string()
  .trim()
  .transform((s) => s.replace(/^#/, "").trim().toLowerCase())
  .pipe(
    z
      .string()
      .min(1, "Tag can't be empty")
      .max(40, "Tag is too long")
      .regex(/^[a-z0-9][a-z0-9 _-]*$/, "Use letters, numbers, spaces, - or _"),
  );

// Create a tag inline from the note page's tag input. Idempotent on (user, name).
export async function createTagInline(
  rawName: string,
): Promise<{ ok: boolean; id?: string; name?: string; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const parsed = tagNameSchema.safeParse(rawName);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid tag" };
  }
  const name = parsed.data;

  await createTag({ id: newId(), userId: user.id, name });
  const tag = await getTagByName(user.id, name);
  if (!tag) return { ok: false, error: "Could not create tag" };
  return { ok: true, id: tag.id, name: tag.name };
}
