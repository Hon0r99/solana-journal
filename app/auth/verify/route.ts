// GET /auth/verify?token=... — validate the magic link, create a session,
// redirect to /dashboard. See lib/auth/magic-link.ts and lib/auth/session.ts.
export async function GET(): Promise<Response> {
  return Response.json({ error: "Not implemented" }, { status: 501 });
}
