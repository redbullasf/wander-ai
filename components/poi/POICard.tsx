"use client";
import { POI } from "@/types";
import { MapPin, Star } from "lucide-react";
import { Button } from "../ui/Button";
import { estimateBookingQuote, formatMoney } from "@/lib/bookings/pricing";

const categoryIcons: Record<string, string> = {
  sights: "🏛", restaurants: "🍽", museums: "🎨", parks: "🌳", nightlife: "🎶", shopping: "🛍", cafes: "☕",
};

export function POICard({
  poi,
  onAddToJourney,
  onBook,
  contextPills,
  contextLabel,
}: {
  poi: POI;
  onAddToJourney?: () => void;
  onBook?: () => void;
  contextPills?: string[];
  contextLabel?: string;
}) {
  const quote = poi.isBookable ? estimateBookingQuote(poi, 2) : null;

  return (
    <div className="bg-white dark:bg-surface-800 rounded-2xl overflow-hidden shadow-lg shadow-black/5 border border-surface-200/60 dark:border-surface-800">
      {poi.photos?.[0] && (
        <div className="h-36 bg-surface-200 relative overflow-hidden">
          <img src={poi.photos[0]} alt={poi.name} className="w-full h-full object-cover" />
          <span className="absolute top-2 left-2 text-xl">{categoryIcons[poi.category] || "📍"}</span>
        </div>
      )}
      <div className="p-4">
        {contextLabel ? (
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-600">{contextLabel}</p>
        ) : null}
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display font-semibold text-lg leading-tight">{poi.name}</h3>
          {poi.rating && (
            <span className="flex items-center gap-0.5 text-sm text-amber-500 shrink-0">
              <Star className="w-3.5 h-3.5 fill-current" /> {poi.rating}
            </span>
          )}
        </div>
        {poi.address && <p className="text-xs text-surface-800/50 dark:text-surface-200/50 mt-1 flex items-center gap-1"><MapPin className="w-3 h-3" />{poi.address}</p>}
        {contextPills?.length ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {contextPills.slice(0, 3).map((pill) => (
              <span
                key={pill}
                className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-brand-700 dark:bg-brand-500/10 dark:text-brand-300"
              >
                {pill}
              </span>
            ))}
          </div>
        ) : null}
        {poi.description && <p className="text-sm text-surface-800/70 dark:text-surface-200/70 mt-2 line-clamp-2">{poi.description}</p>}
        <div className="flex items-center gap-2 mt-3">
          {poi.priceLevel && <span className="text-xs text-surface-800/40">{"€".repeat(poi.priceLevel)}</span>}
          {poi.isBookable && <span className="text-[10px] uppercase tracking-wider bg-brand-50 text-brand-600 px-2 py-0.5 rounded-full font-semibold">Bookable</span>}
        </div>
        {quote && <p className="mt-2 text-xs font-medium text-brand-600 dark:text-brand-400">From {formatMoney(quote.total, quote.currency)} for 2 guests</p>}
        <div className="flex gap-2 mt-3">
          {onAddToJourney && <Button size="sm" variant="secondary" onClick={onAddToJourney} className="flex-1">+ Journey</Button>}
          {poi.isBookable && onBook && <Button size="sm" onClick={onBook} className="flex-1">Book</Button>}
        </div>
      </div>
    </div>
  );
}
