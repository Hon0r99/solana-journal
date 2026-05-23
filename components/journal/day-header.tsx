import { formatSignedUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

const dayFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

// "Today" / "Yesterday" for recent days, otherwise "Fri, May 22, 2026". Dates are UTC day
// slices (YYYY-MM-DD), so compare against the UTC calendar date.
function dayLabel(date: string): string {
  const todayUtc = new Date().toISOString().slice(0, 10);
  const yesterdayUtc = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  if (date === todayUtc) return "Today";
  if (date === yesterdayUtc) return "Yesterday";
  return dayFormat.format(new Date(date));
}

export function DayHeader({
  date,
  journaledCount,
  tradeCount,
  pnlUsd,
  sticky = true,
}: {
  date: string;
  journaledCount: number;
  tradeCount: number;
  pnlUsd: number;
  sticky?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-3 border-b border-border bg-background/95 px-5 py-3 backdrop-blur",
        sticky && "sticky top-0 z-10",
      )}
    >
      <h2 className="text-h3 text-foreground">{dayLabel(date)}</h2>
      <div className="flex items-center gap-4 text-caption text-muted-foreground">
        <span>
          {journaledCount}/{tradeCount} journaled
        </span>
        <span
          className={cn(
            "font-medium tabular-nums",
            pnlUsd > 0 && "text-positive",
            pnlUsd < 0 && "text-negative",
          )}
        >
          {formatSignedUsd(pnlUsd)}
        </span>
      </div>
    </div>
  );
}
