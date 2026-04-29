"use client";

import { useEffect, useState } from "react";

const TIPS = [
  "Ask the AI for a vibe or time of day and it will redraw your current route.",
  "Use Places when you want to swap in a specific stop without rebuilding the whole route.",
  "Open the header Agent Log any time you want to see what the planner or booking flow just did.",
];

export function PlanningSplashScreen({ city, country }: { city: string; country: string }) {
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTipIndex((current) => (current + 1) % TIPS.length);
    }, 1200);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-surface-950">
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 py-12 text-center">
        <div className="relative h-28 w-28">
          <div className="absolute inset-0 rounded-full border border-brand-500/20 animate-pulse" />
          <div className="absolute inset-3 rounded-full border border-brand-500/15" />
          <div className="absolute inset-0 animate-spin [animation-duration:2.8s]">
            <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 rounded-full bg-brand-500 shadow-lg shadow-brand-500/30" />
          </div>
          <div className="absolute inset-[22px] flex items-center justify-center rounded-full bg-white shadow-xl dark:bg-surface-900">
            <span className="text-2xl">🧭</span>
          </div>
        </div>

        <p className="mt-8 text-xs font-semibold uppercase tracking-[0.24em] text-brand-600">WanderAI</p>
        <h1 className="mt-3 font-display text-4xl font-bold md:text-5xl">Building {city}</h1>
        <p className="mt-3 max-w-xl text-sm text-surface-800/55 dark:text-surface-200/55">
          Getting your map, recommendations, and route tools ready for {city}, {country}.
        </p>

        <div className="mt-8 h-px w-24 bg-surface-200 dark:bg-surface-800" />

        <div className="mt-6 min-h-[54px] max-w-xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-surface-800/35 dark:text-surface-200/35">Tip</p>
          <p key={tipIndex} className="mt-2 text-sm text-surface-800/60 animate-in fade-in duration-300 dark:text-surface-200/60">
            {TIPS[tipIndex]}
          </p>
        </div>
      </div>
    </div>
  );
}
