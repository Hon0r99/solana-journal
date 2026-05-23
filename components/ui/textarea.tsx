"use client";

import * as React from "react";
import TextareaAutosize, {
  type TextareaAutosizeProps,
} from "react-textarea-autosize";
import { cn } from "@/lib/utils";

/**
 * Auto-growing textarea (docs/design-system.md → FormField).
 * Larger body type and a generous min height to invite writing.
 */
export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  TextareaAutosizeProps
>(({ className, minRows = 4, ...props }, ref) => (
  <TextareaAutosize
    ref={ref}
    minRows={minRows}
    className={cn(
      "flex w-full resize-none rounded-md border border-input bg-card px-3 py-2 text-body leading-relaxed transition-colors placeholder:text-muted-foreground focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";
