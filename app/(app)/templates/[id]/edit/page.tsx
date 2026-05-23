import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getTemplateForUser } from "@/lib/db/queries";
import { parseTemplateFields } from "@/lib/notes/fields";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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
      <div className="space-y-2">
        <Link
          href="/templates"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-3")}
        >
          <ArrowLeft className="h-4 w-4" />
          Templates
        </Link>
        <h1 className="text-h1">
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
