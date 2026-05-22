import type { UserRow } from "@/lib/db/schema";

// Session management: hashed token in an httpOnly cookie, 30-day expiry.

// TODO: createSession(userId) -> sets cookie, returns session token.
export async function createSession(): Promise<string> {
  throw new Error("Not implemented");
}

// TODO: getCurrentUser() -> reads cookie, returns the user or null.
export async function getCurrentUser(): Promise<UserRow | null> {
  throw new Error("Not implemented");
}
