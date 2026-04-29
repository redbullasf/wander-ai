import { getPoiCity } from "@/lib/pois/mock-data";
import { getBookingRuntimeMode } from "@/lib/bookings/runtime";
import { BookingAutomationMode, POI } from "@/types";

export interface BookingAutomationPolicy {
  mode: BookingAutomationMode;
  headline: string;
  description: string;
  ctaLabel: string;
  handoffUrl?: string;
}

export function getBookingAutomationPolicy(poi: POI): BookingAutomationPolicy {
  const mode = poi.bookingMode ?? inferBookingMode(poi);
  const runtimeMode = getBookingRuntimeMode();

  if (mode === "agent_managed") {
    return {
      mode,
      headline: runtimeMode === "live" ? "Live agent attempt" : "Agent-managed flow",
      description:
        runtimeMode === "live"
          ? "This stop fits the no-upfront-payment path. WanderAI can send it to the live booking-site worker when one is configured, then keep proof tracking open until confirmation evidence arrives."
          : "This stop fits the no-upfront-payment path, but WanderAI currently runs that path in simulation mode and logs the full run instead of contacting the venue directly.",
      ctaLabel: runtimeMode === "live" ? "Start live attempt" : "Run booking flow",
    };
  }

  return {
    mode,
    headline: "Payment required on partner site",
    description: "This stop usually needs payment or ticket confirmation on the venue's own site. WanderAI will save the stop and hand you back a direct link to finish it yourself.",
    ctaLabel: "Open booking link",
    handoffUrl: getBookingTargetUrl(poi),
  };
}

function inferBookingMode(poi: POI): BookingAutomationMode {
  if (["restaurants", "cafes", "nightlife"].includes(poi.category)) {
    return "agent_managed";
  }

  return "user_payment_required";
}

export function getBookingTargetUrl(poi: POI) {
  if (poi.bookingPlatform) {
    return poi.bookingPlatform;
  }

  const city = getPoiCity(poi.id);
  const query = [poi.name, city, "official booking"].filter(Boolean).join(" ");
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}
