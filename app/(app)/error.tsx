"use client";

import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground">
        We hit an unexpected error loading this page. Try again in a moment.
      </p>
      <Button onClick={reset} className="mt-6" size="sm">
        Try again
      </Button>
    </div>
  );
}
