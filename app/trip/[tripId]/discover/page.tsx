"use client";
import { useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { getPoiById } from "@/lib/pois/mock-data";
import { Button } from "@/components/ui/Button";
import { ArrowLeft, Clock, Footprints, DollarSign, Sparkles } from "lucide-react";
import { getItinerariesForCity } from "@/lib/demo-data";
import { getTripById, useTripStore } from "@/stores/trip-store";
import { getItineraryRecommendationReasons, getMatchLabel, scoreItineraryForTasteProfile } from "@/lib/pois/recommendations";

export default function DiscoverPage() {
  const params = useParams();
  const router = useRouter();
  const tripId = params.tripId as string;
  const trip = useTripStore((state) => getTripById(state.trips, tripId));
  const ensureTrip = useTripStore((state) => state.ensureTrip);
  const importItinerary = useTripStore((state) => state.importItinerary);
  const tasteProfile = useTripStore((state) => state.tasteProfile);
  const city = trip?.city ?? "Barcelona";
  const itineraries = getItinerariesForCity(city);
  const rankedItineraries = useMemo(
    () =>
      itineraries
        .map((itin) => {
          const pois = itin.poiIds.flatMap((id) => {
            const poi = getPoiById(id);
            return poi ? [poi] : [];
          });

          return {
            itinerary: itin,
            pois,
            score: scoreItineraryForTasteProfile(pois, tasteProfile),
            reasons: getItineraryRecommendationReasons(pois, tasteProfile),
          };
        })
        .sort((left, right) => right.score - left.score),
    [itineraries, tasteProfile]
  );

  useEffect(() => {
    ensureTrip(tripId);
  }, [ensureTrip, tripId]);

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-surface-950">
      <nav className="flex items-center gap-3 px-6 py-4 border-b border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900">
        <Link href={`/trip/${params.tripId}`} className="p-1 hover:bg-surface-100 dark:hover:bg-surface-800 rounded-lg"><ArrowLeft className="w-5 h-5" /></Link>
        <div>
          <h1 className="font-display font-bold text-lg">Discover {city}</h1>
          <p className="text-[11px] text-surface-800/40 dark:text-surface-200/40">Curated itineraries</p>
        </div>
      </nav>
      <main className="max-w-2xl mx-auto px-6 py-8 space-y-6">
        {tasteProfile && rankedItineraries[0] ? (
          <div className="rounded-[28px] border border-brand-100 bg-gradient-to-br from-brand-50 via-white to-orange-50 p-5 dark:border-brand-500/20 dark:from-brand-500/10 dark:via-surface-900 dark:to-surface-900">
            <div className="flex items-center gap-2 text-brand-600">
              <Sparkles className="h-4 w-4" />
              <p className="text-xs font-semibold uppercase tracking-[0.2em]">Best Fit For This Trip</p>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold">{rankedItineraries[0].itinerary.title}</h2>
            <p className="mt-2 text-sm text-surface-800/60 dark:text-surface-200/60">
              This is currently the strongest match for your profile and city based on interests, budget, travel style, and group setup.
            </p>
            {rankedItineraries[0].reasons.length ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {rankedItineraries[0].reasons.map((reason) => (
                  <span key={reason} className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-brand-700 shadow-sm dark:bg-surface-800 dark:text-brand-300">
                    {reason}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
        {rankedItineraries.map(({ itinerary: itin, pois, score, reasons }, index) => (
          <div key={itin.id} className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200/60 dark:border-surface-800 overflow-hidden hover:shadow-lg transition">
            <div className="h-32 bg-gradient-to-br from-brand-400 to-orange-400 flex items-end p-5">
              <div>
                {tasteProfile ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur">
                    <Sparkles className="h-3 w-3" />
                    {index === 0 ? `Best Fit · ${getMatchLabel(score)}` : getMatchLabel(score)}
                  </span>
                ) : null}
                <h2 className="mt-3 font-display font-bold text-xl text-white drop-shadow">{itin.title}</h2>
              </div>
            </div>
            <div className="p-5">
              <p className="text-sm text-surface-800/60 dark:text-surface-200/60">{itin.description}</p>
              {reasons.length ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {reasons.map((reason) => (
                    <span key={reason} className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                      {reason}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="flex items-center gap-4 mt-3 text-xs text-surface-800/40 dark:text-surface-200/40">
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{itin.durationDays} day{itin.durationDays > 1 ? "s" : ""}</span>
                {itin.walkingKm && <span className="flex items-center gap-1"><Footprints className="w-3 h-3" />{itin.walkingKm} km</span>}
                {itin.estimatedCost && <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />{itin.estimatedCost}</span>}
              </div>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {itin.poiIds.map((id) => {
                  const poi = getPoiById(id);
                  return poi ? <span key={id} className="text-[11px] bg-surface-100 dark:bg-surface-800 px-2 py-0.5 rounded-full">{poi.name}</span> : null;
                })}
              </div>
              <Button
                onClick={() => {
                  importItinerary(tripId, itin, pois);
                  router.push(`/trip/${params.tripId}`);
                }}
                variant="secondary"
                size="sm"
                className="mt-4"
              >
                Use This Itinerary
              </Button>
            </div>
          </div>
        ))}
      </main>
    </div>
  );
}
