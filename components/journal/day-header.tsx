import { formatSignedUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

const dayFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const dayFormatWithYear = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

// Whole UTC days between `date` (YYYY-MM-DD) and today.
function ageInDays(date: string): number {
  const today = Date.parse(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
  return Math.round((today - Date.parse(`${date}T00:00:00Z`)) / 86_400_000);
}

// "Today" / "Yesterday" for recent days, "Fri, May 22" within the current year, and only
// "Apr 12, 2025" once the year differs — the year is noise for recent history (Fix 3.5/Problem 5).
function dayLabel(date: string): string {
  const age = ageInDays(date);
  if (age <= 0) return "Today";
  if (age === 1) return "Yesterday";
  const d = new Date(`${date}T00:00:00Z`);
  const sameYear = d.getUTCFullYear() === new Date().getUTCFullYear();
  return (sameYear ? dayFormat : dayFormatWithYear).format(d);
}

// Depth effect as the user scrolls into older history: recent days read darker/heavier,
// older days recede (Fix 2.4).
function headingClass(date: string): string {
  const age = ageInDays(date);
  if (age <= 1) return "text-h3 text-foreground";
  if (age <= 7) return "text-body font-medium text-foreground";
  return "text-body text-muted-foreground";
}

export function DayHeader({
  date,
  journaledCount,
  tradeCount,
  pnlUsd,
  hasRealizedPnl = true,
  sticky = true,
}: {
  date: string;
  journaledCount: number;
  tradeCount: number;
  pnlUsd: number;
  // False when no trade that day closed a position — show "All opening positions" rather than
  // a misleading "$0.00" that reads like a flat/losing day (Fix 2.4).
  hasRealizedPnl?: boolean;
  sticky?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-3 border-b border-border bg-background/95 px-5 py-4 backdrop-blur",
        sticky && "sticky top-0 z-10",
      )}
    >
      <h2 className={headingClass(date)}>{dayLabel(date)}</h2>
      <div className="flex items-center gap-4 text-caption text-muted-foreground">
        <span>
          {journaledCount}/{tradeCount} journaled
        </span>
        {hasRealizedPnl ? (
          <span
            className={cn(
              "font-medium tabular-nums",
              pnlUsd > 0 && "text-positive",
              pnlUsd < 0 && "text-negative",
            )}
          >
            {formatSignedUsd(pnlUsd)}
          </span>
        ) : (
          <span>All opening positions</span>
        )}
      </div>
    </div>
  );
}
