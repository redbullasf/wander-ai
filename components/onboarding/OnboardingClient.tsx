"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SupportedCity } from "@/lib/demo-data";
import { useTripStore } from "@/stores/trip-store";
import { TasteProfileForm } from "./TasteProfileForm";
import { PlanningSplashScreen } from "./PlanningSplashScreen";

export function OnboardingClient({ mode = "start" }: { mode?: "start" | "edit" }) {
  const router = useRouter();
  const setTasteProfile = useTripStore((state) => state.setTasteProfile);
  const createTripFromCity = useTripStore((state) => state.createTripFromCity);
  const tasteProfile = useTripStore((state) => state.tasteProfile);
  const [launchingTrip, setLaunchingTrip] = useState<{ city: string; country: string; tripId: string } | null>(null);

  useEffect(() => {
    if (!launchingTrip) {
      return;
    }

    const timeout = window.setTimeout(() => {
      router.push(`/trip/${launchingTrip.tripId}`);
    }, 1600);

    return () => window.clearTimeout(timeout);
  }, [launchingTrip, router]);

  const handleComplete = (profile: Record<string, any>) => {
    const { destinationCountry, destinationCity, ...tasteAnswers } = profile;
    setTasteProfile(tasteAnswers);

    if (mode === "edit") {
      router.push("/settings");
      return;
    }

    const tripId = createTripFromCity(destinationCity as SupportedCity);
    setLaunchingTrip({
      city: destinationCity,
      country: destinationCountry,
      tripId,
    });
  };

  if (launchingTrip) {
    return <PlanningSplashScreen city={launchingTrip.city} country={launchingTrip.country} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-white to-orange-50 dark:from-surface-950 dark:via-surface-900 dark:to-surface-950 flex items-center justify-center px-4">
      <div className="w-full max-w-lg py-12">
        <div className="text-center mb-10">
          <span className="text-4xl">🧭</span>
          <h1 className="font-display text-3xl font-bold mt-3">
            {mode === "edit" ? "Update your travel taste" : "Let&apos;s build your next trip"}
          </h1>
          <p className="text-sm text-surface-800/50 dark:text-surface-200/50 mt-1">
            {mode === "edit"
              ? "Refresh your preferences and keep recommendations in sync."
              : "Pick your destination, answer a few quick questions, and we&apos;ll open a tailored trip straight away."}
          </p>
        </div>
        <TasteProfileForm
          onComplete={handleComplete}
          initialAnswers={tasteProfile ?? {}}
          showDestinationStep={mode !== "edit"}
          completeLabel={mode === "edit" ? "Save profile" : "Create my trip"}
        />
      </div>
    </div>
  );
}
