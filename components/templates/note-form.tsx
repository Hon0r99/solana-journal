"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { TemplateField } from "@/lib/notes/fields";
import type { NoteAnswerValue, NoteData } from "@/lib/notes/serialize";
import {
  createTagInline,
  deleteNote,
  saveNote,
  type SaveNotePayload,
} from "@/app/(app)/trade/[id]/actions";
import { FieldInput } from "./field-input";
import { TagInput, type TagOption } from "./tag-input";

export interface TemplateOption {
  id: string;
  name: string;
  isSystem: boolean;
  fields: TemplateField[];
}

type SaveStatus = "idle" | "saving" | "saved" | "error";

export function NoteForm({
  tradeId,
  templates,
  initialTemplateId,
  initialPre,
  initialPost,
  initialExternalLink,
  initialTagIds,
  allTags,
  hasNote,
}: {
  tradeId: string;
  templates: TemplateOption[];
  initialTemplateId: string | null;
  initialPre: NoteData;
  initialPost: NoteData;
  initialExternalLink: string | null;
  initialTagIds: string[];
  allTags: TagOption[];
  hasNote: boolean;
}) {
  const [templateId, setTemplateId] = useState<string | null>(initialTemplateId);
  const [pre, setPre] = useState<NoteData>(initialPre);
  const [post, setPost] = useState<NoteData>(initialPost);
  const [externalLink, setExternalLink] = useState(initialExternalLink ?? "");
  const [tagPool, setTagPool] = useState<TagOption[]>(allTags);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(initialTagIds);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [exists, setExists] = useState(hasNote);

  const template = templates.find((t) => t.id === templateId) ?? null;
  const fields = template?.fields ?? [];
  const preFields = fields.filter((f) => f.section === "pre");
  const postFields = fields.filter((f) => f.section === "post");

  async function doSave() {
    setStatus("saving");
    const payload: SaveNotePayload = {
      tradeId,
      templateId,
      pre,
      post,
      externalLink: externalLink.trim() ? externalLink.trim() : null,
      tagIds: selectedTagIds,
    };
    const wasNew = !exists;
    const res = await saveNote(payload);
    if (res.ok) {
      setExists(true);
      setStatus("saved");
      // North-star metric: count the first time a trade gets journaled (not every autosave).
      // Dynamic import keeps posthog-js out of this (mobile-critical) page's bundle; the
      // provider has already initialized the singleton on pageview.
      if (wasNew && process.env.NEXT_PUBLIC_POSTHOG_KEY) {
        void import("posthog-js").then((m) => m.default.capture("trade_journaled", { tradeId }));
      }
    } else {
      setStatus("error");
    }
  }

  // Autosave ~2s after the last change (skip the initial mount).
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const handle = setTimeout(() => void doSave(), 2000);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pre, post, externalLink, templateId, selectedTagIds]);

  function setAnswer(
    section: "pre" | "post",
    id: string,
    value: NoteAnswerValue | undefined,
  ) {
    const setter = section === "pre" ? setPre : setPost;
    setter((prev) => {
      const next = { ...prev };
      if (value === undefined || value === "" || (Array.isArray(value) && value.length === 0)) {
        delete next[id];
      } else {
        next[id] = value;
      }
      return next;
    });
  }

  function changeTemplate(nextId: string | null) {
    if (nextId === templateId) return;
    const nextFields = templates.find((t) => t.id === nextId)?.fields ?? [];
    const keep = new Set(nextFields.map((f) => f.id));
    const lost = [...Object.keys(pre), ...Object.keys(post)].filter((k) => !keep.has(k));
    if (lost.length > 0) {
      const ok = window.confirm(
        `Switching templates will discard ${lost.length} answer(s) that aren't in the new template. Continue?`,
      );
      if (!ok) return;
    }
    setPre((prev) => filterByKeys(prev, keep));
    setPost((prev) => filterByKeys(prev, keep));
    setTemplateId(nextId);
  }

  async function createTag(name: string) {
    const res = await createTagInline(name);
    if (res.ok && res.id && res.name) {
      setTagPool((prev) =>
        prev.some((t) => t.id === res.id) ? prev : [...prev, { id: res.id!, name: res.name! }],
      );
      setSelectedTagIds((prev) => (prev.includes(res.id!) ? prev : [...prev, res.id!]));
    }
  }

  async function removeNote() {
    if (!window.confirm("Delete this reflection? The trade itself is not affected.")) return;
    const res = await deleteNote(tradeId);
    if (res.ok) {
      setPre({});
      setPost({});
      setExternalLink("");
      setSelectedTagIds([]);
      setExists(false);
      setStatus("idle");
    }
  }

  return (
    <div className="space-y-6">
      {/* Template selector */}
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="template" className="text-sm text-muted-foreground">
          Template
        </label>
        <select
          id="template"
          value={templateId ?? ""}
          onChange={(e) => changeTemplate(e.target.value || null)}
          className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">No template</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
              {t.isSystem ? " (system)" : ""}
            </option>
          ))}
        </select>
        <SaveIndicator status={status} />
      </div>

      {/* Before the trade */}
      {preFields.length > 0 ? (
        <Section title="Before the trade" defaultOpen={hasAnyAnswer(pre, preFields)}>
          {preFields.map((f) => (
            <FieldInput
              key={f.id}
              field={f}
              value={pre[f.id]}
              onChange={(v) => setAnswer("pre", f.id, v)}
            />
          ))}
        </Section>
      ) : null}

      {/* After the trade */}
      {postFields.length > 0 ? (
        <Section title="After the trade" defaultOpen={hasAnyAnswer(post, postFields)}>
          {postFields.map((f) => (
            <FieldInput
              key={f.id}
              field={f}
              value={post[f.id]}
              onChange={(v) => setAnswer("post", f.id, v)}
            />
          ))}
        </Section>
      ) : null}

      {/* Tags */}
      <div className="space-y-2">
        <p className="text-sm font-medium">Tags</p>
        <TagInput
          pool={tagPool}
          selectedIds={selectedTagIds}
          onChange={setSelectedTagIds}
          onCreate={createTag}
        />
      </div>

      {/* External link */}
      <div className="space-y-1.5">
        <label htmlFor="external-link" className="text-sm font-medium">
          External link <span className="text-muted-foreground">(optional)</span>
        </label>
        <input
          id="external-link"
          type="url"
          inputMode="url"
          value={externalLink}
          placeholder="Link to a tweet, news article, chart…"
          onChange={(e) => setExternalLink(e.target.value)}
          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
        <Button onClick={() => void doSave()} disabled={status === "saving"} size="sm">
          {status === "saving" ? "Saving…" : "Save reflection"}
        </Button>
        {exists ? (
          <button
            type="button"
            onClick={() => void removeNote()}
            className="text-sm text-muted-foreground hover:text-negative"
          >
            Delete reflection
          </button>
        ) : null}
      </div>
    </div>
  );
}

function filterByKeys(data: NoteData, keep: Set<string>): NoteData {
  const next: NoteData = {};
  for (const [k, v] of Object.entries(data)) if (keep.has(k)) next[k] = v;
  return next;
}

function hasAnyAnswer(data: NoteData, fields: TemplateField[]): boolean {
  return fields.some((f) => data[f.id] !== undefined);
}

function Section({
  title,
  defaultOpen,
  children,
}: {
  title: string;
  defaultOpen: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={defaultOpen} className="rounded-lg border border-border">
      <summary className="cursor-pointer select-none px-5 py-3 text-sm font-medium">
        {title}
      </summary>
      <div className="space-y-5 border-t border-border px-5 py-5">{children}</div>
    </details>
  );
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  const text =
    status === "saving"
      ? "Saving…"
      : status === "saved"
        ? "Saved"
        : status === "error"
          ? "Couldn't save"
          : "";
  if (!text) return null;
  return (
    <span
      className={status === "error" ? "text-sm text-negative" : "text-sm text-muted-foreground"}
      aria-live="polite"
    >
      {text}
    </span>
  );
}
