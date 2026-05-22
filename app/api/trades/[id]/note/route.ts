// PATCH /api/trades/[id]/note — update the note on a trade. Validate with zod;
// ensure the trade belongs to the current user.
export async function PATCH(): Promise<Response> {
  return Response.json({ error: "Not implemented" }, { status: 501 });
}
