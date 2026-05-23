import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Minimal browser-chrome wrapper for the landing-page product previews. The previews render
 * the real product components with the demo dataset — this frame makes them read as
 * screenshots without raster images (crisp at any DPI, near-zero load cost).
 *
 * `crop` caps the height and fades the bottom edge so a long screen reads as a screenshot
 * crop rather than a clipped box.
 */
export function BrowserFrame({
  url,
  children,
  crop,
  className,
}: {
  url: string;
  children: ReactNode;
  crop?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-md",
        className,
      )}
    >
      <div className="flex items-center gap-1.5 border-b border-zinc-200 bg-zinc-50 px-3.5 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" aria-hidden />
        <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" aria-hidden />
        <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" aria-hidden />
        <div className="ml-3 hidden min-w-0 flex-1 sm:block">
          <div className="mx-auto w-fit max-w-full truncate rounded-md bg-white px-3 py-1 font-mono text-[11px] text-zinc-400 ring-1 ring-zinc-200">
            {url}
          </div>
        </div>
      </div>
      <div className="relative bg-zinc-50 @container">
        <div className={cn(crop && "max-h-[420px] overflow-hidden")}>{children}</div>
        {crop ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-zinc-50 to-transparent" />
        ) : null}
      </div>
    </div>
  );
}
