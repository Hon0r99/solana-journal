"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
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

const NO_TEMPLATE = "none";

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
  const router = useRouter();

  const template = templates.find((t) => t.id === templateId) ?? null;
  const fields = template?.fields ?? [];
  const preFields = fields.filter((f) => f.section === "pre");
  const postFields = fields.filter((f) => f.section === "post");

  async function doSave() {
    // Never create a note with no actual reflection content (autosave firing right after a
    // delete, or "Done"/template-change on an untouched trade). Persisting an empty,
    // template-only note would falsely count the trade as journaled (inflating the
    // journaling-rate north-star metric). Once a note exists, keep saving so edits/clears stick.
    const isEmpty =
      Object.keys(pre).length === 0 &&
      Object.keys(post).length === 0 &&
      !externalLink.trim() &&
      selectedTagIds.length === 0;
    if (!exists && isEmpty) {
      dirty.current = false;
      setStatus("idle");
      return;
    }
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
      dirty.current = false;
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

  // Autosave ~2s after the last change (skip the initial mount). `dirty` tracks edits made
  // since the last successful save, so "Done" can flush them before navigating away.
  const mounted = useRef(false);
  const dirty = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    dirty.current = true;
    const handle = setTimeout(() => void doSave(), 2000);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pre, post, externalLink, templateId, selectedTagIds]);

  // "Done" replaces the old explicit Save button: autosave is the source of truth, but flush
  // any edits still inside the 2s debounce window before leaving so nothing is lost.
  async function done() {
    if (dirty.current) await doSave();
    router.push("/journal");
  }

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
      dirty.current = false;
      setPre({});
      setPost({});
      setExternalLink("");
      setSelectedTagIds([]);
      setExists(false);
      setStatus("idle");
      toast.success("Reflection deleted");
    } else {
      toast.error("Couldn't delete — try again");
    }
  }

  return (
    <div className="space-y-10 pb-24">
      {/* Template selector */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-body-sm">
        <span className="text-muted-foreground">Template</span>
        <Select
          value={templateId ?? NO_TEMPLATE}
          onValueChange={(v) => changeTemplate(v === NO_TEMPLATE ? null : v)}
        >
          <SelectTrigger className="w-auto min-w-[12rem]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_TEMPLATE}>No template</SelectItem>
            {templates.map((t) => (
              <SelectItem key={t.id} value={t.id}>
                {t.name}
                {t.isSystem ? " (system)" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-caption text-muted-foreground">
          Changing template will clear unsupported fields.
        </span>
      </div>

      {/* Tags */}
      <FormField label="Tags" hint="Surface patterns across trades — e.g. #fomo, #revenge, #plan.">
        <TagInput
          pool={tagPool}
          selectedIds={selectedTagIds}
          onChange={setSelectedTagIds}
          onCreate={createTag}
        />
      </FormField>

      {/* Before the trade */}
      {preFields.length > 0 ? (
        <Section title="Before the trade" helper="Reconstruct your thinking. Be honest.">
          {preFields.map((f) => (
            <FieldRow key={f.id} field={f}>
              <FieldInput field={f} value={pre[f.id]} onChange={(v) => setAnswer("pre", f.id, v)} />
            </FieldRow>
          ))}
        </Section>
      ) : null}

      {/* After the trade */}
      {postFields.length > 0 ? (
        <Section title="After the trade" helper="Did your plan work?">
          {postFields.map((f) => (
            <FieldRow key={f.id} field={f}>
              <FieldInput field={f} value={post[f.id]} onChange={(v) => setAnswer("post", f.id, v)} />
            </FieldRow>
          ))}
        </Section>
      ) : null}

      {/* External link */}
      <FormField label="External link" hint="Tweet, news article, or chart">
        <Input
          type="url"
          inputMode="url"
          value={externalLink}
          placeholder="https://…"
          onChange={(e) => setExternalLink(e.target.value)}
        />
      </FormField>

      {/* Sticky action bar */}
      <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:px-0">
        <SaveIndicator status={status} />
        <div className="flex items-center gap-2">
          {exists ? (
            <Button variant="ghost" size="sm" onClick={() => void removeNote()}>
              Delete reflection
            </Button>
          ) : null}
          <Button size="sm" onClick={() => void done()} disabled={status === "saving"}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}

function filterByKeys(data: NoteData, keep: Set<string>): NoteData {
  const next: NoteData = {};
  for (const [k, v] of Object.entries(data)) if (keep.has(k)) next[k] = v;
  return next;
}

const isLesson = (field: TemplateField) => /lesson/i.test(field.label) || /lesson/i.test(field.id);

// Wraps a field; the "Lesson" field gets a subtle accent — it's the point of the reflection.
function FieldRow({ field, children }: { field: TemplateField; children: React.ReactNode }) {
  if (isLesson(field)) {
    return (
      <div className="rounded-r-md border-l-2 border-brand/50 bg-brand/5 py-3 pl-4 pr-3">
        {children}
      </div>
    );
  }
  return <>{children}</>;
}

function Section({
  title,
  helper,
  children,
}: {
  title: string;
  helper: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-h2">{title}</h2>
        <p className="mt-1 text-caption text-muted-foreground">{helper}</p>
      </div>
      {children}
    </section>
  );
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  if (status === "saving") {
    return <span className="text-caption text-muted-foreground">Saving…</span>;
  }
  if (status === "saved") {
    return (
      <span className="flex items-center gap-1 text-caption text-muted-foreground" aria-live="polite">
        <Check className="h-3.5 w-3.5 text-positive" />
        Saved
      </span>
    );
  }
  if (status === "error") {
    return (
      <span className="text-caption text-negative" aria-live="polite">
        Couldn&apos;t save — retry
      </span>
    );
  }
  return <span className="text-caption text-muted-foreground">Autosaves as you write</span>;
}
