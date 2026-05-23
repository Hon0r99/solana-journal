import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Tags, status, buy/sell direction (docs/design-system.md → Badge).
 * Semantic variants use a light token tint + colored text, never a solid fill.
 */
const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-micro font-medium",
  {
    variants: {
      variant: {
        neutral: "border-border bg-muted text-muted-foreground",
        positive: "border-positive/20 bg-positive/10 text-positive",
        negative: "border-negative/20 bg-negative/10 text-negative",
        warning: "border-warning/25 bg-warning/10 text-warning",
        tag: "border-brand/20 bg-brand/10 text-brand",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}

export { badgeVariants };
