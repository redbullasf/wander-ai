"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Locate } from "lucide-react";
import { CITY_OPTIONS, SupportedCity } from "@/lib/demo-data";
import { useTripStore } from "@/stores/trip-store";

export default function NewTripPage() {
  const router = useRouter();
  const createTripFromCity = useTripStore((state) => state.createTripFromCity);
  const [isLocating, setIsLocating] = useState(false);

  const goToTrip = (city: SupportedCity) => {
    const tripId = createTripFromCity(city);
    router.push(`/trip/${tripId}`);
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      goToTrip("Barcelona");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const nearestCity = CITY_OPTIONS.reduce((best, option) => {
          const distance =
            Math.abs(option.center[0] - coords.longitude) + Math.abs(option.center[1] - coords.latitude);
          return distance < best.distance ? { city: option.name, distance } : best;
        }, { city: "Barcelona" as SupportedCity, distance: Number.POSITIVE_INFINITY });

        goToTrip(nearestCity.city);
      },
      () => {
        goToTrip("Barcelona");
      },
      { enableHighAccuracy: false, timeout: 5000 }
    );
  };

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-surface-950">
      <nav className="flex items-center gap-2 px-6 py-4 border-b border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900">
        <span className="text-xl">🧭</span>
        <span className="font-display font-bold text-lg">New Trip</span>
      </nav>
      <main className="max-w-lg mx-auto px-6 py-12">
        <h1 className="font-display text-3xl font-bold text-center">Where are you?</h1>
        <p className="text-sm text-surface-800/50 dark:text-surface-200/50 text-center mt-2 mb-8">Pick a city or use your location</p>

        <button onClick={handleUseLocation} className="w-full flex items-center justify-center gap-2 bg-white dark:bg-surface-900 border-2 border-dashed border-surface-200 dark:border-surface-800 rounded-2xl p-4 text-sm font-medium hover:border-brand-300 transition mb-6">
          <Locate className="w-4 h-4 text-brand-500" /> {isLocating ? "Finding your city..." : "Use my current location"}
        </button>

        <div className="grid gap-3">
          {CITY_OPTIONS.map((city) => (
            <button key={city.id} onClick={() => goToTrip(city.name)} className="flex items-center gap-4 bg-white dark:bg-surface-900 rounded-2xl p-4 border border-surface-200/60 dark:border-surface-800 hover:shadow-md hover:border-brand-200 dark:hover:border-brand-500/30 transition-all text-left">
              <span className="text-3xl">{city.emoji}</span>
              <div>
                <p className="font-display font-bold">{city.name}</p>
                <p className="text-xs text-surface-800/50 dark:text-surface-200/50">{city.country}</p>
              </div>
              <MapPin className="w-4 h-4 ml-auto text-surface-800/20" />
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
