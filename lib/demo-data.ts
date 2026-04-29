import { CuratedItinerary, Journey, POI, Trip } from "@/types";
import { MOCK_ITINERARIES } from "@/lib/pois/mock-data";

export const CITY_CATALOG = {
  Barcelona: { country: "Spain", emoji: "🇪🇸", center: [2.1734, 41.3851] as [number, number] },
  Rome: { country: "Italy", emoji: "🇮🇹", center: [12.4964, 41.9028] as [number, number] },
  Lisbon: { country: "Portugal", emoji: "🇵🇹", center: [-9.1393, 38.7223] as [number, number] },
  Tokyo: { country: "Japan", emoji: "🇯🇵", center: [139.6917, 35.6895] as [number, number] },
  "New York": { country: "USA", emoji: "🇺🇸", center: [-74.006, 40.7128] as [number, number] },
} as const;

export type SupportedCity = keyof typeof CITY_CATALOG;

export const CITY_OPTIONS = Object.entries(CITY_CATALOG).map(([name, meta]) => ({
  id: citySlug(name),
  name: name as SupportedCity,
  ...meta,
}));

export const COUNTRY_OPTIONS = Array.from(new Set(CITY_OPTIONS.map((city) => city.country))).map((country) => ({
  id: citySlug(country),
  country,
}));

export const DEFAULT_TRIPS: Trip[] = [
  createTrip("Barcelona", {
    id: "demo-bcn",
    status: "active",
    startDate: "2026-04-15",
  }),
  createTrip("Rome", {
    id: "demo-rom",
    status: "draft",
    startDate: "2026-05-10",
  }),
];

export function citySlug(city: string) {
  return city.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function isSupportedCity(city: string): city is SupportedCity {
  return city in CITY_CATALOG;
}

export function createJourney(tripId: string, city: SupportedCity, overrides?: Partial<Journey>): Journey {
  const dayNumber = overrides?.dayNumber ?? 1;
  return {
    id: overrides?.id ?? `journey-${tripId}-${dayNumber}`,
    tripId,
    dayNumber,
    timeOfDay: overrides?.timeOfDay ?? "full_day",
    title: overrides?.title ?? `Day ${dayNumber} in ${city}`,
    source: overrides?.source ?? "manual",
    createdAt: overrides?.createdAt ?? new Date().toISOString(),
    stops: overrides?.stops ?? [],
    routePolyline: overrides?.routePolyline,
  };
}

export function createTrip(city: SupportedCity, overrides?: Partial<Trip>): Trip {
  const meta = CITY_CATALOG[city];
  const tripId = overrides?.id ?? `trip-${citySlug(city)}-${Math.random().toString(36).slice(2, 8)}`;
  const defaultJourney = createJourney(tripId, city);

  return {
    id: tripId,
    userId: overrides?.userId ?? "demo-user",
    city,
    country: meta.country,
    hotelLat: overrides?.hotelLat,
    hotelLng: overrides?.hotelLng,
    hotelName: overrides?.hotelName,
    startDate: overrides?.startDate,
    endDate: overrides?.endDate,
    status: overrides?.status ?? "draft",
    journeys: overrides?.journeys ?? [defaultJourney],
  };
}

export function getTripCenter(city: string) {
  if (!isSupportedCity(city)) {
    return CITY_CATALOG.Barcelona.center;
  }

  return CITY_CATALOG[city].center;
}

export function getTripEmoji(city: string) {
  if (!isSupportedCity(city)) {
    return "🧭";
  }

  return CITY_CATALOG[city].emoji;
}

export function getCityMeta(city: string) {
  if (!isSupportedCity(city)) {
    return CITY_CATALOG.Barcelona;
  }

  return CITY_CATALOG[city];
}

export function getCitiesForCountry(country: string) {
  return CITY_OPTIONS.filter((city) => city.country === country);
}

export function getItinerariesForCity(city: string): CuratedItinerary[] {
  return MOCK_ITINERARIES.filter((itinerary) => itinerary.city === city);
}

export function buildJourneyStopsFromPois(journeyId: string, pois: POI[]) {
  return pois.map((poi, index) => ({
    id: `stop-${journeyId}-${poi.id}-${index}`,
    journeyId,
    poiId: poi.id,
    poi,
    orderIndex: index,
    estimatedDurationMin: poi.category === "restaurants" ? 90 : 60,
  }));
}
