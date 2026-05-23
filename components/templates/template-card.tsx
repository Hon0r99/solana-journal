import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/**
 * Template card (docs/design-system.md). Used as a launcher on the dashboard and in the
 * /templates grid. Pass only the metadata a given surface has.
 */
export function TemplateCard({
  name,
  description,
  href,
  system = false,
  style,
  preCount,
  postCount,
  tradeCount,
  lastUsed,
}: {
  name: string;
  description?: string | null;
  href: string;
  system?: boolean;
  style?: string | null;
  preCount?: number;
  postCount?: number;
  tradeCount?: number;
  lastUsed?: string | null;
}) {
  const meta: string[] = [];
  if (style) meta.push(style);
  if (preCount != null && postCount != null) meta.push(`${preCount} pre · ${postCount} post`);
  if (tradeCount != null) meta.push(`${tradeCount} ${tradeCount === 1 ? "trade" : "trades"}`);
  if (lastUsed) meta.push(`Last used ${lastUsed}`);

  return (
    <Link
      href={href}
      className="group flex min-h-[7rem] flex-col rounded-lg border border-border bg-card p-5 transition-colors hover:border-foreground/20 hover:bg-accent/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 text-h3 text-foreground">{name}</h3>
        {system ? (
          <Badge variant="neutral" className="shrink-0">
            System
          </Badge>
        ) : null}
      </div>
      {description ? (
        <p className="mt-1 line-clamp-2 text-caption text-muted-foreground">{description}</p>
      ) : null}
      {meta.length > 0 ? (
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-micro text-muted-foreground">
          {meta.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
      ) : null}
    </Link>
  );
}

/** Dashed "+ Create custom template" card for the end of a template grid/row. */
export function NewTemplateCard({
  href = "/templates",
  label = "Create custom template",
}: {
  href?: string;
  label?: string;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-[7rem] items-center justify-center gap-2 rounded-lg border border-dashed border-border p-5 text-body-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
    >
      <Plus className="h-4 w-4" />
      {label}
    </Link>
  );
}
