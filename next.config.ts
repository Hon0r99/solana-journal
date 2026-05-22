import type { NextConfig } from "next";

const nextConfig: NextConfig = {};

export default nextConfig;

// Enables `getCloudflareContext()` (D1, env bindings) during `next dev`.
// Added per the OpenNext for Cloudflare setup.
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
