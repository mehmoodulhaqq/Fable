
import { redirect } from "next/navigation";

import { OnboardingFlow } from "@/features/auth/auth-onboarding";
import { ONBOARDING_STEPS } from "@/lib/constants";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getCurrentUser } from "@/server/security/authorization";
import type { ProfileSummary } from "@/types/domain";

export const instant = false;

export default async function OnboardingStepPage({
  params,
}: PageProps<"/onboarding/[step]">) {
  const { step } = await params;
  const stepNumber = Number(step);

  if (
    !Number.isInteger(stepNumber) ||
    stepNumber < 1 ||
    stepNumber > ONBOARDING_STEPS
  ) {
    redirect("/onboarding/1");
  }

  if (!isSupabaseConfigured()) {
    return (
      <OnboardingFlow step={stepNumber} profile={null} userId={null} />
    );
  }

  const user = await getCurrentUser();

  if (!user) {
    return (
      <OnboardingFlow step={stepNumber} profile={null} userId={null} />
    );
  }

  const supabase = await createClient();

  const { data } = await supabase
    .from("profiles")
    .select("display_name, interests, onboarding_completed")
    .eq("id", user.id)
    .maybeSingle();

  if (data?.onboarding_completed) {
    redirect("/home");
  }

  const profile: ProfileSummary = {
    displayName: data?.display_name ?? "",
    interests: data?.interests ?? [],
    onboardingCompleted: false,
  };

  return (
    <OnboardingFlow
      step={stepNumber}
      profile={profile}
      userId={user.id}
    />
  );
}
