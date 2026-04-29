import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { AgentActivityEvent, AgentTraceStep } from "@/types";

interface AgentStoreState {
  eventsByTrip: Record<string, AgentActivityEvent[]>;
  addEvents: (tripId: string, steps: AgentTraceStep[], runId?: string) => void;
  clearTripEvents: (tripId: string) => void;
}

export const useAgentStore = create<AgentStoreState>()(
  persist(
    (set) => ({
      eventsByTrip: {},
      addEvents: (tripId, steps, runId) =>
        set((state) => {
          const nextEvents = steps.map((step, index) => ({
            ...step,
            id: `agent-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
            tripId,
            timestamp: new Date().toISOString(),
            runId,
          }));

          return {
            eventsByTrip: {
              ...state.eventsByTrip,
              [tripId]: [...(state.eventsByTrip[tripId] ?? []), ...nextEvents].slice(-120),
            },
          };
        }),
      clearTripEvents: (tripId) =>
        set((state) => ({
          eventsByTrip: {
            ...state.eventsByTrip,
            [tripId]: [],
          },
        })),
    }),
    {
      name: "wanderai-agent-store",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        eventsByTrip: state.eventsByTrip,
      }),
    }
  )
);
