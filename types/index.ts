export interface TasteProfile {
  travelStyle: "relaxed" | "balanced" | "packed";
  interests: string[];
  budget: "budget" | "midrange" | "luxury";
  cuisineTypes: string[];
  dietaryNeeds: string[];
  streetFood: boolean;
  walkingComfort: "1km" | "3km" | "5km+";
  accessibilityNeeds: string[];
  groupContext: "solo" | "couple" | "family" | "friends";
  pace: "early_bird" | "late_riser";
  spontaneity: "love_surprises" | "plan_everything" | "mix";
}

export interface POI {
  id: string;
  externalId?: string;
  name: string;
  category: string;
  subcategories?: string[];
  lat: number;
  lng: number;
  address?: string;
  description?: string;
  aiDescription?: string;
  photos?: string[];
  rating?: number;
  priceLevel?: number;
  openingHours?: Record<string, string>;
  isBookable: boolean;
  bookingMode?: BookingAutomationMode;
  bookingPlatform?: string;
  bookingEmail?: string;
  tags?: string[];
  estimatedPrice?: number;
}

export interface JourneyStop {
  id: string;
  journeyId: string;
  poiId: string;
  poi: POI;
  orderIndex: number;
  estimatedArrival?: string;
  estimatedDurationMin: number;
  notes?: string;
  booking?: BookingRecord;
}

export interface Journey {
  id: string;
  tripId: string;
  dayNumber: number;
  timeOfDay: string;
  title: string;
  source?: "manual" | "ai" | "discover";
  createdAt?: string;
  stops: JourneyStop[];
  routePolyline?: any;
}

export interface Trip {
  id: string;
  userId: string;
  city: string;
  country: string;
  hotelLat?: number;
  hotelLng?: number;
  hotelName?: string;
  startDate?: string;
  endDate?: string;
  status: "draft" | "active" | "completed";
  journeys: Journey[];
}

export interface TravelerBookingProfile {
  fullName: string;
  email: string;
  phone: string;
  specialRequests?: string;
}

export interface BookingEvidence {
  source: "agent_attempt" | "manual_email" | "partner_site" | "venue_email";
  providerReference?: string;
  confirmationEmail?: string;
  emailSubject?: string;
  notes?: string;
  confirmedAt?: string;
}

export type BookingProofStatus = "not_started" | "proof_pending" | "confirmed" | "handoff_required";
export type BookingExecutionMode = "simulation" | "live_agent" | "partner_handoff";

export interface BookingDebugInfo {
  requestId: string;
  executionMode: BookingExecutionMode;
  outboundAttempted: boolean;
  outboundMethod?: "none" | "openai_responses" | "booking_webhook" | "partner_link" | "venue_email";
  outboundTarget?: string | null;
  terminalLogged: boolean;
  browserConsoleSuggested: boolean;
  startedAt: string;
  completedAt: string;
  note: string;
}

export interface BookingRecord {
  id: string;
  journeyStopId: string;
  userId: string;
  poiId: string;
  status: "pending" | "proof_pending" | "confirmed" | "cancelled" | "action_required";
  datetime: string;
  partySize: number;
  referenceNumber?: string;
  platform?: string;
  automationMode?: BookingAutomationMode;
  amount?: number;
  currency?: string;
  serviceFee?: number;
  handoffUrl?: string;
  handoffLabel?: string;
  traveler?: TravelerBookingProfile;
  proofStatus?: BookingProofStatus;
  evidence?: BookingEvidence;
}

export interface MapRoute {
  poiIds: string[];
  label?: string;
  travelMode?: "walking" | "transit" | "driving";
  durationMin?: number;
  distanceKm?: number;
  source?: "journey" | "ai";
}

export interface AgentTraceStep {
  scope: "planner" | "booking";
  title: string;
  detail: string;
  status: "running" | "success" | "action_required" | "info" | "error";
}

export interface AgentActivityEvent extends AgentTraceStep {
  id: string;
  tripId: string;
  timestamp: string;
  runId?: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  toolCalls?: any;
  mapActions?: {
    highlightPois?: string[];
    drawRoute?: MapRoute;
    addToJourneyPoiIds?: string[];
    replaceJourney?: boolean;
    journeyTitle?: string;
    journeySource?: Journey["source"];
  } | null;
  agentTrace?: AgentTraceStep[];
  timestamp: string;
}

export interface CuratedItinerary {
  id: string;
  city: string;
  title: string;
  description: string;
  coverImage?: string;
  durationDays: number;
  estimatedCost?: string;
  walkingKm?: number;
  poiIds: string[];
}

export type BookingAutomationMode = "agent_managed" | "user_payment_required";
