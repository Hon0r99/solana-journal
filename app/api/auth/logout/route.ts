// POST /api/auth/logout — clear the session cookie and delete the session row.
export async function POST(): Promise<Response> {
  return Response.json({ error: "Not implemented" }, { status: 501 });
}
