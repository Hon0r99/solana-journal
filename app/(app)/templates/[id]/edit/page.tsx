import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getTemplateForUser } from "@/lib/db/queries";
import { parseTemplateFields } from "@/lib/notes/fields";
import { TemplateBuilder } from "@/components/templates/template-builder";

export default async function TemplateEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/start");

  const creating = id === "new";
  const template = creating ? null : await getTemplateForUser(id, user.id);
  if (!creating && !template) notFound();

  const isSystemSource = template?.is_system === 1;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/templates" className="text-sm text-muted-foreground hover:text-foreground">
          ← Templates
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          {creating ? "New template" : isSystemSource ? "Copy template" : "Edit template"}
        </h1>
      </div>

      <TemplateBuilder
        templateId={template?.id ?? null}
        isSystemSource={Boolean(isSystemSource)}
        initialName={template ? (isSystemSource ? `${template.name} (copy)` : template.name) : ""}
        initialStyle={template?.trading_style ?? null}
        initialFields={template ? parseTemplateFields(template.fields) : []}
      />
    </div>
  );
}
