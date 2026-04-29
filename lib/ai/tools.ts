export const claudeTools = [
  {
    name: "search_pois",
    description: "Search for points of interest near a location",
    input_schema: {
      type: "object" as const,
      properties: {
        query: { type: "string" as const },
        latitude: { type: "number" as const },
        longitude: { type: "number" as const },
        radius_meters: { type: "integer" as const },
        category: { type: "string" as const, enum: ["sights","restaurants","museums","parks","nightlife","shopping","cafes"] },
        price_level_max: { type: "integer" as const },
        open_now: { type: "boolean" as const },
      },
      required: ["query", "latitude", "longitude"],
    },
  },
  {
    name: "create_journey",
    description: "Create a new journey from a list of POI IDs",
    input_schema: {
      type: "object" as const,
      properties: {
        title: { type: "string" as const },
        poi_ids: { type: "array" as const, items: { type: "string" as const } },
        day_number: { type: "integer" as const },
        time_of_day: { type: "string" as const, enum: ["morning","afternoon","evening","full_day"] },
        transport_mode: { type: "string" as const, enum: ["walking", "transit", "driving"] },
      },
      required: ["title", "poi_ids"],
    },
  },
  {
    name: "modify_journey",
    description: "Modify an existing journey",
    input_schema: {
      type: "object" as const,
      properties: {
        journey_id: { type: "string" as const },
        action: { type: "string" as const, enum: ["add_stop","remove_stop","reorder","optimise_route"] },
        params: { type: "object" as const },
      },
      required: ["journey_id", "action"],
    },
  },
  {
    name: "get_booking_options",
    description: "Fetch booking availability for a place",
    input_schema: {
      type: "object" as const,
      properties: {
        poi_id: { type: "string" as const },
        date: { type: "string" as const },
        party_size: { type: "integer" as const },
      },
      required: ["poi_id", "date", "party_size"],
    },
  },
  {
    name: "book_poi",
    description: "Place a stubbed booking for a POI",
    input_schema: {
      type: "object" as const,
      properties: {
        poi_id: { type: "string" as const },
        datetime: { type: "string" as const },
        party_size: { type: "integer" as const },
        special_requests: { type: "string" as const },
      },
      required: ["poi_id", "datetime", "party_size"],
    },
  },
];
