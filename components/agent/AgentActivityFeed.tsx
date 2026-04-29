"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/Button";
import { useAgentStore } from "@/stores/agent-store";
import { AgentTraceList } from "./AgentTraceList";

export function AgentActivityFeed({ tripId, showHeader = true }: { tripId: string; showHeader?: boolean }) {
  const storedEvents = useAgentStore((state) => state.eventsByTrip[tripId]);
  const clearTripEvents = useAgentStore((state) => state.clearTripEvents);
  const events = storedEvents ?? [];
  const recentEvents = useMemo(() => [...events].reverse().slice(0, 18), [events]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {showHeader ? (
        <div className="flex items-center justify-between gap-3 border-b border-surface-200 px-4 py-3 dark:border-surface-800">
          <div>
            <p className="text-sm font-semibold">Agent Log</p>
            <p className="text-xs text-surface-800/45 dark:text-surface-200/45">Planner and booking actions for this trip.</p>
          </div>
          {events.length ? (
            <Button variant="ghost" size="sm" onClick={() => clearTripEvents(tripId)}>
              Clear
            </Button>
          ) : null}
        </div>
      ) : null}
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <AgentTraceList items={recentEvents} emptyLabel="Run a planner prompt or booking flow and the agent log will appear here." />
      </div>
    </div>
  );
}
