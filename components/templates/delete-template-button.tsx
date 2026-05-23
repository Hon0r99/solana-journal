"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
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
          router.refresh();
        });
      }}
      className="text-xs text-muted-foreground hover:text-negative disabled:opacity-50"
    >
      {pending ? "Deleting…" : "Delete"}
    </button>
  );
}
