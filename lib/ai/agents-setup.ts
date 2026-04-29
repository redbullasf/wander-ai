export function getAgentRuntimeConfig() {
  return {
    enabled: process.env.OPENAI_AGENT_ENABLED === "true",
    provider: process.env.AI_PROVIDER ?? "anthropic",
    model: process.env.OPENAI_MODEL ?? null,
    hasOpenAIApiKey: Boolean(process.env.OPENAI_API_KEY),
  };
}

export const agentRuntimeReady = false;

export const futureAgentBlueprints = {
  tripConcierge: {
    label: "Trip Concierge",
    description: "Future orchestrator for planning, pricing, and reservations.",
    tools: ["search_pois", "create_journey", "modify_journey", "get_booking_options", "book_poi"],
  },
  bookingAgent: {
    label: "Booking Agent",
    description: "Future agent for booking multiple stops, handling retries, and handing back partner-site payment links when needed.",
    tools: ["get_booking_options", "book_poi"],
  },
};

export const openAISetupNotes = {
  defaultProvider: "anthropic",
  switchEnvVar: "AI_PROVIDER",
  openAIModelEnvVar: "OPENAI_MODEL",
  openAIApiKeyEnvVar: "OPENAI_API_KEY",
  futureAgentSdkEnvVar: "OPENAI_AGENT_ENABLED",
  bookingPolicy: {
    agentManagedCategories: ["restaurants", "cafes", "nightlife"],
    userPaymentCategories: ["sights", "museums"],
  },
};
