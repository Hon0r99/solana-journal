import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Reusable empty state (docs/design-system.md → EmptyState). Use instead of a bare
 * card-with-only-a-title (invariant #12).
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-dashed border-border bg-card p-12 text-center",
        className,
      )}
    >
      {Icon ? (
        <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-muted">
          <Icon className="h-5 w-5 text-muted-foreground" />
        </div>
      ) : null}
      <h3 className="text-h3 text-foreground">{title}</h3>
      {description ? (
        <p className="mx-auto mt-2 max-w-md text-body text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
