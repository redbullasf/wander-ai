"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useChatStore } from "@/stores/chat-store";
import { Loader2, MessageCircle, Route as RouteIcon, Send, Sparkles, X } from "lucide-react";
import { Button } from "../ui/Button";
import { useMapStore } from "@/stores/map-store";
import { useTripStore } from "@/stores/trip-store";
import { POI } from "@/types";
import { getChatPromptSuggestions } from "@/lib/ai/prompt-suggestions";
import { useAgentStore } from "@/stores/agent-store";

export function ChatPanel({
  tripId,
  tripCity,
  availablePois,
  mode = "floating",
}: {
  tripId: string;
  tripCity: string;
  availablePois: POI[];
  mode?: "floating" | "embedded";
}) {
  const messagesByTrip = useChatStore((state) => state.messagesByTrip);
  const isLoading = useChatStore((state) => state.isLoading);
  const isOpen = useChatStore((state) => state.isOpen);
  const addMessage = useChatStore((state) => state.addMessage);
  const setLoading = useChatStore((state) => state.setLoading);
  const toggleOpen = useChatStore((state) => state.toggleOpen);
  const setHighlighted = useMapStore((state) => state.setHighlighted);
  const setPreviewRoute = useMapStore((state) => state.setPreviewRoute);
  const previewRoute = useMapStore((state) => state.previewRoute);
  const journeyRoute = useMapStore((state) => state.journeyRoute);
  const trip = useTripStore((state) => state.trips.find((item) => item.id === tripId));
  const activeJourneyId = useTripStore((state) => state.activeJourneyIdByTrip[tripId] ?? null);
  const addStopToJourney = useTripStore((state) => state.addStopToJourney);
  const replaceJourneyWithPois = useTripStore((state) => state.replaceJourneyWithPois);
  const tasteProfile = useTripStore((state) => state.tasteProfile);
  const addAgentEvents = useAgentStore((state) => state.addEvents);

  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const messages = messagesByTrip[tripId] ?? [];
  const currentJourney = trip?.journeys.find((journey) => journey.id === activeJourneyId) ?? trip?.journeys[0];
  const targetJourneyId = activeJourneyId ?? currentJourney?.id ?? null;
  const quickPrompts = useMemo(
    () => getChatPromptSuggestions(tripCity, tasteProfile),
    [tasteProfile, tripCity]
  );
  const latestAssistantRoute = useMemo(
    () => [...messages].reverse().find((message) => message.role === "assistant" && message.mapActions?.drawRoute)?.mapActions?.drawRoute ?? previewRoute ?? journeyRoute,
    [journeyRoute, messages, previewRoute]
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const submit = async (overrideInput?: string) => {
    const text = (overrideInput ?? input).trim();
    if (!text || isLoading) {
      return;
    }

    const runId = `planner-${Date.now()}`;
    setInput("");
    addMessage(tripId, { role: "user", content: text, timestamp: new Date().toISOString() });
    addAgentEvents(
      tripId,
      [
        {
          scope: "planner",
          status: "running",
          title: "Planner request received",
          detail: `Starting route work for "${text}".`,
        },
        {
          scope: "planner",
          status: "info",
          title: "Loaded trip context",
          detail: `${currentJourney?.stops.length ?? 0} current stops and ${availablePois.length} city places available.`,
        },
      ],
      runId
    );
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          city: tripCity,
          tasteProfile,
          journeys: trip?.journeys ?? [],
        }),
      });
      const data = await response.json();

      if (data.mapActions?.highlightPois) {
        setHighlighted(data.mapActions.highlightPois);
      }
      if (data.mapActions?.drawRoute) {
        setPreviewRoute({ ...data.mapActions.drawRoute, source: "ai" });
      }

      if (data.mapActions?.addToJourneyPoiIds?.length) {
        const routePois = data.mapActions.addToJourneyPoiIds.flatMap((poiId: string) => {
          const poi = availablePois.find((item) => item.id === poiId);
          return poi ? [poi] : [];
        });

        if (data.mapActions.replaceJourney && routePois.length) {
          replaceJourneyWithPois(tripId, {
            pois: routePois,
            title: data.mapActions.journeyTitle ?? data.mapActions.drawRoute?.label ?? `AI route in ${tripCity}`,
            timeOfDay: currentJourney?.timeOfDay ?? "full_day",
            source: data.mapActions.journeySource ?? "ai",
          });
        } else if (targetJourneyId) {
          routePois.forEach((poi: POI) => addStopToJourney(tripId, targetJourneyId, poi));
        }
      }

      if (data.agentTrace?.length) {
        addAgentEvents(tripId, data.agentTrace, runId);
      }

      addMessage(tripId, {
        role: "assistant",
        content: data.reply || "Sorry, I couldn't process that.",
        mapActions: data.mapActions,
        agentTrace: data.agentTrace,
        timestamp: new Date().toISOString(),
      });
    } catch {
      addAgentEvents(
        tripId,
        [
          {
            scope: "planner",
            status: "error",
            title: "Planner run failed",
            detail: "The trip planner hit a problem before it could finish updating the map.",
          },
        ],
        runId
      );
      addMessage(tripId, {
        role: "assistant",
        content: "Something went wrong. Please try again.",
        timestamp: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  };

  if (mode === "floating" && !isOpen) {
    return (
      <button onClick={toggleOpen} className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-brand-500 text-white shadow-xl shadow-brand-500/30 transition-all hover:bg-brand-600 active:scale-90 xl:hidden">
        <MessageCircle className="h-6 w-6" />
      </button>
    );
  }

  return (
    <div className={mode === "embedded" ? "flex h-full min-h-0 flex-col overflow-hidden bg-white dark:bg-surface-900" : "fixed bottom-0 right-0 z-50 flex h-[72vh] w-full flex-col overflow-hidden border border-surface-200 bg-white shadow-2xl sm:bottom-6 sm:right-6 sm:h-[620px] sm:w-[420px] sm:rounded-[28px] dark:border-surface-800 dark:bg-surface-900 xl:hidden"}>
      <div className="relative z-10 shrink-0 border-b border-surface-200 bg-gradient-to-br from-brand-50 via-white to-orange-50 px-4 py-4 dark:border-surface-800 dark:from-surface-950 dark:via-surface-900 dark:to-surface-900">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg">🧭</span>
              <span className="font-display text-xl font-semibold">AI Route Studio</span>
            </div>
            <p className="mt-1 text-sm text-surface-800/55 dark:text-surface-200/55">Chat, map, and journey editing for {tripCity} in one place.</p>
          </div>
          {mode === "floating" && (
            <button onClick={toggleOpen} className="rounded-full p-1.5 transition hover:bg-white/70 dark:hover:bg-surface-800">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="mt-4 rounded-2xl bg-white/85 p-3 shadow-sm dark:bg-surface-900/80">
          <div className="flex items-center gap-2 text-brand-600">
            <Sparkles className="h-4 w-4" />
            <p className="text-xs font-semibold uppercase tracking-[0.18em]">Current focus</p>
          </div>
          <p className="mt-2 text-sm font-semibold">{latestAssistantRoute?.label ?? currentJourney?.title ?? `Planning ${tripCity}`}</p>
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-surface-800/55 dark:text-surface-200/55">
            {latestAssistantRoute?.durationMin && <span className="rounded-full bg-surface-100 px-2 py-1 dark:bg-surface-800">{latestAssistantRoute.durationMin} min</span>}
            {latestAssistantRoute?.distanceKm && <span className="rounded-full bg-surface-100 px-2 py-1 dark:bg-surface-800">{latestAssistantRoute.distanceKm} km</span>}
            <span className="rounded-full bg-surface-100 px-2 py-1 dark:bg-surface-800">{currentJourney?.stops.length ?? 0} stops in journey</span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => submit(prompt)}
              className="rounded-full bg-white/85 px-3 py-1.5 text-xs font-medium text-surface-800/70 shadow-sm transition hover:bg-white dark:bg-surface-900/80 dark:text-surface-200/70 dark:hover:bg-surface-900"
            >
              {prompt}
            </button>
          ))}
        </div>
        {tasteProfile ? (
          <p className="mt-2 text-[11px] text-surface-800/45 dark:text-surface-200/45">
            Suggestions update from the trip profile so the planner starts closer to your style.
          </p>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="rounded-3xl border border-dashed border-surface-200 px-5 py-8 text-center dark:border-surface-800">
            <p className="text-3xl">✨</p>
            <p className="mt-3 text-sm text-surface-800/60 dark:text-surface-200/60">
              Ask for a route, a theme, a food crawl, or a quieter pace. I&apos;ll update the map and your journey panel as I go.
            </p>
          </div>
        )}

        {messages.map((message, index) => (
          <div key={`${message.timestamp}-${index}`} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[92%] rounded-3xl px-4 py-3 text-sm leading-relaxed ${message.role === "user" ? "rounded-br-md bg-brand-500 text-white" : "rounded-bl-md bg-surface-100 dark:bg-surface-800"}`}>
              <p className="whitespace-pre-wrap">{message.content}</p>
              {message.mapActions && (
                <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                  {message.mapActions.highlightPois?.length ? (
                    <span className="rounded-full bg-white/80 px-2 py-1 font-medium text-surface-800 shadow-sm dark:bg-surface-900 dark:text-surface-100">
                      {message.mapActions.highlightPois.length} map highlights
                    </span>
                  ) : null}
                  {message.mapActions.replaceJourney ? (
                    <span className="rounded-full bg-white/80 px-2 py-1 font-medium text-surface-800 shadow-sm dark:bg-surface-900 dark:text-surface-100">
                      Current route replaced
                    </span>
                  ) : message.mapActions.addToJourneyPoiIds?.length ? (
                    <span className="rounded-full bg-white/80 px-2 py-1 font-medium text-surface-800 shadow-sm dark:bg-surface-900 dark:text-surface-100">
                      {message.mapActions.addToJourneyPoiIds.length} stops added
                    </span>
                  ) : null}
                  {message.mapActions.drawRoute ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-1 font-medium text-surface-800 shadow-sm dark:bg-surface-900 dark:text-surface-100">
                      <RouteIcon className="h-3 w-3" />
                      Route on map
                    </span>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="rounded-3xl rounded-bl-md bg-surface-100 px-4 py-3 dark:bg-surface-800">
              <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-surface-200 p-3 dark:border-surface-800">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && submit()}
            placeholder="Ask for a route, vibe, or booking-ready plan..."
            className="flex-1 rounded-2xl bg-surface-100 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-800"
          />
          <Button onClick={() => submit()} disabled={!input.trim() || isLoading} size="sm" className="px-3">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
