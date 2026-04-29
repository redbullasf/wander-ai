"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ArrowLeft, User, Palette, Bell, Globe, Mic, Camera, Download } from "lucide-react";
import { TravelerContactForm, isTravelerProfileReady } from "@/components/booking/TravelerContactForm";
import { useTripStore } from "@/stores/trip-store";

export default function SettingsPage() {
  const travelerProfile = useTripStore((state) => state.travelerProfile);
  const setTravelerProfile = useTripStore((state) => state.setTravelerProfile);
  const [draftTraveler, setDraftTraveler] = useState(travelerProfile);
  const [savedMessage, setSavedMessage] = useState("");
  const canSave = useMemo(() => isTravelerProfileReady(draftTraveler), [draftTraveler]);

  const handleTravelerChange = (field: keyof typeof draftTraveler, value: string) => {
    setDraftTraveler((current) => ({
      ...current,
      [field]: value,
    }));
    setSavedMessage("");
  };

  const saveTravelerProfile = () => {
    setTravelerProfile(draftTraveler);
    setSavedMessage("Booking contact saved. Future checkouts will use these details.");
  };

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-surface-950">
      <nav className="flex items-center gap-3 px-6 py-4 border-b border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900">
        <Link href="/dashboard" className="p-1 hover:bg-surface-100 dark:hover:bg-surface-800 rounded-lg"><ArrowLeft className="w-5 h-5" /></Link>
        <h1 className="font-display font-bold text-lg">Settings</h1>
      </nav>
      <main className="max-w-lg mx-auto px-6 py-8 space-y-3">
        <div className="rounded-[28px] border border-surface-200/70 bg-white p-5 shadow-sm dark:border-surface-800 dark:bg-surface-900">
          <div className="mb-4">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand-600">Booking Contact</p>
            <h2 className="mt-1 font-display text-2xl font-bold">Where confirmations should go</h2>
            <p className="mt-2 text-sm text-surface-800/55 dark:text-surface-200/55">
              WanderAI uses these details during checkout and this is the inbox to watch when a venue emails a confirmation.
            </p>
          </div>

          <TravelerContactForm
            values={draftTraveler}
            onChange={handleTravelerChange}
            description="Use this as your default booking contact across the app. You can still tweak it inside a checkout if a trip needs different details."
          />

          {!canSave ? (
            <p className="mt-3 text-xs text-amber-600 dark:text-amber-400">Add at least a full name and email so proof-aware bookings can track the right confirmation inbox.</p>
          ) : null}
          {savedMessage ? (
            <p className="mt-3 text-xs text-green-600 dark:text-green-400">{savedMessage}</p>
          ) : null}

          <Button className="mt-4 w-full" onClick={saveTravelerProfile} disabled={!canSave}>
            Save Booking Contact
          </Button>
        </div>

        <Link href="/onboarding?mode=edit" className="flex items-center gap-4 bg-white dark:bg-surface-900 rounded-2xl p-4 border border-surface-200/60 dark:border-surface-800 hover:shadow-md transition">
          <User className="w-5 h-5 text-brand-500" />
          <div><p className="font-semibold text-sm">Edit Taste Profile</p><p className="text-xs text-surface-800/40">Update your travel preferences</p></div>
        </Link>
        {[
          { icon: Palette, label: "Appearance", desc: "Dark mode, theme", badge: null },
          { icon: Bell, label: "Notifications", desc: "Push notification preferences", badge: "Coming Soon" },
          { icon: Globe, label: "Language", desc: "English", badge: "Coming Soon" },
          { icon: Mic, label: "Voice Chat", desc: "Talk to WanderAI", badge: "Coming Soon" },
          { icon: Camera, label: "AR View", desc: "Point your camera at POIs", badge: "Coming Soon" },
          { icon: Download, label: "Offline Maps", desc: "Download maps for offline use", badge: "Coming Soon" },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-4 bg-white dark:bg-surface-900 rounded-2xl p-4 border border-surface-200/60 dark:border-surface-800 opacity-80">
            <item.icon className="w-5 h-5 text-surface-800/30" />
            <div className="flex-1">
              <p className="font-semibold text-sm">{item.label}</p>
              <p className="text-xs text-surface-800/40">{item.desc}</p>
            </div>
            {item.badge && <span className="text-[10px] uppercase tracking-wider bg-surface-100 dark:bg-surface-800 text-surface-800/40 px-2 py-0.5 rounded-full font-semibold">{item.badge}</span>}
          </div>
        ))}
      </main>
    </div>
  );
}
