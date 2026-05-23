import { ArrowDown, ArrowUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Tone = "default" | "positive" | "negative";

/**
 * Dashboard metric card (docs/design-system.md → StatCard).
 * `size="hero"` uses the display type for the primary metric; `accent` tints the card amber
 * to flag a metric worth improving (e.g. a low journaling rate).
 */
export function StatCard({
  label,
  value,
  sub,
  tone = "default",
  size = "default",
  delta,
  accent = false,
  className,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: Tone;
  size?: "default" | "hero";
  /** Direction arrow shown before `sub`. */
  delta?: "up" | "down";
  accent?: boolean;
  className?: string;
}) {
  return (
    <Card accent={accent} className={cn("p-6", className)}>
      <p className="text-caption text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-2 tabular-nums",
          size === "hero" ? "text-display" : "text-h1",
          tone === "positive" && "text-positive",
          tone === "negative" && "text-negative",
        )}
      >
        {value}
      </p>
      {sub ? (
        <p className="mt-2 flex items-center gap-1 text-body-sm text-muted-foreground">
          {delta === "up" ? (
            <ArrowUp className="h-3.5 w-3.5" />
          ) : delta === "down" ? (
            <ArrowDown className="h-3.5 w-3.5" />
          ) : null}
          {sub}
        </p>
      ) : null}
    </Card>
  );
}
