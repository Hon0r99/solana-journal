import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth/session";

// POST /api/auth/logout — clear the session cookie and delete the session row.
export async function POST(): Promise<Response> {
  await destroySession();
  return NextResponse.json({ ok: true });
}
