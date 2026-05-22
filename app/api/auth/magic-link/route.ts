// POST /api/auth/magic-link — { email, wallet_address }: create a pending user
// and email a magic link. Validate input with zod.
export async function POST(): Promise<Response> {
  return Response.json({ error: "Not implemented" }, { status: 501 });
}
