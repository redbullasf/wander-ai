"use client";

import { Bot, CreditCard, MapPinned, X } from "lucide-react";
import { Button } from "../ui/Button";

const GUIDE_PANELS = [
  {
    icon: Bot,
    eyebrow: "AI Route Studio",
    title: "Ask for a mood, route, or dinner plan",
    body: "The AI can build a route from your prompt, highlight it on the map, and drop the stops into your journey.",
    preview: (
      <div className="rounded-[26px] bg-white/85 p-4 shadow-lg shadow-black/10 backdrop-blur">
        <div className="rounded-2xl bg-brand-500 px-3 py-2 text-sm text-white">Find a route with one iconic sight and dinner</div>
        <div className="mt-3 space-y-2">
          <div className="rounded-2xl bg-surface-100 px-3 py-2 text-xs">1. Sagrada Familia</div>
          <div className="rounded-2xl bg-surface-100 px-3 py-2 text-xs">2. El Born Tapas Crawl</div>
        </div>
      </div>
    ),
  },
  {
    icon: MapPinned,
    eyebrow: "Map + Journey",
    title: "Pick your stops and send them to Google Maps",
    body: "Shape the journey your way, keep every destination in order, and open the full route in Google Maps with all waypoints carried across at once.",
    preview: (
      <div className="relative min-h-52 overflow-hidden rounded-[26px] bg-[#eef5ef] p-4 shadow-lg shadow-black/10">
        <div className="absolute inset-0 opacity-50" style={{ backgroundImage: "linear-gradient(115deg, rgba(34,197,94,.16) 0 18%, transparent 18% 100%), linear-gradient(25deg, transparent 0 52%, rgba(14,165,233,.16) 52% 61%, transparent 61% 100%)" }} />
        <svg className="absolute inset-0 h-full w-full">
          <path d="M30 118 C74 78, 90 132, 128 88 S190 74, 206 38" fill="none" stroke="rgba(255,255,255,.95)" strokeWidth="14" strokeLinecap="round" />
          <path d="M30 118 C74 78, 90 132, 128 88 S190 74, 206 38" fill="none" stroke="#eb4a24" strokeWidth="6" strokeDasharray="10 8" strokeLinecap="round" />
        </svg>
        {[
          { label: "1", className: "left-6 top-[102px] bg-brand-500" },
          { label: "2", className: "left-[108px] top-[76px] bg-amber-500" },
          { label: "3", className: "right-7 top-7 bg-emerald-500" },
        ].map((pin) => (
          <div key={pin.label} className={`absolute flex h-8 w-8 items-center justify-center rounded-full border-4 border-white text-xs font-bold text-white shadow-lg ${pin.className}`}>
            {pin.label}
          </div>
        ))}
        <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-white/92 p-3 shadow-lg backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-surface-800/40">Journey</p>
              <p className="mt-1 text-xs font-semibold">3 stops · 42 min walk</p>
            </div>
            <span className="rounded-full bg-brand-500 px-3 py-1.5 text-[10px] font-semibold text-white">Open in Google Maps</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    icon: CreditCard,
    eyebrow: "Checkout",
    title: "Check out with confidence",
    body: "Review the route total, confirm the stops you want, and leave knowing your journey is booked in and saved together in one place.",
    preview: (
      <div className="rounded-[26px] bg-white/90 p-4 shadow-lg shadow-black/10 backdrop-blur">
        <div className="rounded-2xl bg-surface-950 px-4 py-3 text-white">
          <p className="text-[10px] uppercase tracking-[0.24em] text-white/60">Demo card</p>
          <p className="mt-4 text-lg">4242 4242 4242 4242</p>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs">
          <span>Total route</span>
          <span className="font-semibold">€142.00</span>
        </div>
      </div>
    ),
  },
];

export function TripGuideModal({
  city,
  onContinue,
  onClose,
}: {
  city: string;
  onContinue: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div className="w-full max-w-5xl overflow-hidden rounded-[32px] bg-white shadow-2xl dark:bg-surface-900">
        <div className="border-b border-surface-200 bg-gradient-to-br from-brand-50 via-white to-orange-50 px-6 py-5 dark:border-surface-800 dark:from-surface-950 dark:via-surface-900 dark:to-surface-900">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-brand-600">Quick Guide</p>
              <h2 className="mt-1 font-display text-3xl font-bold">How to use WanderAI in {city}</h2>
            </div>
            <button onClick={onClose} className="rounded-full p-2 transition hover:bg-white/75 dark:hover:bg-surface-800">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="p-6">
          <div className="grid gap-4 md:grid-cols-3">
            {GUIDE_PANELS.map((panel) => (
              <div key={panel.title} className="overflow-hidden rounded-[28px] border border-surface-200/70 bg-surface-50/80 dark:border-surface-800 dark:bg-surface-950/60">
                <div className="min-h-56 bg-gradient-to-br from-white to-brand-50 p-4 dark:from-surface-900 dark:to-surface-950">
                  {panel.preview}
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-2 text-brand-600">
                    <panel.icon className="h-4 w-4" />
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em]">{panel.eyebrow}</p>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-bold">{panel.title}</h3>
                  <p className="mt-2 text-sm text-surface-800/60 dark:text-surface-200/60">{panel.body}</p>
                </div>
              </div>
            ))}
          </div>

          <Button onClick={onContinue} size="lg" className="mt-6 w-full">Continue</Button>
        </div>
      </div>
    </div>
  );
}
