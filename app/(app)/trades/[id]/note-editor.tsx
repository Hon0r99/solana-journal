"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { saveTradeNote } from "./actions";

export function NoteEditor({
  tradeId,
  initialNote,
}: {
  tradeId: string;
  initialNote: string | null;
}) {
  const [note, setNote] = useState(initialNote ?? "");
  const [status, setStatus] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    setStatus(null);
    startTransition(async () => {
      const res = await saveTradeNote(tradeId, note);
      setStatus(res.ok ? "Saved" : (res.error ?? "Failed to save"));
    });
  }

  return (
    <div className="space-y-3">
      <textarea
        value={note}
        onChange={(e) => {
          setNote(e.target.value);
          setStatus(null);
        }}
        rows={4}
        placeholder="Add a note about this trade…"
        className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={pending} size="sm">
          {pending ? "Saving…" : "Save note"}
        </Button>
        {status ? <span className="text-sm text-muted-foreground">{status}</span> : null}
      </div>
    </div>
  );
}
