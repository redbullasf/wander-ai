"use client";

import { TravelerBookingProfile } from "@/types";

export function TravelerContactForm({
  values,
  onChange,
  title = "Traveler details",
  description = "These details are what the booking flow will use and the inbox you should watch for confirmations.",
}: {
  values: TravelerBookingProfile;
  onChange: (field: keyof TravelerBookingProfile, value: string) => void;
  title?: string;
  description?: string;
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-surface-200/70 bg-surface-50/80 p-4 dark:border-surface-800 dark:bg-surface-950/60">
      <div>
        <p className="font-semibold text-sm">{title}</p>
        <p className="mt-1 text-xs text-surface-800/50 dark:text-surface-200/50">{description}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Full name</label>
          <input
            value={values.fullName}
            onChange={(event) => onChange("fullName", event.target.value)}
            placeholder="Alex Traveler"
            className="w-full rounded-xl bg-white px-3 py-2.5 text-sm outline-none ring-1 ring-surface-200 focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-900 dark:ring-surface-800"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Email</label>
          <input
            type="email"
            value={values.email}
            onChange={(event) => onChange("email", event.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl bg-white px-3 py-2.5 text-sm outline-none ring-1 ring-surface-200 focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-900 dark:ring-surface-800"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[0.9fr_1.1fr]">
        <div>
          <label className="mb-1 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Phone</label>
          <input
            value={values.phone}
            onChange={(event) => onChange("phone", event.target.value)}
            placeholder="+353 87 123 4567"
            className="w-full rounded-xl bg-white px-3 py-2.5 text-sm outline-none ring-1 ring-surface-200 focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-900 dark:ring-surface-800"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Special requests</label>
          <input
            value={values.specialRequests ?? ""}
            onChange={(event) => onChange("specialRequests", event.target.value)}
            placeholder="Window seat, vegetarian menu, accessibility notes..."
            className="w-full rounded-xl bg-white px-3 py-2.5 text-sm outline-none ring-1 ring-surface-200 focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-900 dark:ring-surface-800"
          />
        </div>
      </div>
    </div>
  );
}

export function isTravelerProfileReady(values: TravelerBookingProfile) {
  return Boolean(values.fullName.trim() && values.email.trim());
}
