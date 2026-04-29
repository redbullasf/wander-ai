"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AgentTraceStep, JourneyStop } from "@/types";
import { useTripStore } from "@/stores/trip-store";
import { Button } from "../ui/Button";
import { Check, ExternalLink, Loader2, ShieldCheck, Sparkles, X } from "lucide-react";
import { estimateJourneyQuote, formatMoney } from "@/lib/bookings/pricing";
import { getBookingAutomationPolicy } from "@/lib/bookings/automation";
import { useAgentStore } from "@/stores/agent-store";
import { AgentTraceList } from "@/components/agent/AgentTraceList";
import { isTravelerProfileReady, TravelerContactForm } from "./TravelerContactForm";
import { BookingExecutionCard } from "./BookingExecutionCard";
import { BookingDebugInfo } from "@/types";
import { getBookingRuntimeMode } from "@/lib/bookings/runtime";

type CheckoutStep = "details" | "review" | "loading" | "confirmed";

interface BookingResultItem {
  poiId: string;
  poiName: string;
  status: "confirmed" | "proof_pending" | "action_required";
  handoffUrl?: string | null;
  debug?: BookingDebugInfo | null;
}

export function JourneyCheckoutModal({
  tripId,
  stops,
  onClose,
}: {
  tripId: string;
  stops: JourneyStop[];
  onClose: () => void;
}) {
  const trip = useTripStore((state) => state.trips.find((item) => item.id === tripId));
  const travelerProfile = useTripStore((state) => state.travelerProfile);
  const setTravelerProfile = useTripStore((state) => state.setTravelerProfile);
  const applyBookingToPoi = useTripStore((state) => state.applyBookingToPoi);
  const addAgentEvents = useAgentStore((state) => state.addEvents);

  const [step, setStep] = useState<CheckoutStep>("details");
  const [time, setTime] = useState("19:00");
  const [partySize, setPartySize] = useState(2);
  const [traveler, setTraveler] = useState(travelerProfile);
  const [results, setResults] = useState<BookingResultItem[]>([]);
  const [trace, setTrace] = useState<AgentTraceStep[]>([]);

  const date = trip?.startDate ?? new Date().toISOString().slice(0, 10);
  const bookingRuntimeMode = useMemo(() => getBookingRuntimeMode(), []);
  const quote = useMemo(() => estimateJourneyQuote(stops.map((stop) => stop.poi), partySize), [partySize, stops]);
  const stopPolicies = useMemo(
    () =>
      stops.map((stop) => ({
        stop,
        policy: getBookingAutomationPolicy(stop.poi),
      })),
    [stops]
  );
  const agentManagedStops = stopPolicies.filter((item) => item.policy.mode === "agent_managed");
  const handoffStops = stopPolicies.filter((item) => item.policy.mode === "user_payment_required");
  const isContactReady = useMemo(() => isTravelerProfileReady(traveler), [traveler]);

  const handleTravelerChange = (field: keyof typeof traveler, value: string) => {
    setTraveler((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const confirmJourney = async () => {
    const runId = `journey-booking-${Date.now()}`;
    setTravelerProfile(traveler);
    const initialTrace: AgentTraceStep[] = [
      {
        scope: "booking",
        status: "running",
        title: "Journey booking started",
        detail: `Processing ${stops.length} stop${stops.length === 1 ? "" : "s"} for ${partySize} guests on ${date} at ${time}.`,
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
        title: "Split booking strategy",
        detail: `${agentManagedStops.length} agent-managed stop${agentManagedStops.length === 1 ? "" : "s"} and ${handoffStops.length} partner-site handoff${handoffStops.length === 1 ? "" : "s"} queued.`,
      },
    ];
    setTrace(initialTrace);
    addAgentEvents(tripId, initialTrace, runId);
    console.info("[wanderai][journey-booking-client:start]", {
      runId,
      tripId,
      stopCount: stops.length,
      partySize,
      travelerEmail: traveler.email,
      datetime: `${date}T${time}`,
    });
    setStep("loading");

    try {
      const nextResults: BookingResultItem[] = [];
      const accumulatedTrace = [...initialTrace];

      for (const stop of stops) {
        const perStopTrace: AgentTraceStep = {
          scope: "booking",
          status: "running",
          title: `Handling ${stop.poi.name}`,
          detail: "Checking whether this stop can be completed directly or needs a payment handoff.",
        };
        accumulatedTrace.push(perStopTrace);
        setTrace([...accumulatedTrace]);
        addAgentEvents(tripId, [perStopTrace], runId);

        const response = await fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            poiId: stop.poi.id,
            datetime: `${date}T${time}`,
            partySize,
            traveler,
          }),
        });
        const data = await response.json();
        console.info("[wanderai][journey-booking-client:result]", {
          runId,
          requestId: data.bookingDebug?.requestId ?? null,
          poiId: stop.poi.id,
          poiName: stop.poi.name,
          executionMode: data.bookingDebug?.executionMode ?? null,
          outboundAttempted: data.bookingDebug?.outboundAttempted ?? null,
          outboundTarget: data.bookingDebug?.outboundTarget ?? null,
          status: data.status,
        });
        applyBookingToPoi(tripId, stop.poi, {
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
          const scopedTrace = data.agentTrace.map((item: AgentTraceStep) => ({
            ...item,
            detail: `${stop.poi.name}: ${item.detail}`,
          }));
          accumulatedTrace.push(...scopedTrace);
          setTrace([...accumulatedTrace]);
          addAgentEvents(tripId, scopedTrace, runId);
        }
        nextResults.push({
          poiId: stop.poi.id,
          poiName: stop.poi.name,
          status: data.status,
          handoffUrl: data.handoffUrl ?? null,
          debug: data.bookingDebug ?? null,
        });
      }

      setResults(nextResults);
      setStep("confirmed");
    } catch {
      console.error("[wanderai][journey-booking-client:error]", {
        runId,
        tripId,
      });
      const errorTrace: AgentTraceStep = {
        scope: "booking",
        status: "error",
        title: "Journey booking failed",
        detail: "The agent could not finish the full route handling run.",
      };
      setTrace((current) => [...current, errorTrace]);
      addAgentEvents(tripId, [errorTrace], runId);
      setStep("review");
    }
  };

  const proofPendingCount = results.filter((item) => item.status === "proof_pending").length;
  const confirmedCount = results.filter((item) => item.status === "confirmed").length;
  const actionRequiredItems = results.filter((item) => item.status === "action_required");

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-2xl overflow-hidden rounded-[30px] bg-white shadow-2xl dark:bg-surface-900" onClick={(event) => event.stopPropagation()}>
        <div className="border-b border-surface-200 bg-gradient-to-br from-brand-50 via-white to-orange-50 px-6 py-5 dark:border-surface-800 dark:from-surface-900 dark:via-surface-900 dark:to-surface-950">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand-600">Journey Booking Agent</p>
              <h2 className="mt-1 font-display text-3xl font-bold">Handle this route</h2>
              <p className="mt-2 max-w-2xl text-sm text-surface-800/55 dark:text-surface-200/55">
                {bookingRuntimeMode === "live"
                  ? "Run live agent attempts for no-payment stops now, and prepare partner-site links for anything that still needs payment."
                  : "Run the agent-managed simulation for the easy stops now, and prepare partner-site links for anything that still needs payment."}
              </p>
            </div>
            <button onClick={onClose} className="rounded-full p-2 transition hover:bg-white/80 dark:hover:bg-surface-800">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {step === "details" && (
          <div className="space-y-6 p-6">
            <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="space-y-3">
                {stopPolicies.map(({ stop, policy }, index) => {
                  const itemQuote = estimateJourneyQuote([stop.poi], partySize).items[0]?.quote;
                  return (
                    <div key={stop.poi.id} className="rounded-2xl border border-surface-200/70 p-4 dark:border-surface-800">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-surface-800/35 dark:text-surface-200/35">Stop {index + 1}</p>
                          <h3 className="mt-1 font-display text-xl font-bold">{stop.poi.name}</h3>
                          <p className="mt-1 text-sm text-surface-800/55 dark:text-surface-200/55">{stop.poi.description}</p>
                          <p className="mt-2 text-xs font-medium text-brand-600 dark:text-brand-400">{policy.headline}</p>
                        </div>
                        {itemQuote ? <p className="text-sm font-semibold">{formatMoney(itemQuote.total, itemQuote.currency)}</p> : null}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-4 rounded-[24px] border border-brand-100 bg-brand-50/70 p-5 dark:border-brand-500/20 dark:bg-brand-500/10">
                <div>
                  <p className="font-semibold">Trip details</p>
                  <p className="mt-1 text-sm text-surface-800/55 dark:text-surface-200/55">Set one party size, arrival window, and confirmation contact for the full route.</p>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Arrival time</label>
                  <input value={time} onChange={(event) => setTime(event.target.value)} type="time" className="w-full rounded-xl bg-white px-3 py-2.5 text-sm outline-none ring-1 ring-surface-200 focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-900 dark:ring-surface-800" />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Party size</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 2, 3, 4].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setPartySize(value)}
                        className={`rounded-xl px-3 py-2 text-sm font-medium transition ${partySize === value ? "bg-brand-500 text-white" : "bg-white hover:bg-surface-100 dark:bg-surface-900 dark:hover:bg-surface-800"}`}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-white/85 p-4 dark:bg-surface-950/70">
                  <div className="flex items-center justify-between text-sm"><span>Proof-pending stops</span><span>{agentManagedStops.length}</span></div>
                  <div className="mt-2 flex items-center justify-between text-sm"><span>Partner-site payment stops</span><span>{handoffStops.length}</span></div>
                  <div className="mt-3 flex items-center justify-between border-t border-surface-200 pt-3 text-lg font-semibold dark:border-surface-800">
                    <span>Total estimated route</span>
                    <span>{formatMoney(quote.total, quote.currency)}</span>
                  </div>
                </div>
              </div>
            </div>

            <TravelerContactForm values={traveler} onChange={handleTravelerChange} />

            {!isContactReady ? (
              <p className="text-xs text-amber-600 dark:text-amber-400">Add your full name and email so each stop can be tied back to the right confirmation inbox.</p>
            ) : null}

            <Button onClick={() => setStep("review")} size="lg" className="w-full gap-2" disabled={!isContactReady}>
              Review Agent Plan <ShieldCheck className="h-4 w-4" />
            </Button>
          </div>
        )}

        {step === "review" && (
          <div className="space-y-5 p-6">
            <div className="rounded-2xl border border-brand-100 bg-brand-50/70 p-4 dark:border-brand-500/20 dark:bg-brand-500/10">
              <div className="flex items-center gap-2 text-brand-600">
                <Sparkles className="h-4 w-4" />
                <p className="text-xs font-semibold uppercase tracking-[0.18em]">What Happens Next</p>
              </div>
              <p className="mt-2 text-sm text-surface-800/70 dark:text-surface-200/70">
                {bookingRuntimeMode === "live"
                  ? "WanderAI will run live agent attempts for no-payment stops, log each outbound step in detail, and hand back payment-required stops with links so you can complete them yourself."
                  : "WanderAI will simulate the agent-managed stops, log the run in detail, and hand back any payment-required stops with links so you can complete them yourself."}
              </p>
            </div>

            <div className="rounded-2xl border border-surface-200/70 p-5 dark:border-surface-800">
              <div className="flex items-center justify-between text-sm"><span>Stops in this route</span><span>{stops.length}</span></div>
              <div className="mt-2 flex items-center justify-between text-sm"><span>Proof-pending now</span><span>{agentManagedStops.length}</span></div>
              <div className="mt-2 flex items-center justify-between text-sm"><span>Open yourself on partner site</span><span>{handoffStops.length}</span></div>
              <div className="mt-2 flex items-center justify-between text-sm"><span>Date / time</span><span>{date} at {time}</span></div>
              <div className="mt-2 flex items-center justify-between text-sm"><span>Traveler</span><span>{traveler.fullName}</span></div>
              <div className="mt-2 flex items-center justify-between text-sm"><span>Confirmation email</span><span>{traveler.email}</span></div>
              <div className="mt-4 border-t border-surface-200 pt-4 text-base font-semibold dark:border-surface-800">
                <div className="flex items-center justify-between">
                  <span>Estimated route total</span>
                  <span>{formatMoney(quote.total, quote.currency)}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setStep("details")}>Edit</Button>
              <Button className="flex-1" onClick={confirmJourney}>{bookingRuntimeMode === "live" ? "Start Live Agent Run" : "Save Booking Run"}</Button>
            </div>
          </div>
        )}

        {step === "loading" && (
          <div className="space-y-5 p-6">
            <div className="text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand-500" />
              <p className="mt-3 text-sm text-surface-800/55 dark:text-surface-200/55">
                {bookingRuntimeMode === "live"
                  ? "Running the live booking-agent path for each eligible stop and preparing any payment handoffs..."
                  : "Running the simulated booking flow for each stop and preparing any payment handoffs..."}
              </p>
              <p className="mt-2 text-xs text-surface-800/45 dark:text-surface-200/45">Live debug output is being written to your browser console and dev terminal for each stop.</p>
            </div>
            <AgentTraceList items={trace} emptyLabel="The journey booking trace will appear here." />
          </div>
        )}

        {step === "confirmed" && (
          <div className="space-y-5 p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
              <Check className="h-8 w-8 text-green-600" />
            </div>
            <div>
              <h3 className="font-display text-3xl font-bold">Route saved with proof tracking</h3>
              <p className="mt-2 text-sm text-surface-800/55 dark:text-surface-200/55">
                {confirmedCount} confirmed, {proofPendingCount} proof-pending, {actionRequiredItems.length} still need handoff.
              </p>
            </div>

            <div className="space-y-3 text-left">
              {results.map((item) => (
                <div key={item.poiId} className="rounded-2xl border border-surface-200/70 p-4 dark:border-surface-800">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{item.poiName}</p>
                      <p className="mt-1 text-sm text-surface-800/55 dark:text-surface-200/55">
                        {item.status === "action_required"
                          ? "Finish this on the venue or partner site, then attach the confirmation proof."
                          : item.status === "confirmed"
                            ? "The booking worker returned confirmation proof from the site."
                          : item.debug?.executionMode === "live_agent"
                            ? "Live agent mode ran for this stop. Keep it proof-pending until venue confirmation arrives."
                            : "This stop stayed in simulation mode. Use the execution card below to inspect the exact run."}
                      </p>
                      <div className="mt-3">
                        <BookingExecutionCard debug={item.debug ?? null} handoffUrl={item.handoffUrl ?? null} />
                      </div>
                    </div>
                    {item.status === "action_required" && item.handoffUrl ? (
                      <Link href={item.handoffUrl} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" className="gap-2">
                          Open Link <ExternalLink className="h-4 w-4" />
                        </Button>
                      </Link>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            <Link href={`/trip/${tripId}/bookings`} className="block">
              <Button variant="secondary" className="w-full">Open Bookings & Add Proof</Button>
            </Link>
            <Button onClick={onClose} variant="ghost" className="w-full">Back to trip</Button>
          </div>
        )}
      </div>
    </div>
  );
}
