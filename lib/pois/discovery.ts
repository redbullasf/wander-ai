import { POI, TasteProfile } from "@/types";
import { scorePoiForTasteProfile } from "./recommendations";

export const DISCOVERY_SPOTLIGHTS = [
  { id: "best_match", label: "Best Match" },
  { id: "iconic", label: "Iconic" },
  { id: "local_gems", label: "Local Gems" },
  { id: "easy_booking", label: "Easy To Book" },
  { id: "food", label: "Food" },
  { id: "outdoors", label: "Outdoors" },
  { id: "night_out", label: "Night Out" },
] as const;

export type DiscoverySpotlight = (typeof DISCOVERY_SPOTLIGHTS)[number]["id"];

const SPOTLIGHT_SIGNAL_MAP: Record<DiscoverySpotlight, { categories?: string[]; tags?: string[] }> = {
  best_match: {},
  iconic: {
    categories: ["sights", "museums"],
    tags: ["iconic", "landmark", "gaudi", "historic", "history", "architecture", "views"],
  },
  local_gems: {
    categories: ["cafes", "restaurants", "shopping", "sights"],
    tags: ["hidden_gems", "local", "market", "walking", "neighborhood"],
  },
  easy_booking: {
    tags: ["bookable", "dinner", "fine_dining", "culture"],
  },
  food: {
    categories: ["restaurants", "cafes"],
    tags: ["food", "market", "dinner", "coffee", "wine", "tapas", "sushi", "aperitivo", "cocktails"],
  },
  outdoors: {
    categories: ["parks", "sights"],
    tags: ["views", "sunset", "walking", "waterfront", "nature", "beach"],
  },
  night_out: {
    categories: ["nightlife", "restaurants"],
    tags: ["nightlife", "cocktails", "wine", "music", "late", "fado", "dinner"],
  },
};

export function getSpotlightPois(
  pois: POI[],
  spotlight: DiscoverySpotlight,
  tasteProfile?: Partial<TasteProfile> | null,
  limit = 10
) {
  return [...pois]
    .sort((left, right) => scorePoiForSpotlight(right, spotlight, tasteProfile) - scorePoiForSpotlight(left, spotlight, tasteProfile))
    .slice(0, limit);
}

export function getSpotlightSummary(spotlight: DiscoverySpotlight, city: string, count: number) {
  switch (spotlight) {
    case "best_match":
      return `Top profile-matched picks in ${city}.`;
    case "iconic":
      return `${count} must-do landmarks and classic city stops.`;
    case "local_gems":
      return `${count} lower-key places with more local character.`;
    case "easy_booking":
      return `${count} stops you can lock in quickly from the app.`;
    case "food":
      return `${count} food-led picks for markets, coffee, and dinner.`;
    case "outdoors":
      return `${count} open-air picks for views, parks, and walking.`;
    case "night_out":
      return `${count} evening picks for drinks, dinner, and energy.`;
    default:
      return `Recommended places for ${city}.`;
  }
}

function scorePoiForSpotlight(
  poi: POI,
  spotlight: DiscoverySpotlight,
  tasteProfile?: Partial<TasteProfile> | null
) {
  const baseScore = scorePoiForTasteProfile(poi, tasteProfile);
  const signal = SPOTLIGHT_SIGNAL_MAP[spotlight];
  const tags = poi.tags ?? [];

  let score = baseScore;

  if (spotlight === "easy_booking") {
    score += poi.isBookable ? 4 : -2;
  }

  if (signal.categories?.includes(poi.category)) {
    score += 2.6;
  }

  score += tags.filter((tag) => signal.tags?.includes(tag)).length * 1.25;

  if (spotlight === "best_match") {
    score += poi.isBookable ? 0.4 : 0;
  }

  if (spotlight === "iconic" && tags.some((tag) => ["iconic", "landmark", "gaudi"].includes(tag))) {
    score += 1.8;
  }

  if (spotlight === "local_gems" && tags.some((tag) => ["hidden_gems", "local"].includes(tag))) {
    score += 2.2;
  }

  if (spotlight === "night_out" && poi.category === "nightlife") {
    score += 1.8;
  }

  if (spotlight === "food" && poi.category === "restaurants") {
    score += 1.4;
  }

  return Math.round(score * 100) / 100;
}
