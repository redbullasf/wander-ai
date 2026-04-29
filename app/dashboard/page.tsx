"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Plus, MapPin, Calendar, ChevronRight, Trash2 } from "lucide-react";
import { getTripSummary, useTripStore } from "@/stores/trip-store";
import { getTripEmoji } from "@/lib/demo-data";

export default function DashboardPage() {
  const router = useRouter();
  const trips = useTripStore((state) => state.trips);
  const deleteTrip = useTripStore((state) => state.deleteTrip);

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-surface-950">
    <nav className="flex items-center justify-between px-6 py-4 border-b border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900">
    <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition">
    <span className="text-xl">🧭</span>
    <span className="font-display font-bold text-lg">WanderAI</span>
    </Link>
    <div className="flex items-center gap-3">
    <Link href="/settings" className="text-sm hover:text-brand-500 transition">Settings</Link>
    <div className="w-8 h-8 rounded-full bg-brand-500 text-white flex items-center justify-center text-xs font-bold">U</div>
    </div>
    </nav>
    <main className="max-w-4xl mx-auto px-6 py-10">
    <div className="flex items-center justify-between mb-8">
    <h1 className="font-display text-3xl font-bold">My Trips</h1>
    <Button onClick={() => router.push("/trip/new")} className="gap-2"><Plus className="w-4 h-4" />New Trip</Button>
    </div>
    <div className="grid gap-4">
    {trips.length === 0 && (
      <div className="rounded-2xl border border-dashed border-surface-200 bg-white p-8 text-center text-sm text-surface-800/50 dark:border-surface-800 dark:bg-surface-900 dark:text-surface-200/50">
        No trips yet. Create one to start planning.
      </div>
    )}
    {trips.map((trip) => {
      const summary = getTripSummary(trip);
      return (
      <div key={trip.id} onClick={() => router.push(`/trip/${trip.id}`)} className="cursor-pointer group bg-white dark:bg-surface-900 rounded-2xl p-5 border border-surface-200/60 dark:border-surface-800 hover:shadow-lg hover:border-brand-200 dark:hover:border-brand-500/30 transition-all flex items-center gap-4">
      <div className="w-14 h-14 rounded-xl bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center text-2xl shrink-0">
      {getTripEmoji(trip.city)}
      </div>
      <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2">
      <h2 className="font-display font-bold text-lg">{trip.city}</h2>
      <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-semibold ${trip.status === "active" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-surface-100 text-surface-800/50 dark:bg-surface-800 dark:text-surface-200/50"}`}>{trip.status}</span>
      </div>
      <div className="flex items-center gap-4 text-xs text-surface-800/50 dark:text-surface-200/50 mt-1">
      <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{trip.country}</span>
      <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{trip.startDate ?? "No date set"}</span>
      <span>{summary.journeyCount} journeys</span>
      <span>{summary.bookingCount} bookings</span>
      </div>
      </div>
      <button
        onClick={(event) => {
          event.stopPropagation();
          if (window.confirm(`Delete your ${trip.city} trip?`)) {
            deleteTrip(trip.id);
          }
        }}
        className="rounded-full p-2 text-surface-800/30 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
        aria-label={`Delete ${trip.city} trip`}
      >
        <Trash2 className="h-4 w-4" />
      </button>
      <ChevronRight className="w-5 h-5 text-surface-800/20 group-hover:text-brand-500 transition shrink-0" />
      </div>
    )})}
    </div>
    </main>
    </div>
  );
}
