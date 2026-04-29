import { POI, TasteProfile } from "@/types";

const INTEREST_SIGNALS: Record<string, { categories?: string[]; tags?: string[] }> = {
  history: {
    categories: ["sights", "museums"],
    tags: ["history", "historic", "ancient", "culture", "landmark", "architecture", "temple", "shrine"],
  },
  food: {
    categories: ["restaurants", "cafes"],
    tags: ["food", "market", "tapas", "coffee", "sushi", "dinner", "wine", "aperitivo", "cocktails"],
  },
  nature: {
    categories: ["parks", "sights"],
    tags: ["nature", "outdoors", "beach", "park", "sunset", "views", "waterfront", "garden"],
  },
  nightlife: {
    categories: ["nightlife", "restaurants"],
    tags: ["nightlife", "music", "bars", "late", "cocktails", "wine", "fado"],
  },
  shopping: {
    categories: ["shopping"],
    tags: ["shopping", "design", "market"],
  },
  art: {
    categories: ["museums", "sights"],
    tags: ["art", "museum", "architecture", "design", "culture", "music", "immersive", "modern"],
  },
  adventure: {
    categories: ["parks", "sights"],
    tags: ["walking", "views", "outdoors", "transport", "observation", "beach"],
  },
  hidden_gems: {
    categories: ["cafes", "restaurants", "sights"],
    tags: ["hidden_gems", "local", "walking", "neighborhood", "market"],
  },
};

const LABELS = {
  budget: {
    budget: "budget-friendly",
    midrange: "mid-range",
    luxury: "luxury",
  },
  groupContext: {
    solo: "solo-friendly",
    couple: "couple-ready",
    family: "family-friendly",
    friends: "great for groups",
  },
  interests: {
    history: "history",
    food: "food",
    nature: "nature",
    nightlife: "nightlife",
    shopping: "shopping",
    art: "art",
    adventure: "adventure",
    hidden_gems: "hidden gems",
  },
} as const;

export function getRecommendedPois(pois: POI[], tasteProfile?: Partial<TasteProfile> | null) {
  return [...pois].sort((left, right) => {
    const scoreDelta = scorePoiForTasteProfile(right, tasteProfile) - scorePoiForTasteProfile(left, tasteProfile);
    if (scoreDelta !== 0) {
      return scoreDelta;
    }

    return (right.rating ?? 0) - (left.rating ?? 0);
  });
}

export function scorePoiForTasteProfile(poi: POI, tasteProfile?: Partial<TasteProfile> | null) {
  let score = poi.rating ?? 4;
  const tags = poi.tags ?? [];

  if (poi.isBookable) {
    score += 0.35;
  }

  for (const interest of tasteProfile?.interests ?? []) {
    const signal = INTEREST_SIGNALS[interest];
    if (!signal) {
      continue;
    }

    if (signal.categories?.includes(poi.category)) {
      score += 2.6;
    }

    score += tags.filter((tag) => signal.tags?.includes(tag)).length * 1.05;
  }

  switch (tasteProfile?.budget) {
    case "budget":
      score += poi.priceLevel === 1 ? 2 : poi.priceLevel === 2 ? 0.9 : -1.1;
      break;
    case "midrange":
      score += poi.priceLevel === 2 ? 1.8 : poi.priceLevel === 1 ? 0.7 : 0.4;
      break;
    case "luxury":
      score += poi.priceLevel === 3 ? 2.1 : poi.priceLevel === 2 ? 1 : -0.2;
      break;
  }

  switch (tasteProfile?.groupContext) {
    case "family":
      if (poi.category === "parks" || poi.category === "sights" || tags.includes("family")) {
        score += 1.7;
      }
      if (poi.category === "nightlife") {
        score -= 1.8;
      }
      break;
    case "couple":
      if (tags.some((tag) => ["sunset", "views", "cocktails", "wine", "fine_dining"].includes(tag))) {
        score += 1.7;
      }
      break;
    case "friends":
      if (poi.category === "nightlife" || poi.category === "restaurants") {
        score += 1.5;
      }
      break;
    case "solo":
      if (poi.category === "cafes" || poi.category === "museums" || tags.includes("local")) {
        score += 1.4;
      }
      break;
  }

  switch (tasteProfile?.travelStyle) {
    case "relaxed":
      if (poi.category === "parks" || poi.category === "cafes" || tags.includes("views")) {
        score += 1.6;
      }
      break;
    case "packed":
      if (poi.category === "sights" || poi.category === "museums") {
        score += 1.5;
      }
      break;
    default:
      score += 0.2;
  }

  switch (tasteProfile?.pace) {
    case "early_bird":
      if (poi.category === "cafes" || tags.includes("market") || poi.category === "parks") {
        score += 0.9;
      }
      if (poi.category === "nightlife") {
        score -= 0.8;
      }
      break;
    case "late_riser":
      if (poi.category === "nightlife" || tags.includes("dinner")) {
        score += 0.9;
      }
      break;
  }

  switch (tasteProfile?.spontaneity) {
    case "love_surprises":
      if (tags.includes("hidden_gems") || tags.includes("local")) {
        score += 1.3;
      }
      break;
    case "plan_everything":
      if (poi.isBookable || tags.includes("landmark")) {
        score += 0.9;
      }
      break;
  }

  switch (tasteProfile?.walkingComfort) {
    case "1km":
      if (tags.includes("walking")) {
        score -= 0.5;
      }
      break;
    case "5km+":
      if (tags.includes("walking") || tags.includes("views")) {
        score += 0.6;
      }
      break;
  }

  return Math.round(score * 100) / 100;
}

export function getRecommendationReasons(poi: POI, tasteProfile?: Partial<TasteProfile> | null) {
  const reasons: string[] = [];
  const tags = poi.tags ?? [];

  const pushReason = (reason: string) => {
    if (!reasons.includes(reason)) {
      reasons.push(reason);
    }
  };

  for (const interest of tasteProfile?.interests ?? []) {
    const signal = INTEREST_SIGNALS[interest];
    const interestLabel = LABELS.interests[interest as keyof typeof LABELS.interests] ?? interest.replace(/_/g, " ");
    const categoryMatch = signal?.categories?.includes(poi.category);
    const tagMatch = tags.some((tag) => signal?.tags?.includes(tag));

    if (categoryMatch || tagMatch) {
      pushReason(`Strong ${interestLabel} match`);
    }
  }

  switch (tasteProfile?.budget) {
    case "budget":
      if (poi.priceLevel === 1) pushReason("Good for a lighter budget");
      break;
    case "midrange":
      if (poi.priceLevel === 2) pushReason("Comfortable mid-range choice");
      break;
    case "luxury":
      if (poi.priceLevel === 3) pushReason("Worth the splurge");
      break;
  }

  switch (tasteProfile?.groupContext) {
    case "family":
      if (poi.category === "parks" || tags.includes("family")) pushReason("Easy with family");
      break;
    case "couple":
      if (tags.some((tag) => ["sunset", "views", "wine", "cocktails", "fine_dining"].includes(tag))) pushReason("Great for a couple");
      break;
    case "friends":
      if (poi.category === "nightlife" || poi.category === "restaurants") pushReason("Fun with friends");
      break;
    case "solo":
      if (poi.category === "cafes" || tags.includes("local")) pushReason("Easy solo stop");
      break;
  }

  switch (tasteProfile?.travelStyle) {
    case "relaxed":
      if (poi.category === "parks" || poi.category === "cafes" || tags.includes("views")) pushReason("Fits a relaxed pace");
      break;
    case "packed":
      if (poi.category === "sights" || poi.category === "museums") pushReason("High-value sight");
      break;
  }

  switch (tasteProfile?.pace) {
    case "early_bird":
      if (poi.category === "cafes" || tags.includes("market")) pushReason("Good early-day stop");
      break;
    case "late_riser":
      if (poi.category === "nightlife" || tags.includes("dinner")) pushReason("Works well later in the day");
      break;
  }

  if (tasteProfile?.spontaneity === "love_surprises" && (tags.includes("hidden_gems") || tags.includes("local"))) {
    pushReason("Feels like a local find");
  }

  if (tasteProfile?.spontaneity === "plan_everything" && poi.isBookable) {
    pushReason("Easy to lock in");
  }

  if (!reasons.length) {
    if (tags.includes("views")) pushReason("Great city views");
    if (tags.includes("local")) pushReason("Local favorite");
    if (tags.includes("landmark") || tags.includes("iconic")) pushReason("Classic city pick");
  }

  return reasons.slice(0, 3);
}

export function scoreItineraryForTasteProfile(pois: POI[], tasteProfile?: Partial<TasteProfile> | null) {
  if (!pois.length) {
    return 0;
  }

  const averageScore = pois.reduce((sum, poi) => sum + scorePoiForTasteProfile(poi, tasteProfile), 0) / pois.length;
  const varietyBonus = new Set(pois.map((poi) => poi.category)).size * 0.18;
  return Math.round((averageScore + varietyBonus) * 100) / 100;
}

export function getItineraryRecommendationReasons(pois: POI[], tasteProfile?: Partial<TasteProfile> | null) {
  const reasons: string[] = [];

  for (const poi of pois) {
    for (const reason of getRecommendationReasons(poi, tasteProfile)) {
      if (!reasons.includes(reason)) {
        reasons.push(reason);
      }
      if (reasons.length === 3) {
        return reasons;
      }
    }
  }

  return reasons;
}

export function getMatchLabel(score: number) {
  if (score >= 9.5) {
    return "Outstanding Match";
  }
  if (score >= 8.4) {
    return "Strong Match";
  }
  if (score >= 7.2) {
    return "Good Match";
  }
  return "Worth Exploring";
}

export function getRecommendationSummary(tasteProfile?: Partial<TasteProfile> | null) {
  if (!tasteProfile) {
    return "Top city picks based on popularity and rating.";
  }

  const parts: string[] = [];
  const interestLabels = (tasteProfile.interests ?? [])
    .slice(0, 2)
    .map((interest) => LABELS.interests[interest as keyof typeof LABELS.interests] ?? interest.replace(/_/g, " "));

  if (interestLabels.length) {
    parts.push(interestLabels.join(" + "));
  }

  if (tasteProfile.budget) {
    parts.push(LABELS.budget[tasteProfile.budget]);
  }

  if (tasteProfile.groupContext) {
    parts.push(LABELS.groupContext[tasteProfile.groupContext]);
  }

  return parts.length
    ? `Recommended for ${parts.join(" · ")}.`
    : "Top city picks based on your travel style.";
}
