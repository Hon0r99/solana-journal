import * as React from "react";
import { cn } from "@/lib/utils";

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  /** Helper text shown under the label, before the control. */
  hint?: React.ReactNode;
  error?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/**
 * Label + hint + control + error wrapper (docs/design-system.md → FormField).
 * Presentational only — pair with react-hook-form in the consuming form.
 */
export function FormField({
  label,
  htmlFor,
  hint,
  error,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <label htmlFor={htmlFor} className="block text-body-sm font-medium text-foreground">
        {label}
      </label>
      {hint ? <p className="text-caption text-muted-foreground">{hint}</p> : null}
      {children}
      {error ? <p className="text-caption text-negative">{error}</p> : null}
    </div>
  );
}
