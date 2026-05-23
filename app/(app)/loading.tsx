import { Skeleton } from "@/components/ui/skeleton";

// Generic fallback for authenticated routes without a more specific loading.tsx.
export default function AppLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
