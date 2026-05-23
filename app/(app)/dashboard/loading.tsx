import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="space-y-12" aria-busy="true" aria-label="Loading dashboard">
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-28" />
        </div>
        <Skeleton className="h-4 w-24" />
      </div>
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <div className="grid gap-6 sm:grid-cols-2">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-72 w-full" />
      </div>
    </div>
  );
}
