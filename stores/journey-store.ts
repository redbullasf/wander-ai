import { create } from "zustand";
import { Journey, JourneyStop, POI } from "@/types";

interface JourneyState {
  journeys: Journey[];
  activeJourneyId: string | null;
  setJourneys: (j: Journey[]) => void;
  setActiveJourney: (id: string | null) => void;
  addJourney: (j: Journey) => void;
  addStopToJourney: (journeyId: string, poi: POI) => void;
  removeStop: (journeyId: string, stopId: string) => void;
  reorderStops: (journeyId: string, stops: JourneyStop[]) => void;
}

export const useJourneyStore = create<JourneyState>((set) => ({
  journeys: [],
  activeJourneyId: null,
  setJourneys: (journeys) => set({ journeys }),
  setActiveJourney: (id) => set({ activeJourneyId: id }),
  addJourney: (j) => set((s) => ({ journeys: [...s.journeys, j] })),
  addStopToJourney: (journeyId, poi) =>
    set((s) => ({
      journeys: s.journeys.map((j) =>
        j.id === journeyId
          ? {
              ...j,
              stops: [
                ...j.stops,
                {
                  id: `stop-${Date.now()}`,
                  journeyId,
                  poiId: poi.id,
                  poi,
                  orderIndex: j.stops.length,
                  estimatedDurationMin: 60,
                },
              ],
            }
          : j
      ),
    })),
  removeStop: (journeyId, stopId) =>
    set((s) => ({
      journeys: s.journeys.map((j) =>
        j.id === journeyId
          ? { ...j, stops: j.stops.filter((st) => st.id !== stopId).map((st, i) => ({ ...st, orderIndex: i })) }
          : j
      ),
    })),
  reorderStops: (journeyId, stops) =>
    set((s) => ({
      journeys: s.journeys.map((j) => (j.id === journeyId ? { ...j, stops } : j)),
    })),
}));
