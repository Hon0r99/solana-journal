import { getCurrentUser } from "@/lib/auth/session";
import {
  getNoteTagsForUser,
  getNotesByUser,
  getTemplatesForUser,
  getTradesByUser,
} from "@/lib/db/queries";
import { parseNoteData } from "@/lib/notes/serialize";

// GET /api/export/notes — download all of the user's reflections as JSON.
export async function GET(): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const [notes, trades, links, templates] = await Promise.all([
    getNotesByUser(user.id),
    getTradesByUser(user.id),
    getNoteTagsForUser(user.id),
    getTemplatesForUser(user.id),
  ]);

  const tradeById = new Map(trades.map((t) => [t.id, t]));
  const templateNameById = new Map(templates.map((t) => [t.id, t.name]));
  const tagsByNoteId = new Map<string, string[]>();
  for (const link of links) {
    const list = tagsByNoteId.get(link.note_id);
    if (list) list.push(link.name);
    else tagsByNoteId.set(link.note_id, [link.name]);
  }

  const exported = notes.map((n) => {
    const trade = tradeById.get(n.trade_id);
    return {
      trade: trade
        ? {
            signature: trade.transaction_signature,
            blockTime: trade.block_time,
            dex: trade.dex,
            soldMint: trade.token_in_mint,
            soldSymbol: trade.token_in_symbol,
            receivedMint: trade.token_out_mint,
            receivedSymbol: trade.token_out_symbol,
          }
        : null,
      template: n.template_id ? (templateNameById.get(n.template_id) ?? null) : null,
      tags: tagsByNoteId.get(n.id) ?? [],
      preTrade: parseNoteData(n.pre_trade_data),
      postTrade: parseNoteData(n.post_trade_data),
      externalLink: n.external_link,
      createdAt: n.created_at,
      updatedAt: n.updated_at,
    };
  });

  const body = JSON.stringify(
    { exportedAt: new Date().toISOString(), wallet: user.wallet_address, notes: exported },
    null,
    2,
  );

  return new Response(body, {
    headers: {
      "content-type": "application/json",
      "content-disposition": 'attachment; filename="solana-journal-notes.json"',
    },
  });
}
