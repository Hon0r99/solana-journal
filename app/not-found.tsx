import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <p className="text-caption font-medium text-muted-foreground">404</p>
      <h1 className="mt-2 text-h1">Page not found</h1>
      <p className="mt-2 max-w-sm text-body text-muted-foreground">
        The page you&apos;re looking for doesn&apos;t exist or has moved.
      </p>
      <Link href="/" className={cn(buttonVariants({ size: "default" }), "mt-6")}>
        Go home
      </Link>
    </div>
  );
}
