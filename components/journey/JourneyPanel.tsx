"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { MapPin, Clock, Trash2, Navigation, CreditCard, CheckCircle2, Footprints, Wallet } from "lucide-react";
import { Button } from "../ui/Button";
import { buildGoogleMapsUrl } from "@/lib/maps/directions";
import { useTripStore } from "@/stores/trip-store";
import { JourneyCheckoutModal } from "../booking/JourneyCheckoutModal";
import { estimateBookingQuote, estimateJourneyQuote, formatMoney } from "@/lib/bookings/pricing";
import { buildRouteFromPois } from "@/lib/maps/route-utils";

export function JourneyPanel({ tripId }: { tripId: string }) {
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const trip = useTripStore((state) => state.trips.find((item) => item.id === tripId));
  const activeJourneyId = useTripStore((state) => state.activeJourneyIdByTrip[tripId] ?? null);
  const setActiveJourney = useTripStore((state) => state.setActiveJourney);
  const removeStop = useTripStore((state) => state.removeStop);
  const journey = trip?.journeys.find((item) => item.id === activeJourneyId) ?? trip?.journeys[0];
  const journeyHistory = trip?.journeys ?? [];
  const stops = journey?.stops ?? [];
  const navUrl = buildGoogleMapsUrl(stops.map((stop) => ({ lat: stop.poi.lat, lng: stop.poi.lng, name: stop.poi.name })));
  const bookableStops = stops.filter((stop) => stop.poi.isBookable);
  const unbookedStops = bookableStops.filter((stop) => !stop.booking);
  const proofPendingCount = journey?.stops.filter((stop) => stop.booking?.status === "proof_pending").length ?? 0;
  const confirmedBookingCount = journey?.stops.filter((stop) => stop.booking?.status === "confirmed").length ?? 0;
  const paymentLinkCount = journey?.stops.filter((stop) => stop.booking?.status === "action_required").length ?? 0;
  const hasBookable = bookableStops.length > 0;
  const route = useMemo(
    () => buildRouteFromPois(stops.map((stop) => stop.poi), journey?.title),
    [journey?.title, stops]
  );
  const spend = useMemo(() => estimateJourneyQuote(bookableStops.map((stop) => stop.poi), 2), [bookableStops]);

  if (!journey || stops.length === 0) {
    return (
      <div className="p-6 text-center text-surface-800/40 dark:text-surface-200/40">
        <MapPin className="w-8 h-8 mx-auto mb-2 opacity-40" />
        <p className="text-sm">No stops added yet. Use the map or chat to build your journey!</p>
      </div>
    );
  }

  return (
    <>
    <div className="p-4">
      {journeyHistory.length > 1 && journey ? (
        <div className="mb-4 rounded-2xl border border-surface-200/70 bg-surface-50/80 p-3 dark:border-surface-800 dark:bg-surface-950/60">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-surface-800/35 dark:text-surface-200/35">Saved Routes</p>
              <p className="mt-1 text-xs text-surface-800/50 dark:text-surface-200/50">Tap a route circle to reopen an older version.</p>
            </div>
            <span className="rounded-full bg-white px-2 py-1 text-[11px] font-semibold text-surface-800 shadow-sm dark:bg-surface-900 dark:text-surface-100">
              {journey.source === "ai" ? "AI" : journey.source === "discover" ? "Discover" : "Manual"}
            </span>
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {journeyHistory.map((item, index) => {
              const isActive = item.id === journey.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.title}
                  onClick={() => setActiveJourney(tripId, item.id)}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition ${
                    isActive
                      ? "border-brand-500 bg-brand-500 text-white shadow-md shadow-brand-500/20"
                      : "border-surface-200 bg-white text-surface-800 hover:border-surface-300 dark:border-surface-700 dark:bg-surface-900 dark:text-surface-100 dark:hover:border-surface-600"
                  }`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-sm font-medium">{journey.title}</p>
        </div>
      ) : null}

      <h2 className="font-display font-bold text-lg mb-4">{journey.title}</h2>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-surface-200/70 bg-surface-50/80 p-3 dark:border-surface-800 dark:bg-surface-950/60">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-surface-800/35 dark:text-surface-200/35">
            <Footprints className="h-3.5 w-3.5" />
            Route
          </div>
          <p className="mt-2 text-lg font-semibold">{route ? `${route.distanceKm} km` : "1 stop"}</p>
          <p className="text-xs text-surface-800/50 dark:text-surface-200/50">{route ? `${route.durationMin} min walk` : "Add more stops to map a route"}</p>
        </div>
        <div className="rounded-2xl border border-surface-200/70 bg-surface-50/80 p-3 dark:border-surface-800 dark:bg-surface-950/60">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-surface-800/35 dark:text-surface-200/35">
            <Wallet className="h-3.5 w-3.5" />
            Spend
          </div>
          <p className="mt-2 text-lg font-semibold">{hasBookable ? formatMoney(spend.total, spend.currency) : "No tickets yet"}</p>
          <p className="text-xs text-surface-800/50 dark:text-surface-200/50">{hasBookable ? "Estimated for 2 guests" : "Add bookable stops to estimate costs"}</p>
        </div>
        <div className="rounded-2xl border border-surface-200/70 bg-surface-50/80 p-3 dark:border-surface-800 dark:bg-surface-950/60">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-surface-800/35 dark:text-surface-200/35">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Bookings
          </div>
          <p className="mt-2 text-lg font-semibold">{confirmedBookingCount + proofPendingCount}</p>
          <p className="text-xs text-surface-800/50 dark:text-surface-200/50">
            {confirmedBookingCount
              ? `${confirmedBookingCount} confirmed${proofPendingCount ? ` · ${proofPendingCount} proof pending` : ""}${paymentLinkCount ? ` · ${paymentLinkCount} payment link${paymentLinkCount === 1 ? "" : "s"}` : ""}`
              : proofPendingCount
                ? `${proofPendingCount} proof pending${paymentLinkCount ? ` · ${paymentLinkCount} payment link${paymentLinkCount === 1 ? "" : "s"} ready` : ""}`
                : paymentLinkCount
                  ? `${paymentLinkCount} payment link${paymentLinkCount === 1 ? "" : "s"} ready`
                  : "No booking proof yet"}
          </p>
        </div>
      </div>
      <div className="space-y-0">
        {journey.stops.map((stop, i) => {
          const bookingPreview = stop.poi.isBookable && !stop.booking ? estimateBookingQuote(stop.poi, 2) : null;

          return (
          <div key={stop.id}>
            <div className="flex items-start gap-3 group">
              <div className="flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-brand-500 text-white flex items-center justify-center text-xs font-bold">{i + 1}</div>
                {i < journey.stops.length - 1 && <div className="w-0.5 h-8 bg-surface-200 dark:bg-surface-800 my-1" />}
              </div>
              <div className="flex-1 pb-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm">{stop.poi.name}</h3>
                  <button onClick={() => removeStop(tripId, journey.id, stop.id)} className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 transition">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-3 text-xs text-surface-800/50 dark:text-surface-200/50 mt-0.5">
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{stop.estimatedDurationMin} min</span>
                  {stop.poi.isBookable && <span className="text-brand-500 font-medium">Bookable</span>}
                  {bookingPreview && (
                    <span>~{formatMoney(bookingPreview.total, bookingPreview.currency)}</span>
                  )}
                  {stop.booking && (
                    <span className={`inline-flex items-center gap-1 ${
                      stop.booking.status === "action_required"
                        ? "text-amber-600 dark:text-amber-400"
                        : stop.booking.status === "proof_pending"
                          ? "text-blue-600 dark:text-blue-400"
                          : "text-green-600 dark:text-green-400"
                    }`}>
                      <CheckCircle2 className="w-3 h-3" />
                      {stop.booking.status === "action_required"
                        ? "Payment link ready"
                        : stop.booking.status === "proof_pending"
                          ? `Proof pending${stop.booking.traveler?.email ? ` · ${stop.booking.traveler.email}` : ""}`
                          : `${stop.booking.referenceNumber ?? "Confirmed"}${stop.booking.amount ? ` · ${formatMoney(stop.booking.amount, stop.booking.currency ?? "EUR")}` : ""}`}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {i < journey.stops.length - 1 && (
              <div className="ml-4 pl-7 text-xs text-surface-800/30 dark:text-surface-200/30 pb-2">↓ ~10 min walk</div>
            )}
          </div>
        )})}
      </div>
      <div className="flex gap-2 mt-4">
        <a href={navUrl} target="_blank" rel="noopener noreferrer" className="flex-1">
          <Button variant="primary" size="md" className="w-full gap-2"><Navigation className="w-4 h-4" />Navigate</Button>
        </a>
        {hasBookable && (
          <Button variant="secondary" size="md" className="gap-2" onClick={() => setIsCheckoutOpen(true)} disabled={!unbookedStops.length}>
            <CreditCard className="w-4 h-4" />
            {unbookedStops.length ? `Handle ${unbookedStops.length}` : "All Handled"}
          </Button>
        )}
      </div>
      <Link href={`/trip/${tripId}/bookings`} className="mt-3 block text-center text-xs font-medium text-brand-500 hover:text-brand-600">
        View booking confirmations
      </Link>
    </div>
    {isCheckoutOpen && unbookedStops.length > 0 && (
      <JourneyCheckoutModal tripId={tripId} stops={unbookedStops} onClose={() => setIsCheckoutOpen(false)} />
    )}
    </>
  );
}
