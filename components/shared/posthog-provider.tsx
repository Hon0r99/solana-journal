"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import posthog from "posthog-js";

let initialized = false;

function Tracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    if (!key) return; // analytics disabled when no key is configured

    if (!initialized) {
      posthog.init(key, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com",
        capture_pageview: false, // we capture manually on App Router navigation
      });
      initialized = true;
    }
    posthog.capture("$pageview", { $current_url: window.location.href });
  }, [pathname, searchParams]);

  return null;
}

// Initializes PostHog and tracks pageviews. No-op when NEXT_PUBLIC_POSTHOG_KEY is unset.
export function PostHogProvider() {
  return (
    <Suspense fallback={null}>
      <Tracker />
    </Suspense>
  );
}
