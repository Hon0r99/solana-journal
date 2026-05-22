// POST /api/sync — trigger a wallet sync for the current user.
// Hard rate limit: max once per hour per user.
export async function POST(): Promise<Response> {
  return Response.json({ error: "Not implemented" }, { status: 501 });
}
