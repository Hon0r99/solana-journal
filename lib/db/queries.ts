import { getCloudflareContext } from "@opennextjs/cloudflare";

// Access the D1 binding from within a request scope.
// Always use parameterized queries: db.prepare(sql).bind(...args).
export function getDb(): D1Database {
  return getCloudflareContext().env.DB;
}

// Typed query wrappers (getUserByEmail, insertTrade, etc.) go here as features land.
