import { TasteProfile } from "@/types";

export function getChatPromptSuggestions(city: string, tasteProfile?: Partial<TasteProfile> | null) {
  const prompts = new Set<string>();
  const topInterest = tasteProfile?.interests?.[0];

  if (topInterest === "food") {
    prompts.add(`Plan a food-first evening in ${city} with one iconic stop`);
  }

  if (topInterest === "art" || topInterest === "history") {
    prompts.add(`Give me a culture-heavy route through ${city}`);
  }

  if (topInterest === "nightlife") {
    prompts.add(`Build a night route in ${city} with cocktails and a late dinner`);
  }

  if (topInterest === "hidden_gems") {
    prompts.add(`Show me a local hidden gems route in ${city}`);
  }

  if (tasteProfile?.groupContext === "couple") {
    prompts.add(`Plan a romantic sunset route in ${city} with dinner`);
  }

  if (tasteProfile?.groupContext === "family") {
    prompts.add(`Create an easy family-friendly route in ${city} with a park and food`);
  }

  if (tasteProfile?.walkingComfort === "1km") {
    prompts.add(`Find me a compact low-walking route in ${city}`);
  }

  if (tasteProfile?.spontaneity === "plan_everything") {
    prompts.add(`Plan a booking-ready afternoon in ${city} with clear stops`);
  }

  prompts.add(`Find a route with one iconic sight and dinner in ${city}`);
  prompts.add(`Plan a sunset walk with food in ${city}`);
  prompts.add(`Build a low-key hidden gems route in ${city}`);
  prompts.add(`Give me a culture-heavy afternoon in ${city}`);

  return Array.from(prompts).slice(0, 4);
}
