import { OnboardingClient } from "@/components/onboarding/OnboardingClient";

export default function OnboardingPage({
  searchParams,
}: {
  searchParams?: { mode?: string };
}) {
  const mode = searchParams?.mode === "edit" ? "edit" : "start";

  return <OnboardingClient mode={mode} />;
}
