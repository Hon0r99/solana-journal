import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getTemplateUsageCounts, getTemplatesForUser } from "@/lib/db/queries";
import { parseTemplateFields } from "@/lib/notes/fields";
import { Button } from "@/components/ui/button";
import { DeleteTemplateButton } from "@/components/templates/delete-template-button";

export default async function TemplatesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/start");

  const [templates, usage] = await Promise.all([
    getTemplatesForUser(user.id),
    getTemplateUsageCounts(user.id),
  ]);

  const system = templates.filter((t) => t.is_system === 1);
  const custom = templates.filter((t) => t.is_system === 0);

  function row(t: (typeof templates)[number]) {
    const fieldCount = parseTemplateFields(t.fields).length;
    const used = usage.get(t.id) ?? 0;
    return (
      <div
        key={t.id}
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium">{t.name}</span>
            {t.is_system === 1 ? (
              <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground">
                system
              </span>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            {fieldCount} field{fieldCount === 1 ? "" : "s"} · used by {used} trade
            {used === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href={`/templates/${t.id}/edit`}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            {t.is_system === 1 ? "View / copy" : "Edit"}
          </Link>
          {t.is_system === 0 ? <DeleteTemplateButton templateId={t.id} /> : null}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Templates</h1>
        <Link href="/templates/new/edit">
          <Button size="sm">+ Create template</Button>
        </Link>
      </div>

      <div className="overflow-hidden rounded-lg border border-border divide-y divide-border">
        {system.map(row)}
      </div>

      {custom.length > 0 ? (
        <div className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">Your templates</h2>
          <div className="overflow-hidden rounded-lg border border-border divide-y divide-border">
            {custom.map(row)}
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          You haven&apos;t created any custom templates yet.
        </p>
      )}
    </div>
  );
}
