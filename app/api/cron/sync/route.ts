import { getCloudflareContext } from "@opennextjs/cloudflare";
import { syncAllWallets } from "@/lib/sync/sync-all";

// GET /api/cron/sync — daily incremental sync for every wallet. Protected by a bearer
// secret so it can be driven by a Cloudflare Cron Trigger (or any external scheduler)
// hitting this URL once a day. No-op-safe: returns 401 unless CRON_SECRET matches.
export async function GET(req: Request): Promise<Response> {
  const { env } = getCloudflareContext();
  const secret = env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const result = await syncAllWallets();
  return Response.json(result);
}
