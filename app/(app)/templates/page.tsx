import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getTemplateUsageCounts, getTemplatesForUser } from "@/lib/db/queries";
import { parseTemplateFields } from "@/lib/notes/fields";
import { descriptionForTemplate, TRADING_STYLES } from "@/lib/notes/system-templates";
import type { TemplateRow } from "@/lib/db/schema";
import { Badge } from "@/components/ui/badge";
import { DeleteTemplateButton } from "@/components/templates/delete-template-button";

const styleLabel = (value: string | null) =>
  value ? (TRADING_STYLES.find((s) => s.value === value)?.label ?? value) : null;

function TemplateGridCard({ t, used }: { t: TemplateRow; used: number }) {
  const fields = parseTemplateFields(t.fields);
  const pre = fields.filter((f) => f.section === "pre").length;
  const post = fields.filter((f) => f.section === "post").length;
  const isSystem = t.is_system === 1;
  // System templates show a useful one-line description; custom templates fall back to their
  // trading-style label (Fix 1.5).
  const subtitle = descriptionForTemplate(t.id) ?? styleLabel(t.trading_style);

  return (
    <div className="relative flex min-h-[8rem] flex-col rounded-lg border border-border bg-card p-5 transition-colors hover:border-foreground/20 hover:bg-accent/30">
      <Link
        href={`/templates/${t.id}/edit`}
        aria-label={isSystem ? `View or copy ${t.name}` : `Edit ${t.name}`}
        className="absolute inset-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      />
      <div className="pointer-events-none relative">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-h3 text-foreground">{t.name}</h3>
          {isSystem ? <Badge variant="neutral">System</Badge> : null}
        </div>
        {subtitle ? (
          <p className="mt-1 text-caption text-muted-foreground">{subtitle}</p>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-muted-foreground">
          <span>
            {pre} pre · {post} post
          </span>
          <span>
            used by {used} {used === 1 ? "trade" : "trades"}
          </span>
        </div>
      </div>
      <div className="relative mt-auto flex items-center gap-3 pt-4 text-caption">
        <span className="text-brand">{isSystem ? "View / copy →" : "Edit →"}</span>
        {!isSystem ? (
          <span className="pointer-events-auto z-10 ml-auto">
            <DeleteTemplateButton templateId={t.id} />
          </span>
        ) : null}
      </div>
    </div>
  );
}

export default async function TemplatesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/start");

  const [templates, usage] = await Promise.all([
    getTemplatesForUser(user.id),
    getTemplateUsageCounts(user.id),
  ]);

  const system = templates.filter((t) => t.is_system === 1);
  const custom = templates.filter((t) => t.is_system === 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-h1">Templates</h1>
        <p className="mt-1 text-caption text-muted-foreground">Your reflection structures.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {system.map((t) => (
          <TemplateGridCard key={t.id} t={t} used={usage.get(t.id) ?? 0} />
        ))}
      </div>

      <div className="space-y-3">
        <h2 className="text-h3 text-muted-foreground">Your templates</h2>
        {custom.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {custom.map((t) => (
              <TemplateGridCard key={t.id} t={t} used={usage.get(t.id) ?? 0} />
            ))}
          </div>
        ) : (
          <p className="text-body-sm text-muted-foreground">
            You haven&apos;t built any custom templates yet.
          </p>
        )}
        <p className="pt-1 text-body-sm text-muted-foreground">
          Need something else?{" "}
          <Link
            href="/templates/new/edit"
            className="text-foreground underline-offset-4 hover:underline"
          >
            Create a custom template →
          </Link>
        </p>
      </div>
    </div>
  );
}
