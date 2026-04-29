import { POI } from "@/types";
import { getPoiCity } from "@/lib/pois/mock-data";

const CATEGORY_BASE_PRICE: Record<string, number> = {
  sights: 26,
  restaurants: 34,
  museums: 28,
  parks: 0,
  nightlife: 24,
  shopping: 22,
  cafes: 16,
};

const CITY_CURRENCY: Record<string, string> = {
  Barcelona: "EUR",
  Rome: "EUR",
  Lisbon: "EUR",
  Tokyo: "JPY",
  "New York": "USD",
};

export interface BookingQuote {
  currency: string;
  perPerson: number;
  subtotal: number;
  serviceFee: number;
  total: number;
}

export function estimateBookingQuote(poi: POI, partySize: number): BookingQuote {
  const currency = CITY_CURRENCY[getPoiCity(poi.id) ?? "Barcelona"] ?? "EUR";
  const priceLevel = poi.priceLevel ?? 2;
  const explicitBase = poi.estimatedPrice ?? CATEGORY_BASE_PRICE[poi.category] ?? 24;
  const perPersonRaw = explicitBase * (0.85 + priceLevel * 0.35);
  const perPerson = roundCurrency(perPersonRaw, currency);
  const subtotal = roundCurrency(perPerson * partySize, currency);
  const serviceFee = roundCurrency(Math.max(currency === "JPY" ? 350 : 4, subtotal * 0.08), currency);

  return {
    currency,
    perPerson,
    subtotal,
    serviceFee,
    total: roundCurrency(subtotal + serviceFee, currency),
  };
}

export function estimateJourneyQuote(pois: POI[], partySize: number) {
  const items = pois.map((poi) => ({
    poi,
    quote: estimateBookingQuote(poi, partySize),
  }));
  const currency = items[0]?.quote.currency ?? "EUR";

  return {
    currency,
    items,
    subtotal: items.reduce((sum, item) => sum + item.quote.subtotal, 0),
    serviceFee: items.reduce((sum, item) => sum + item.quote.serviceFee, 0),
    total: items.reduce((sum, item) => sum + item.quote.total, 0),
  };
}

export function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "JPY" ? 0 : 2,
  }).format(amount);
}

function roundCurrency(amount: number, currency: string) {
  if (currency === "JPY") {
    return Math.round(amount);
  }

  return Math.round(amount * 100) / 100;
}
