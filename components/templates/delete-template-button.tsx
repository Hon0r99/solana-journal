"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteTemplateAction } from "@/app/(app)/templates/actions";

export function DeleteTemplateButton({ templateId }: { templateId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm("Delete this template? Notes that used it are kept.")) return;
        start(async () => {
          await deleteTemplateAction(templateId);
          toast.success("Template deleted");
          router.refresh();
        });
      }}
      className="text-caption text-muted-foreground transition-colors hover:text-negative disabled:opacity-50"
    >
      {pending ? "Deleting…" : "Delete"}
    </button>
  );
}
