"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { updateTradeNote } from "@/lib/db/queries";

const noteSchema = z.string().max(2000, "Note is too long (max 2000 characters)");

export async function saveTradeNote(
  tradeId: string,
  note: string,
): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const parsed = noteSchema.safeParse(note);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid note" };
  }

  // Ownership is enforced in the query's WHERE (id + user_id).
  await updateTradeNote(tradeId, user.id, parsed.data.trim() || null);
  revalidatePath(`/trades/${tradeId}`);
  return { ok: true };
}
