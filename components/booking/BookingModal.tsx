"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { POI } from "@/types";
import { Button } from "../ui/Button";
import { Check, ExternalLink, Loader2, ShieldCheck, Sparkles, X } from "lucide-react";
import { useTripStore } from "@/stores/trip-store";
import { estimateBookingQuote, formatMoney } from "@/lib/bookings/pricing";
import { getBookingAutomationPolicy } from "@/lib/bookings/automation";
import { useAgentStore } from "@/stores/agent-store";
import { AgentTraceList } from "@/components/agent/AgentTraceList";
import { AgentTraceStep, BookingDebugInfo } from "@/types";
import { isTravelerProfileReady, TravelerContactForm } from "./TravelerContactForm";
import { BookingExecutionCard } from "./BookingExecutionCard";
import { getBookingRuntimeMode } from "@/lib/bookings/runtime";

type BookingStep = "details" | "review" | "loading" | "confirmed";

export function BookingModal({ tripId, poi, onClose }: { tripId: string; poi: POI; onClose: () => void }) {
  const trip = useTripStore((state) => state.trips.find((item) => item.id === tripId));
  const travelerProfile = useTripStore((state) => state.travelerProfile);
  const setTravelerProfile = useTripStore((state) => state.setTravelerProfile);
  const applyBookingToPoi = useTripStore((state) => state.applyBookingToPoi);
  const addAgentEvents = useAgentStore((state) => state.addEvents);

  const [step, setStep] = useState<BookingStep>("details");
  const [date, setDate] = useState(trip?.startDate ?? new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState("19:00");
  const [party, setParty] = useState(2);
  const [traveler, setTraveler] = useState(travelerProfile);
  const [referenceNumber, setReferenceNumber] = useState<string | null>(null);
  const [resultStatus, setResultStatus] = useState<"confirmed" | "proof_pending" | "action_required" | null>(null);
  const [handoffUrl, setHandoffUrl] = useState<string | null>(null);
  const [trace, setTrace] = useState<AgentTraceStep[]>([]);
  const [debug, setDebug] = useState<BookingDebugInfo | null>(null);

  const quote = useMemo(() => estimateBookingQuote(poi, party), [party, poi]);
  const policy = useMemo(() => getBookingAutomationPolicy(poi), [poi]);
  const bookingRuntimeMode = useMemo(() => getBookingRuntimeMode(), []);
  const isContactReady = useMemo(() => isTravelerProfileReady(traveler), [traveler]);

  const handleTravelerChange = (field: keyof typeof traveler, value: string) => {
    setTraveler((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const confirm = async () => {
    const runId = `booking-${Date.now()}`;
    setTravelerProfile(traveler);
    console.info("[wanderai][booking-client:start]", {
      runId,
      tripId,
      poiId: poi.id,
      poiName: poi.name,
      datetime: `${date}T${time}`,
      party,
      travelerEmail: traveler.email,
      expectedMode: policy.mode,
    });
    const initialTrace: AgentTraceStep[] = [
      {
        scope: "booking",
        status: "running",
        title: "Booking run started",
        detail: `Handling ${poi.name} for ${party} guests on ${date} at ${time}.`,
      },
      {
        scope: "booking",
        status: "info",
        title: "Loaded traveler contact",
        detail: `${traveler.fullName} · ${traveler.email}${traveler.phone ? ` · ${traveler.phone}` : ""}`,
      },
      {
        scope: "booking",
        status: "info",
        title: "Applied booking mode",
        detail:
          policy.mode === "agent_managed"
            ? "No partner payment expected, so the booking agent can handle this stop."
            : "Partner-site payment is expected, so the agent will prepare a handoff link.",
      },
    ];
    setTrace(initialTrace);
    addAgentEvents(tripId, initialTrace, runId);
    setStep("loading");
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          poiId: poi.id,
          datetime: `${date}T${time}`,
          partySize: party,
          traveler,
        }),
      });
      const data = await response.json();
      console.info("[wanderai][booking-client:result]", {
        runId,
        requestId: data.bookingDebug?.requestId ?? null,
        poiId: poi.id,
        executionMode: data.bookingDebug?.executionMode ?? null,
        outboundAttempted: data.bookingDebug?.outboundAttempted ?? null,
        outboundTarget: data.bookingDebug?.outboundTarget ?? null,
        status: data.status,
      });
      const nextTrace = [...initialTrace, ...(data.agentTrace ?? [])];
      applyBookingToPoi(tripId, poi, {
        datetime: data.datetime,
        partySize: data.partySize,
        referenceNumber: data.referenceNumber,
        status: data.status,
        automationMode: data.automationMode,
        amount: data.amount,
        currency: data.currency,
        serviceFee: data.serviceFee,
        handoffUrl: data.handoffUrl,
        handoffLabel: data.handoffLabel,
        traveler,
        proofStatus: data.proofStatus,
        evidence: data.evidence ?? undefined,
      });
      if (data.agentTrace?.length) {
        addAgentEvents(tripId, data.agentTrace, runId);
      }
      setTrace(nextTrace);
      setReferenceNumber(data.referenceNumber);
      setResultStatus(data.status);
      setHandoffUrl(data.handoffUrl ?? null);
      setDebug(data.bookingDebug ?? null);
      setStep("confirmed");
    } catch {
      console.error("[wanderai][booking-client:error]", {
        runId,
        tripId,
        poiId: poi.id,
      });
      const errorTrace: AgentTraceStep = {
        scope: "booking",
        status: "error",
        title: "Booking run failed",
        detail: "The booking agent hit a problem before it could save the result.",
      };
      addAgentEvents(tripId, [errorTrace], runId);
      setTrace((current) => [...current, errorTrace]);
      setStep("review");
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg overflow-hidden rounded-[28px] bg-white shadow-2xl dark:bg-surface-900" onClick={(event) => event.stopPropagation()}>
        <div className="border-b border-surface-200 bg-gradient-to-br from-brand-50 via-white to-orange-50 px-5 py-4 dark:border-surface-800 dark:from-surface-900 dark:via-surface-900 dark:to-surface-950">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand-600">Booking Flow</p>
              <h2 className="mt-1 font-display text-2xl font-bold">{poi.name}</h2>
              <p className="mt-1 text-sm text-surface-800/55 dark:text-surface-200/55">
                {policy.mode === "agent_managed"
                  ? bookingRuntimeMode === "live"
                    ? "This stop uses the live agent flow for no-payment reservations."
                    : "This stop uses the agent-managed simulation flow."
                  : "This stop needs payment on the partner site, so we’ll prepare the handoff for you."}
              </p>
            </div>
            <button onClick={onClose} className="rounded-full p-2 transition hover:bg-white/80 dark:hover:bg-surface-800">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {step === "details" && (
          <div className="space-y-5 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Date</label>
                <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="w-full rounded-xl bg-surface-100 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-800" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Time</label>
                <input type="time" value={time} onChange={(event) => setTime(event.target.value)} className="w-full rounded-xl bg-surface-100 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-800" />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Party size</label>
              <div className="grid grid-cols-6 gap-2">
                {[1, 2, 3, 4, 5, 6].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setParty(value)}
                    className={`rounded-xl px-3 py-2 text-sm font-medium transition ${party === value ? "bg-brand-500 text-white" : "bg-surface-100 hover:bg-surface-200 dark:bg-surface-800 dark:hover:bg-surface-700"}`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <TravelerContactForm values={traveler} onChange={handleTravelerChange} />

            <div className="rounded-2xl border border-surface-200/70 bg-surface-50/80 p-4 dark:border-surface-800 dark:bg-surface-950/60">
              <div className="flex items-center justify-between text-sm">
                <span className="text-surface-800/60 dark:text-surface-200/60">Estimated spend</span>
                <span className="font-semibold">{formatMoney(quote.total, quote.currency)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-surface-800/55 dark:text-surface-200/55">
                <span>{formatMoney(quote.perPerson, quote.currency)} per guest</span>
                <span>{party} guests</span>
              </div>
            </div>

            {!isContactReady ? (
              <p className="text-xs text-amber-600 dark:text-amber-400">Add your full name and email so WanderAI knows which confirmation inbox to track.</p>
            ) : null}

            <Button onClick={() => setStep("review")} size="lg" className="w-full gap-2" disabled={!isContactReady}>
              Review Booking <ShieldCheck className="h-4 w-4" />
            </Button>
          </div>
        )}

        {step === "review" && (
          <div className="space-y-5 p-5">
            <div className="rounded-2xl border border-brand-100 bg-brand-50/70 p-4 dark:border-brand-500/20 dark:bg-brand-500/10">
              <div className="flex items-center gap-2 text-brand-600">
                <Sparkles className="h-4 w-4" />
                <p className="text-xs font-semibold uppercase tracking-[0.18em]">{policy.headline}</p>
              </div>
              <p className="mt-2 text-sm text-surface-800/70 dark:text-surface-200/70">{policy.description}</p>
            </div>

            <div className="rounded-2xl border border-surface-200/70 p-4 dark:border-surface-800">
              <div className="grid gap-2 text-sm text-surface-800/70 dark:text-surface-200/70">
                <div className="flex items-center justify-between"><span>Experience</span><span className="font-medium text-surface-900 dark:text-surface-50">{poi.name}</span></div>
                <div className="flex items-center justify-between"><span>Date</span><span>{date}</span></div>
                <div className="flex items-center justify-between"><span>Time</span><span>{time}</span></div>
                <div className="flex items-center justify-between"><span>Guests</span><span>{party}</span></div>
                <div className="flex items-center justify-between"><span>Traveler</span><span>{traveler.fullName}</span></div>
                <div className="flex items-center justify-between"><span>Confirmation email</span><span>{traveler.email}</span></div>
              </div>
            </div>

            <div className="rounded-2xl border border-surface-200/70 p-4 dark:border-surface-800">
              <div className="flex items-center justify-between text-sm"><span>Subtotal</span><span>{formatMoney(quote.subtotal, quote.currency)}</span></div>
              <div className="mt-2 flex items-center justify-between text-sm"><span>Service fee</span><span>{formatMoney(quote.serviceFee, quote.currency)}</span></div>
              <div className="mt-3 flex items-center justify-between border-t border-surface-200 pt-3 text-base font-semibold dark:border-surface-800">
                <span>{policy.mode === "agent_managed" ? "Estimated handled total" : "Estimated partner-site total"}</span>
                <span>{formatMoney(quote.total, quote.currency)}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="secondary" size="md" className="flex-1" onClick={() => setStep("details")}>Edit</Button>
              <Button size="md" className="flex-1" onClick={confirm}>
                {policy.mode === "agent_managed" ? policy.ctaLabel : policy.ctaLabel}
              </Button>
            </div>
          </div>
        )}

        {step === "loading" && (
          <div className="space-y-5 p-6">
            <div className="text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand-500" />
              <p className="mt-3 text-sm text-surface-800/55 dark:text-surface-200/55">
              {policy.mode === "agent_managed"
                ? bookingRuntimeMode === "live"
                  ? "Running the live booking-agent path and saving the debug trace..."
                  : "Running the agent-managed simulation and saving the debug trace..."
                : "Preparing your partner-site handoff and saving the stop to your trip..."}
              </p>
              <p className="mt-2 text-xs text-surface-800/45 dark:text-surface-200/45">Live debug output is being written to your browser console and dev terminal.</p>
            </div>
            <AgentTraceList items={trace} emptyLabel="Agent trace will appear here while the booking runs." />
          </div>
        )}

        {step === "confirmed" && (
          <div className="p-8 text-center">
            <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${resultStatus === "action_required" ? "bg-amber-100 dark:bg-amber-900/30" : "bg-green-100 dark:bg-green-900/30"}`}>
              {resultStatus === "action_required" ? <ExternalLink className="h-8 w-8 text-amber-600" /> : <Check className="h-8 w-8 text-green-600" />}
            </div>
            <h3 className="font-display text-2xl font-bold">
              {resultStatus === "action_required" ? "Finish On Booking Site" : resultStatus === "confirmed" ? "Booking Confirmed" : "Booking Proof Pending"}
            </h3>
            {referenceNumber ? <p className="mt-2 text-sm text-surface-800/55 dark:text-surface-200/55">Ref: {referenceNumber}</p> : null}
            <p className="mt-3 text-sm">{poi.name} · {party} guests · {date} at {time}</p>
            <p className="mt-1 text-sm text-brand-600 dark:text-brand-400">
              {resultStatus === "action_required"
                ? `Estimated total: ${formatMoney(quote.total, quote.currency)}`
                : resultStatus === "confirmed"
                  ? "The booking worker returned confirmation proof from the site."
                : debug?.executionMode === "live_agent"
                  ? "Live agent mode ran. Keep this proof-pending until venue confirmation arrives."
                  : "This run stayed in simulation mode. Use the execution card below to see exactly what happened."}
            </p>
            <div className="mt-6">
              <BookingExecutionCard debug={debug} handoffUrl={handoffUrl} />
            </div>
            {resultStatus === "action_required" && handoffUrl ? (
              <Link href={handoffUrl} target="_blank" rel="noopener noreferrer" className="mt-6 block">
                <Button size="md" className="w-full gap-2">
                  Open Booking Link <ExternalLink className="h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <Link href={`/trip/${tripId}/bookings`} className="mt-6 block">
                <Button variant="secondary" size="md" className="w-full">Add Proof On Bookings Page</Button>
              </Link>
            )}
            <Button onClick={onClose} variant="ghost" size="md" className="mt-3">Back to trip</Button>
          </div>
        )}
      </div>
    </div>
  );
}
