import { buildRouteFromPois, getPoiDistanceKm } from "@/lib/maps/route-utils";
import { getRecommendationSummary, scorePoiForTasteProfile } from "@/lib/pois/recommendations";
import { AgentTraceStep, Journey, POI, TasteProfile } from "@/types";

interface PlannerInput {
  city: string;
  message: string;
  pois: POI[];
  tasteProfile?: Partial<TasteProfile>;
  journeys?: Journey[];
}

interface RouteSlot {
  category?: string;
  tags?: string[];
}

interface RouteBlueprint {
  desiredStops: number;
  slots: RouteSlot[];
}

export function buildPlannerResult({
  city,
  message,
  pois,
  tasteProfile,
  journeys,
}: PlannerInput) {
  const lower = String(message ?? "").toLowerCase();
  const routePois = buildPlannerRoute(pois, lower, tasteProfile);
  const shouldDrawRoute = routePois.length >= 2;
  const shouldAddToJourney =
    lower.includes("plan") ||
    lower.includes("route") ||
    lower.includes("itinerary") ||
    lower.includes("walk") ||
    lower.includes("afternoon") ||
    lower.includes("day") ||
    lower.includes("tonight") ||
    lower.includes("dinner") ||
    lower.includes("evening");

  const drawRoute = shouldDrawRoute ? buildRouteFromPois(routePois, buildRouteLabel(lower, routePois, city)) : null;
  const highlighted = routePois.length ? routePois : pickHighlights(pois, lower, tasteProfile);
  const plannerSummary = buildPlannerSummary(city, lower, highlighted, routePois, tasteProfile, journeys);
  const fallbackReply = buildFallbackReply(city, lower, highlighted, routePois, tasteProfile, journeys);
  const agentTrace = buildPlannerTrace({
    city,
    prompt: message,
    shouldAddToJourney,
    highlighted,
    routePois,
    drawRoute,
  });

  return {
    fallbackReply,
    plannerSummary,
    routePois,
    highlighted,
    agentTrace,
    mapActions: {
      highlightPois: highlighted.map((poi) => poi.id),
      addToJourneyPoiIds: shouldAddToJourney ? routePois.map((poi) => poi.id) : undefined,
      replaceJourney: shouldAddToJourney && routePois.length > 0,
      journeyTitle: drawRoute?.label ?? `AI route in ${city}`,
      journeySource: "ai",
      drawRoute: drawRoute ?? undefined,
    },
  };
}

function buildPlannerSummary(
  city: string,
  lower: string,
  highlighted: POI[],
  routePois: POI[],
  tasteProfile: Partial<TasteProfile> | undefined,
  journeys?: Journey[]
) {
  return [
    `City: ${city}`,
    `User intent: ${lower}`,
    `Taste profile summary: ${getRecommendationSummary(tasteProfile)}`,
    `Current journey stops: ${journeys?.[0]?.stops?.map((stop) => stop.poi.name).join(" -> ") || "none"}`,
    `Highlighted POIs: ${highlighted.map((poi) => poi.name).join(" | ") || "none"}`,
    `Draft route: ${routePois.map((poi) => poi.name).join(" -> ") || "none"}`,
  ].join("\n");
}

function buildFallbackReply(
  city: string,
  lower: string,
  highlighted: POI[],
  routePois: POI[],
  tasteProfile: Partial<TasteProfile> | undefined,
  journeys?: Journey[]
) {
  const fitLine = buildFitLine(lower, tasteProfile);

  if (routePois.length >= 2) {
    return `I mapped out a ${fitLine} route for ${city} and pushed it onto your map.\n\n` +
      routePois.map((poi, index) => `${index + 1}. **${poi.name}** — ${poi.description}`).join("\n") +
      `\n\nI made it your current route and kept any earlier journey versions saved in history so you can switch back any time.`;
  }

  if (lower.includes("museum") || lower.includes("art") || lower.includes("culture")) {
    return `Here are the cultural highlights I surfaced for ${city}:\n\n` + highlighted.map((poi) => `• **${poi.name}** — ${poi.description}`).join("\n");
  }

  if (lower.includes("food") || lower.includes("restaurant") || lower.includes("eat") || lower.includes("tapas")) {
    return `These are the best food-led picks I highlighted in ${city}:\n\n` + highlighted.map((poi) => `• **${poi.name}** — ${poi.description}`).join("\n");
  }

  return `I highlighted a strong set of ${fitLine} options in ${city}. Try asking me for a walk, food crawl, culture route, or evening plan and I’ll draw the full path for you.`;
}

function buildPlannerRoute(pois: POI[], lower: string, tasteProfile?: Partial<TasteProfile>): POI[] {
  if (!pois.length) {
    return [];
  }

  const blueprint = getRouteBlueprint(lower, tasteProfile);
  const ranked = [...pois].sort((left, right) => scorePoiForMessage(right, lower, tasteProfile) - scorePoiForMessage(left, lower, tasteProfile));
  const pickedIds = new Set<string>();
  const route: POI[] = [];
  let previousPoi: POI | null = null;

  for (const slot of blueprint.slots.slice(0, blueprint.desiredStops)) {
    const candidate = ranked
      .filter((poi) => !pickedIds.has(poi.id))
      .sort(
        (left, right) =>
          scorePoiForRouteSlot(right, slot, lower, tasteProfile, previousPoi) -
          scorePoiForRouteSlot(left, slot, lower, tasteProfile, previousPoi)
      )[0];

    if (!candidate) {
      continue;
    }

    route.push(candidate);
    pickedIds.add(candidate.id);
    previousPoi = candidate;
  }

  while (route.length < blueprint.desiredStops) {
    const candidate = ranked
      .filter((poi) => !pickedIds.has(poi.id))
      .sort((left, right) => {
        const leftScore = scorePoiForMessage(left, lower, tasteProfile) - getDistancePenalty(previousPoi, left);
        const rightScore = scorePoiForMessage(right, lower, tasteProfile) - getDistancePenalty(previousPoi, right);
        return rightScore - leftScore;
      })[0];

    if (!candidate) {
      break;
    }

    route.push(candidate);
    pickedIds.add(candidate.id);
    previousPoi = candidate;
  }

  return route.slice(0, blueprint.desiredStops);
}

function pickHighlights(pois: POI[], lower: string, tasteProfile?: Partial<TasteProfile>) {
  return [...pois]
    .sort((left, right) => scorePoiForMessage(right, lower, tasteProfile) - scorePoiForMessage(left, lower, tasteProfile))
    .slice(0, 4);
}

function getRouteBlueprint(lower: string, tasteProfile?: Partial<TasteProfile>): RouteBlueprint {
  const compactRoute = lower.includes("quick") || lower.includes("compact") || lower.includes("low-walking");

  if ((lower.includes("iconic") || lower.includes("landmark")) && (lower.includes("dinner") || lower.includes("food"))) {
    return {
      desiredStops: compactRoute ? 3 : 4,
      slots: [
        { category: "sights", tags: ["iconic", "landmark", "gaudi", "views"] },
        { category: "sights", tags: ["historic", "walking", "views"] },
        { category: "cafes", tags: ["coffee", "market", "local"] },
        { category: "restaurants", tags: ["dinner", "food", "wine", "tapas", "sushi", "aperitivo"] },
      ],
    };
  }

  if (lower.includes("museum") || lower.includes("art") || lower.includes("culture")) {
    return {
      desiredStops: compactRoute ? 3 : 4,
      slots: [
        { category: "museums", tags: ["art", "museum", "culture", "architecture"] },
        { category: "sights", tags: ["historic", "landmark", "architecture"] },
        { category: "cafes", tags: ["coffee", "local"] },
        { category: "restaurants", tags: ["food", "wine", "dinner"] },
      ],
    };
  }

  if (lower.includes("night") || lower.includes("cocktail") || lower.includes("bar")) {
    return {
      desiredStops: compactRoute ? 3 : 4,
      slots: [
        { category: "sights", tags: ["views", "iconic", "walking"] },
        { category: "restaurants", tags: ["food", "dinner", "market"] },
        { category: "nightlife", tags: ["cocktails", "wine", "music", "fado", "late"] },
        { category: "nightlife", tags: ["views", "cocktails", "local"] },
      ],
    };
  }

  if (lower.includes("hidden") || lower.includes("local")) {
    return {
      desiredStops: compactRoute ? 3 : 4,
      slots: [
        { category: "cafes", tags: ["hidden_gems", "local", "coffee"] },
        { category: "sights", tags: ["local", "walking", "historic"] },
        { category: "restaurants", tags: ["local", "food", "market"] },
        { category: "shopping", tags: ["design", "market", "local"] },
      ],
    };
  }

  if (lower.includes("shopping") || lower.includes("design") || lower.includes("boutique")) {
    return {
      desiredStops: compactRoute ? 3 : 4,
      slots: [
        { category: "shopping", tags: ["shopping", "design", "market"] },
        { category: "cafes", tags: ["coffee", "design", "local"] },
        { category: "restaurants", tags: ["food", "dinner"] },
        { category: "sights", tags: ["walking", "views"] },
      ],
    };
  }

  if (lower.includes("sunset") || lower.includes("walk") || lower.includes("outside") || lower.includes("nature")) {
    return {
      desiredStops: compactRoute ? 3 : 4,
      slots: [
        { category: "parks", tags: ["views", "sunset", "walking", "park"] },
        { category: "sights", tags: ["views", "walking", "waterfront"] },
        { category: "cafes", tags: ["coffee", "local"] },
        { category: "restaurants", tags: ["dinner", "food", "wine"] },
      ],
    };
  }

  if (tasteProfile?.interests?.includes("food")) {
    return {
      desiredStops: compactRoute ? 3 : 4,
      slots: [
        { category: "restaurants", tags: ["food", "market", "dinner"] },
        { category: "cafes", tags: ["coffee", "market", "local"] },
        { category: "sights", tags: ["iconic", "walking", "views"] },
        { category: "restaurants", tags: ["wine", "cocktails", "food"] },
      ],
    };
  }

  if (tasteProfile?.interests?.includes("art") || tasteProfile?.interests?.includes("history")) {
    return {
      desiredStops: compactRoute ? 3 : 4,
      slots: [
        { category: "museums", tags: ["art", "museum", "history", "culture"] },
        { category: "sights", tags: ["landmark", "history", "architecture"] },
        { category: "cafes", tags: ["coffee", "local"] },
        { category: "restaurants", tags: ["food", "dinner"] },
      ],
    };
  }

  return {
    desiredStops: compactRoute ? 3 : 4,
    slots: [
      { category: "sights", tags: ["iconic", "landmark", "views"] },
      { category: "museums", tags: ["culture", "history", "art"] },
      { category: "cafes", tags: ["coffee", "market", "local"] },
      { category: "restaurants", tags: ["food", "dinner", "wine"] },
    ],
  };
}

function scorePoiForRouteSlot(
  poi: POI,
  slot: RouteSlot,
  lower: string,
  tasteProfile: Partial<TasteProfile> | undefined,
  previousPoi: POI | null
) {
  let score = scorePoiForMessage(poi, lower, tasteProfile);
  const tags = poi.tags ?? [];

  if (slot.category && poi.category === slot.category) {
    score += 3.1;
  }

  score += tags.filter((tag) => slot.tags?.includes(tag)).length * 1.35;
  score -= getDistancePenalty(previousPoi, poi);

  return Math.round(score * 100) / 100;
}

function scorePoiForMessage(poi: POI, lower: string, tasteProfile?: Partial<TasteProfile>) {
  const tags = poi.tags ?? [];
  let score = scorePoiForTasteProfile(poi, tasteProfile);

  if (lower.includes("iconic") || lower.includes("landmark")) {
    if (poi.category === "sights" || poi.category === "museums") score += 2.3;
    if (tags.some((tag) => ["iconic", "landmark", "gaudi", "architecture", "views"].includes(tag))) score += 2.4;
  }

  if (lower.includes("food") || lower.includes("restaurant") || lower.includes("eat") || lower.includes("dinner") || lower.includes("tapas")) {
    if (poi.category === "restaurants") score += 2.7;
    if (poi.category === "cafes") score += 1.4;
    if (tags.some((tag) => ["food", "market", "dinner", "wine", "tapas", "sushi", "aperitivo", "cocktails"].includes(tag))) score += 1.9;
  }

  if (lower.includes("coffee") || lower.includes("cafe") || lower.includes("brunch")) {
    if (poi.category === "cafes") score += 2.6;
    if (tags.some((tag) => ["coffee", "local", "hidden_gems"].includes(tag))) score += 1.7;
  }

  if (lower.includes("museum") || lower.includes("art") || lower.includes("culture") || lower.includes("history")) {
    if (poi.category === "museums" || poi.category === "sights") score += 2.4;
    if (tags.some((tag) => ["art", "museum", "culture", "history", "historic", "architecture", "ancient"].includes(tag))) score += 1.8;
  }

  if (lower.includes("hidden") || lower.includes("local")) {
    if (tags.some((tag) => ["hidden_gems", "local", "market", "walking"].includes(tag))) score += 2.6;
    if (poi.category === "cafes" || poi.category === "restaurants" || poi.category === "shopping") score += 0.8;
  }

  if (lower.includes("night") || lower.includes("bar") || lower.includes("cocktail")) {
    if (poi.category === "nightlife") score += 2.6;
    if (poi.category === "restaurants") score += 1.2;
    if (tags.some((tag) => ["nightlife", "cocktails", "wine", "music", "fado", "late"].includes(tag))) score += 1.8;
  }

  if (lower.includes("shopping") || lower.includes("design") || lower.includes("boutique")) {
    if (poi.category === "shopping") score += 2.6;
    if (tags.some((tag) => ["shopping", "design", "market", "local"].includes(tag))) score += 1.6;
  }

  if (lower.includes("sunset") || lower.includes("walk") || lower.includes("outside") || lower.includes("nature")) {
    if (poi.category === "parks" || poi.category === "sights") score += 2.2;
    if (tags.some((tag) => ["views", "sunset", "walking", "park", "waterfront", "beach"].includes(tag))) score += 1.9;
  }

  if (lower.includes("book") || lower.includes("booking") || lower.includes("reserve")) {
    score += poi.isBookable ? 2.2 : -0.4;
  }

  if (lower.includes("family")) {
    if (poi.category === "parks" || tags.includes("family")) score += 1.8;
    if (poi.category === "nightlife") score -= 1.9;
  }

  if (lower.includes("romantic") || lower.includes("date")) {
    if (tags.some((tag) => ["sunset", "views", "wine", "cocktails", "fine_dining"].includes(tag))) score += 2;
  }

  if (lower.includes("compact") || lower.includes("low-walking")) {
    if (tags.includes("walking")) score -= 1.1;
    if (tags.some((tag) => ["landmark", "local", "market"].includes(tag))) score += 0.8;
  }

  return Math.round(score * 100) / 100;
}

function getDistancePenalty(previousPoi: POI | null, candidate: POI) {
  if (!previousPoi) {
    return 0;
  }

  return getPoiDistanceKm(previousPoi, candidate) * 0.55;
}

function buildFitLine(lower: string, tasteProfile?: Partial<TasteProfile>) {
  if (lower.includes("hidden") || tasteProfile?.interests?.includes("hidden_gems")) {
    return "local-first";
  }
  if (lower.includes("food") || tasteProfile?.interests?.includes("food")) {
    return "food-led";
  }
  if (lower.includes("culture") || lower.includes("museum") || tasteProfile?.interests?.includes("history")) {
    return "culture-heavy";
  }
  if (lower.includes("night") || tasteProfile?.interests?.includes("nightlife")) {
    return "night-out";
  }
  return "balanced";
}

function buildRouteLabel(lower: string, routePois: POI[], city: string) {
  if (lower.includes("sunset")) {
    return `${city} sunset route`;
  }

  if (lower.includes("hidden") || lower.includes("local")) {
    return `${city} local gems route`;
  }

  if (lower.includes("shopping")) {
    return `${city} shopping route`;
  }

  if (lower.includes("food") || lower.includes("restaurant") || lower.includes("dinner")) {
    return `${city} iconic sight + dinner route`;
  }

  if (lower.includes("museum") || lower.includes("art") || lower.includes("culture")) {
    return `${city} culture route`;
  }

  if (lower.includes("night") || lower.includes("bar") || lower.includes("cocktail")) {
    return `${city} evening route`;
  }

  return routePois.length >= 4 ? `${city} signature route` : `${city} quick route`;
}

function buildPlannerTrace({
  city,
  prompt,
  shouldAddToJourney,
  highlighted,
  routePois,
  drawRoute,
}: {
  city: string;
  prompt: string;
  shouldAddToJourney: boolean;
  highlighted: POI[];
  routePois: POI[];
  drawRoute: ReturnType<typeof buildRouteFromPois> | null;
}): AgentTraceStep[] {
  const trace: AgentTraceStep[] = [
    {
      scope: "planner",
      status: "running",
      title: "Planner run started",
      detail: `Reading your ${city} request: "${prompt}".`,
    },
  ];

  trace.push({
    scope: "planner",
    status: "info",
    title: "Intent matched",
    detail: `Detected a ${inferPlannerIntent(prompt.toLowerCase())} planning request and ranked city places against it.`,
  });

  if (routePois.length) {
    trace.push({
      scope: "planner",
      status: "success",
      title: "Stops selected",
      detail: routePois.map((poi) => poi.name).join(" -> "),
    });
  } else if (highlighted.length) {
    trace.push({
      scope: "planner",
      status: "info",
      title: "Highlights surfaced",
      detail: highlighted.map((poi) => poi.name).join(" -> "),
    });
  }

  if (drawRoute) {
    trace.push({
      scope: "planner",
      status: "success",
      title: "Route drawn on map",
      detail: `${drawRoute.poiIds.length} stops across ${drawRoute.distanceKm ?? 0} km and ${drawRoute.durationMin ?? 0} minutes.`,
    });
  }

  if (shouldAddToJourney && routePois.length) {
    trace.push({
      scope: "planner",
      status: "success",
      title: "Journey updated",
      detail: `Added ${routePois.length} stop${routePois.length === 1 ? "" : "s"} into the current journey panel.`,
    });
  }

  return trace;
}

function inferPlannerIntent(lower: string) {
  if (lower.includes("food") || lower.includes("dinner") || lower.includes("restaurant")) {
    return "food-led";
  }
  if (lower.includes("museum") || lower.includes("art") || lower.includes("culture")) {
    return "culture";
  }
  if (lower.includes("night") || lower.includes("bar") || lower.includes("cocktail")) {
    return "night-out";
  }
  if (lower.includes("hidden") || lower.includes("local")) {
    return "local-gems";
  }
  if (lower.includes("shopping") || lower.includes("design")) {
    return "shopping";
  }
  if (lower.includes("walk") || lower.includes("sunset") || lower.includes("outside")) {
    return "walking";
  }
  return "general";
}
