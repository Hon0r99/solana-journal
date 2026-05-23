import { Skeleton } from "@/components/ui/skeleton";

export default function TradeLoading() {
  return (
    <div className="mx-auto max-w-2xl space-y-8" aria-busy="true" aria-label="Loading trade">
      <Skeleton className="h-8 w-36" />
      <Skeleton className="h-40 w-full" />
      <div className="space-y-3">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-7 w-44" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    </div>
  );
}
