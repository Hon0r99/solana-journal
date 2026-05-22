// GET /api/trades — list the current user's trades, with filters
// (token symbol, date range, profit/loss).
export async function GET(): Promise<Response> {
  return Response.json({ error: "Not implemented" }, { status: 501 });
}
