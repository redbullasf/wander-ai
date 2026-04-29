"use client";
import { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { MapView } from "@/components/map/MapView";
import { JourneyPanel } from "@/components/journey/JourneyPanel";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { POICard } from "@/components/poi/POICard";
import { BookingModal } from "@/components/booking/BookingModal";
import { Button } from "@/components/ui/Button";
import { useMapStore } from "@/stores/map-store";
import { MOCK_POIS } from "@/lib/pois/mock-data";
import { POI } from "@/types";
import { Menu, Compass, Map as MapIcon, List, ChevronUp, ChevronDown, X, Sparkles, Search, Trash2 } from "lucide-react";
import { getTripById, useTripStore } from "@/stores/trip-store";
import { getTripCenter } from "@/lib/demo-data";
import { buildRouteFromPois } from "@/lib/maps/route-utils";
import { TripGuideModal } from "@/components/trip/TripGuideModal";
import { getRecommendedPois, getRecommendationReasons, getRecommendationSummary } from "@/lib/pois/recommendations";
import { DISCOVERY_SPOTLIGHTS, getSpotlightPois, getSpotlightSummary, type DiscoverySpotlight } from "@/lib/pois/discovery";
import { AgentActivityFeed } from "@/components/agent/AgentActivityFeed";

export default function TripPage() {
  const params = useParams();
  const router = useRouter();
  const tripId = params.tripId as string;
  const ensureTrip = useTripStore((state) => state.ensureTrip);
  const trip = useTripStore((state) => getTripById(state.trips, tripId));
  const activeJourneyId = useTripStore((state) => state.activeJourneyIdByTrip[tripId] ?? null);
  const deletedTripIds = useTripStore((state) => state.deletedTripIds);
  const addStopToJourney = useTripStore((state) => state.addStopToJourney);
  const deleteTrip = useTripStore((state) => state.deleteTrip);
  const tasteProfile = useTripStore((state) => state.tasteProfile);
  const setCenter = useMapStore((state) => state.setCenter);
  const selectedPoi = useMapStore((state) => state.selectedPoi);
  const selectPoi = useMapStore((state) => state.selectPoi);
  const setHighlighted = useMapStore((state) => state.setHighlighted);
  const setJourneyRoute = useMapStore((state) => state.setJourneyRoute);
  const clearPreviewRoute = useMapStore((state) => state.clearPreviewRoute);

  const [bookingPoi, setBookingPoi] = useState<POI | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<"journey" | "pois">("pois");
  const [placesView, setPlacesView] = useState<"recommended" | "all">("recommended");
  const [placeSpotlight, setPlaceSpotlight] = useState<DiscoverySpotlight>("best_match");
  const [placeCategory, setPlaceCategory] = useState<string>("all");
  const [placeQuery, setPlaceQuery] = useState("");
  const [showGuide, setShowGuide] = useState(false);
  const [agentLogOpen, setAgentLogOpen] = useState(false);
  const [isDesktopLayout, setIsDesktopLayout] = useState<boolean | null>(null);

  useEffect(() => {
    ensureTrip(tripId);
  }, [ensureTrip, tripId]);

  useEffect(() => {
    if (!trip?.city) {
      return;
    }

    setCenter(getTripCenter(trip.city));
    selectPoi(null);
    setHighlighted([]);
    clearPreviewRoute();
  }, [clearPreviewRoute, selectPoi, setCenter, setHighlighted, trip?.city]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1280px)");
    const syncLayout = (event?: MediaQueryListEvent) => {
      setIsDesktopLayout(event ? event.matches : mediaQuery.matches);
    };

    syncLayout();
    mediaQuery.addEventListener("change", syncLayout);
    return () => mediaQuery.removeEventListener("change", syncLayout);
  }, []);

  const pois = trip ? MOCK_POIS[trip.city] || [] : [];
  const activeJourney = trip?.journeys.find((journey) => journey.id === activeJourneyId) ?? trip?.journeys[0] ?? null;
  const placeCategories = useMemo(
    () => ["all", ...Array.from(new Set(pois.map((poi) => poi.category)))],
    [pois]
  );
  const matchedPois = useMemo(() => {
    const normalizedQuery = placeQuery.trim().toLowerCase();
    return pois.filter((poi) => {
      if (placeCategory !== "all" && poi.category !== placeCategory) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        poi.name.toLowerCase().includes(normalizedQuery) ||
        poi.description?.toLowerCase().includes(normalizedQuery) ||
        poi.tags?.some((tag) => tag.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [placeCategory, placeQuery, pois]);
  const spotlightPois = useMemo(
    () => getSpotlightPois(getRecommendedPois(matchedPois, tasteProfile), placeSpotlight, tasteProfile, 10),
    [matchedPois, placeSpotlight, tasteProfile]
  );
  const filteredPois = placesView === "recommended" ? spotlightPois : matchedPois;
  const recommendationsLabel = useMemo(
    () => getRecommendationSummary(tasteProfile),
    [tasteProfile]
  );
  const spotlightLabel = useMemo(
    () => DISCOVERY_SPOTLIGHTS.find((spotlight) => spotlight.id === placeSpotlight)?.label ?? "Recommended",
    [placeSpotlight]
  );
  const spotlightSummary = useMemo(
    () => getSpotlightSummary(placeSpotlight, trip?.city ?? "this city", spotlightPois.length),
    [placeSpotlight, spotlightPois.length, trip?.city]
  );
  const recommendationReasonsByPoi = useMemo(
    () =>
      new Map(
        matchedPois.map((poi) => [
          poi.id,
          getRecommendationReasons(poi, tasteProfile),
        ])
      ),
    [matchedPois, tasteProfile]
  );

  useEffect(() => {
    const nextRoute = buildRouteFromPois(activeJourney?.stops.map((stop) => stop.poi) ?? [], activeJourney?.title);
    setJourneyRoute(nextRoute ? { ...nextRoute, source: "journey" } : null);
  }, [activeJourney?.stops, activeJourney?.title, setJourneyRoute]);

  useEffect(() => {
    const storageKey = `wanderai_trip_guide_seen_${tripId}`;
    if (!window.localStorage.getItem(storageKey)) {
      setShowGuide(true);
    }
  }, [tripId]);

  const isDeletedTrip = deletedTripIds.includes(tripId);

  if (!trip && !isDeletedTrip) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-50 px-6 text-center dark:bg-surface-950">
        <div>
          <p className="text-4xl">🧭</p>
          <h1 className="mt-4 font-display text-3xl font-bold">Loading trip</h1>
          <p className="mt-2 text-sm text-surface-800/50 dark:text-surface-200/50">We&apos;re getting your journey ready.</p>
        </div>
      </div>
    );
  }

  if (!trip && isDeletedTrip) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-50 px-6 text-center dark:bg-surface-950">
        <div>
          <p className="text-4xl">🧭</p>
          <h1 className="mt-4 font-display text-3xl font-bold">Trip removed</h1>
          <p className="mt-2 text-sm text-surface-800/50 dark:text-surface-200/50">This trip was deleted from your dashboard.</p>
          <Link href="/dashboard" className="mt-6 inline-block text-sm font-semibold text-brand-500">Back to dashboard</Link>
        </div>
      </div>
    );
  }

  const tripData = trip!;

  const handleAddToJourney = (poi: POI) => {
    const jId = activeJourneyId || tripData.journeys[0]?.id;
    if (jId) {
      addStopToJourney(tripId, jId, poi);
      setActiveTab("journey");
    }
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-surface-50 dark:bg-surface-950">
    {/* Top bar */}
    <nav className="flex items-center justify-between px-4 py-3 border-b border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 shrink-0 z-20">
    <div className="flex items-center gap-3">
    <Link href="/dashboard" className="p-1 hover:bg-surface-100 dark:hover:bg-surface-800 rounded-lg"><Menu className="w-5 h-5" /></Link>
    <div>
    <h1 className="font-display font-bold text-lg leading-tight">{tripData.city}</h1>
    <p className="text-[11px] text-surface-800/40 dark:text-surface-200/40">{activeJourney?.title ?? "Day 1"} · {tripData.country}</p>
    </div>
    </div>
    <div className="flex items-center gap-2">
    <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setAgentLogOpen(true)}>
      <Sparkles className="w-4 h-4" />
      Agent Log
    </Button>
    <Link href={`/trip/${tripId}/discover`}>
    <Button variant="ghost" size="sm" className="gap-1.5"><Compass className="w-4 h-4" />Discover</Button>
    </Link>
    <Button
      variant="ghost"
      size="sm"
      className="gap-1.5 text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
      onClick={() => {
        if (window.confirm(`Delete your ${tripData.city} trip?`)) {
          deleteTrip(tripId);
          router.push("/dashboard");
        }
      }}
    >
      <Trash2 className="w-4 h-4" />
      Delete
    </Button>
    </div>
    </nav>

    {/* Main content */}
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row xl:grid xl:grid-cols-[minmax(0,1.35fr)_420px_380px] xl:gap-0">
    {/* Map */}
    <div className="relative min-h-[48vh] flex-1 xl:min-h-0">
    <MapView pois={pois} onPoiClick={(poi) => selectPoi(poi)} />

    {/* POI detail card overlay on map */}
    {selectedPoi && (
      <div className="absolute bottom-4 left-4 right-4 sm:left-4 sm:right-auto sm:w-80 z-10 animate-in slide-in-from-bottom">
      <div className="relative">
      <button
      onClick={() => selectPoi(null)}
      className="absolute -top-2 -right-2 z-20 w-7 h-7 bg-white dark:bg-surface-800 rounded-full shadow-md flex items-center justify-center hover:bg-surface-100 dark:hover:bg-surface-900 transition"
      >
      <X className="w-4 h-4" />
      </button>
      <POICard
      poi={selectedPoi}
      onAddToJourney={() => {
        handleAddToJourney(selectedPoi);
        selectPoi(null);
      }}
      onBook={selectedPoi.isBookable ? () => {
        setBookingPoi(selectedPoi);
        selectPoi(null);
      } : undefined}
      />
      </div>
      </div>
    )}
    </div>

    {isDesktopLayout === true && (
    <div className="hidden min-h-0 border-l border-surface-200 bg-white/75 backdrop-blur dark:border-surface-800 dark:bg-surface-900/70 xl:flex xl:flex-col">
      <div className="border-b border-surface-200 px-4 py-3 dark:border-surface-800">
        <div className="flex items-center gap-2 text-brand-600">
          <Sparkles className="h-4 w-4" />
          <p className="text-xs font-semibold uppercase tracking-[0.2em]">Central AI</p>
        </div>
        <p className="mt-1 text-sm text-surface-800/55 dark:text-surface-200/55">Plan routes, swap stops, and push ideas straight onto the map.</p>
      </div>
      <div className="min-h-0 flex-1">
        <ChatPanel tripId={tripId} tripCity={tripData.city} availablePois={pois} mode="embedded" />
      </div>
    </div>
    )}

    {/* Side / Bottom panel */}
    <div className={`min-h-0 overflow-hidden border-t border-surface-200 bg-white transition-all dark:border-surface-800 dark:bg-surface-900 lg:w-[380px] xl:w-auto xl:border-l xl:border-t-0 ${panelOpen ? "h-[45vh] lg:h-auto xl:h-auto" : "h-12 lg:h-auto xl:h-auto"} flex shrink-0 flex-col`}>
    <button onClick={() => setPanelOpen(!panelOpen)} className="lg:hidden flex items-center justify-center py-2 border-b border-surface-200 dark:border-surface-800">
    {panelOpen ? <ChevronDown className="w-5 h-5 text-surface-800/40" /> : <ChevronUp className="w-5 h-5 text-surface-800/40" />}
    </button>

    <div className="flex border-b border-surface-200 dark:border-surface-800 shrink-0">
    <button onClick={() => setActiveTab("journey")} className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-1.5 transition ${activeTab === "journey" ? "text-brand-500 border-b-2 border-brand-500" : "text-surface-800/40 dark:text-surface-200/40"}`}>
    <List className="w-3.5 h-3.5" />Journey
    </button>
    <button onClick={() => setActiveTab("pois")} className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-1.5 transition ${activeTab === "pois" ? "text-brand-500 border-b-2 border-brand-500" : "text-surface-800/40 dark:text-surface-200/40"}`}>
    <MapIcon className="w-3.5 h-3.5" />Places
    </button>
    </div>

    <div className="min-h-0 flex-1 overflow-hidden">
    {activeTab === "journey" ? (
      <div className="h-full overflow-y-auto overscroll-contain">
        <JourneyPanel tripId={tripId} />
      </div>
    ) : (
      <div className="flex h-full min-h-0 flex-col">
        <div className="shrink-0 space-y-3 border-b border-surface-200 px-4 py-4 dark:border-surface-800">
          <div className="flex gap-2 rounded-2xl bg-surface-100 p-1 dark:bg-surface-800">
            <button
              type="button"
              onClick={() => setPlacesView("recommended")}
              className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${placesView === "recommended" ? "bg-white text-surface-900 shadow-sm dark:bg-surface-900 dark:text-white" : "text-surface-800/45 dark:text-surface-200/45"}`}
            >
              Recommended
            </button>
            <button
              type="button"
              onClick={() => setPlacesView("all")}
              className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${placesView === "all" ? "bg-white text-surface-900 shadow-sm dark:bg-surface-900 dark:text-white" : "text-surface-800/45 dark:text-surface-200/45"}`}
            >
              All {pois.length}
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-800/35 dark:text-surface-200/35" />
            <input
              value={placeQuery}
              onChange={(event) => setPlaceQuery(event.target.value)}
              placeholder="Search places"
              className="w-full rounded-2xl bg-surface-100 py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-800"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {placeCategories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setPlaceCategory(category)}
                className={`rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${placeCategory === category ? "bg-brand-500 text-white" : "bg-surface-100 text-surface-800/55 hover:bg-surface-200 dark:bg-surface-800 dark:text-surface-200/55 dark:hover:bg-surface-700"}`}
              >
                {category}
              </button>
            ))}
          </div>

          {placesView === "recommended" ? (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {DISCOVERY_SPOTLIGHTS.map((spotlight) => (
                <button
                  key={spotlight.id}
                  type="button"
                  onClick={() => setPlaceSpotlight(spotlight.id)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${placeSpotlight === spotlight.id ? "bg-brand-500 text-white" : "bg-surface-100 text-surface-800/55 hover:bg-surface-200 dark:bg-surface-800 dark:text-surface-200/55 dark:hover:bg-surface-700"}`}
                >
                  {spotlight.label}
                </button>
              ))}
            </div>
          ) : null}

          <p className="text-xs font-medium text-surface-800/45 dark:text-surface-200/45">
            {placesView === "recommended"
              ? `${spotlightSummary} ${recommendationsLabel}`
              : `Showing ${filteredPois.length} place${filteredPois.length === 1 ? "" : "s"} in ${tripData.city}.`}
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-3">
          <div className="grid gap-3">
            {filteredPois.map((poi) => (
              <POICard
              key={poi.id}
              poi={poi}
              onAddToJourney={() => handleAddToJourney(poi)}
              onBook={poi.isBookable ? () => setBookingPoi(poi) : undefined}
              contextLabel={placesView === "recommended" ? (placeSpotlight === "best_match" ? "Recommended for you" : spotlightLabel) : undefined}
              contextPills={placesView === "recommended" ? recommendationReasonsByPoi.get(poi.id) : undefined}
              />
            ))}
            {!filteredPois.length && (
              <div className="rounded-2xl border border-dashed border-surface-200 p-6 text-center text-sm text-surface-800/45 dark:border-surface-800 dark:text-surface-200/45">
                No places match that filter yet.
              </div>
            )}
          </div>
        </div>
      </div>
    )}
    </div>
    </div>
    </div>

    {/* Chat */}
    {isDesktopLayout === false && <ChatPanel tripId={tripId} tripCity={tripData.city} availablePois={pois} />}

    {/* Booking modal */}
    {bookingPoi && <BookingModal tripId={tripId} poi={bookingPoi} onClose={() => setBookingPoi(null)} />}
    {agentLogOpen && (
      <>
        <button className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px]" onClick={() => setAgentLogOpen(false)} aria-label="Close agent log" />
        <div className="fixed inset-x-4 bottom-4 top-20 z-50 overflow-hidden rounded-[28px] border border-surface-200 bg-white shadow-2xl dark:border-surface-800 dark:bg-surface-900 sm:left-auto sm:right-6 sm:w-[380px]">
          <div className="flex items-center justify-between border-b border-surface-200 px-4 py-4 dark:border-surface-800">
            <div>
              <p className="text-sm font-semibold">Agent Log</p>
              <p className="text-xs text-surface-800/45 dark:text-surface-200/45">Planner and booking actions for this trip.</p>
            </div>
            <button onClick={() => setAgentLogOpen(false)} className="rounded-full p-2 transition hover:bg-surface-100 dark:hover:bg-surface-800">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="h-[calc(100%-73px)] min-h-0">
            <AgentActivityFeed tripId={tripId} showHeader={false} />
          </div>
        </div>
      </>
    )}
    {showGuide && (
        <TripGuideModal
        city={tripData.city}
        onContinue={() => {
          window.localStorage.setItem(`wanderai_trip_guide_seen_${tripId}`, "1");
          setShowGuide(false);
        }}
        onClose={() => {
          window.localStorage.setItem(`wanderai_trip_guide_seen_${tripId}`, "1");
          setShowGuide(false);
        }}
      />
    )}
    </div>
  );
}
