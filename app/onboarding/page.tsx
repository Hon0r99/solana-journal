import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { OnboardingFlow } from "./onboarding-flow";

// Auth-required, but intentionally NOT under the (app) onboarding gate (which would loop).
export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/start");
  if (user.onboarding_completed_at) redirect("/dashboard");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <OnboardingFlow />
    </main>
  );
}
