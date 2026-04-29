import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  buildJourneyStopsFromPois,
  createJourney,
  createTrip,
  DEFAULT_TRIPS,
  getCityMeta,
  isSupportedCity,
  SupportedCity,
} from "@/lib/demo-data";
import { BookingEvidence, BookingProofStatus, BookingRecord, CuratedItinerary, Journey, POI, TasteProfile, TravelerBookingProfile, Trip } from "@/types";

interface BookingInput {
  datetime: string;
  partySize: number;
  referenceNumber?: string;
  status?: BookingRecord["status"];
  automationMode?: BookingRecord["automationMode"];
  amount?: number;
  currency?: string;
  serviceFee?: number;
  handoffUrl?: string;
  handoffLabel?: string;
  traveler?: TravelerBookingProfile;
  proofStatus?: BookingProofStatus;
  evidence?: BookingEvidence;
}

interface BookingEvidenceInput {
  status: Extract<BookingRecord["status"], "confirmed" | "proof_pending" | "action_required">;
  proofStatus: BookingProofStatus;
  referenceNumber?: string;
  evidence: BookingEvidence;
}

interface JourneyReplaceInput {
  pois: POI[];
  title?: string;
  timeOfDay?: string;
  source?: Journey["source"];
}

interface TripStoreState {
  trips: Trip[];
  activeJourneyIdByTrip: Record<string, string | null>;
  deletedTripIds: string[];
  tasteProfile: Partial<TasteProfile> | null;
  travelerProfile: TravelerBookingProfile;
  ensureTrip: (tripId: string) => void;
  createTripFromCity: (city: SupportedCity) => string;
  deleteTrip: (tripId: string) => void;
  setTasteProfile: (profile: Partial<TasteProfile>) => void;
  setTravelerProfile: (profile: Partial<TravelerBookingProfile>) => void;
  setActiveJourney: (tripId: string, journeyId: string | null) => void;
  addStopToJourney: (tripId: string, journeyId: string, poi: POI) => void;
  removeStop: (tripId: string, journeyId: string, stopId: string) => void;
  replaceJourneyWithPois: (tripId: string, input: JourneyReplaceInput) => string | null;
  importItinerary: (tripId: string, itinerary: CuratedItinerary, pois: POI[]) => void;
  applyBookingToPoi: (tripId: string, poi: POI, booking: BookingInput) => void;
  attachBookingEvidence: (tripId: string, bookingId: string, proof: BookingEvidenceInput) => void;
}

function cloneTrip<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function createDefaultState() {
  const trips = DEFAULT_TRIPS.map((trip) => cloneTrip(trip));
  const activeJourneyIdByTrip = trips.reduce<Record<string, string | null>>((acc, trip) => {
    acc[trip.id] = trip.journeys[0]?.id ?? null;
    return acc;
  }, {});

  return {
    trips,
    activeJourneyIdByTrip,
    deletedTripIds: [],
    tasteProfile: null,
    travelerProfile: {
      fullName: "",
      email: "",
      phone: "",
      specialRequests: "",
    },
  };
}

function reorderStops(stops: Trip["journeys"][number]["stops"]) {
  return stops.map((stop, index) => ({
    ...stop,
    orderIndex: index,
  }));
}

function ensureJourneyForTrip(trip: Trip, activeJourneyId?: string | null) {
  if (trip.journeys.length > 0) {
    return trip.journeys.find((journey) => journey.id === activeJourneyId) ?? trip.journeys[0];
  }

  const city = isSupportedCity(trip.city) ? trip.city : "Barcelona";
  const journey = createJourney(trip.id, city);
  trip.journeys = [journey];
  return journey;
}

function hasJourneyContent(journey: Journey | undefined) {
  return Boolean(journey && journey.stops.length > 0);
}

function createJourneyVersion(trip: Trip, input: JourneyReplaceInput, activeJourneyId?: string | null, journeyId?: string) {
  const city = isSupportedCity(trip.city) ? trip.city : "Barcelona";
  const baseJourney = ensureJourneyForTrip(trip, activeJourneyId);
  const nextJourneyId = journeyId ?? `journey-${trip.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const nextJourney = createJourney(trip.id, city, {
    id: nextJourneyId,
    dayNumber: baseJourney.dayNumber,
    timeOfDay: input.timeOfDay ?? baseJourney.timeOfDay ?? "full_day",
    title: input.title ?? `Route in ${trip.city}`,
    source: input.source ?? "manual",
    createdAt: new Date().toISOString(),
    stops: buildJourneyStopsFromPois(nextJourneyId, input.pois),
  });

  trip.journeys =
    trip.journeys.length === 1 && !hasJourneyContent(baseJourney)
      ? [nextJourney]
      : [nextJourney, ...trip.journeys];
  return nextJourney;
}

function getProofStatus(status: BookingRecord["status"], proofStatus?: BookingRecord["proofStatus"]): BookingProofStatus {
  if (proofStatus) {
    return proofStatus;
  }

  if (status === "confirmed") {
    return "confirmed";
  }

  if (status === "action_required") {
    return "handoff_required";
  }

  if (status === "proof_pending") {
    return "proof_pending";
  }

  return "not_started";
}

function normalizeTrip(trip: Trip) {
  return {
    ...trip,
    journeys: trip.journeys.map((journey) => ({
      ...journey,
      stops: journey.stops.map((stop) => {
        if (!stop.booking) {
          return stop;
        }

        const rawStatus = String(stop.booking.status);
        const normalizedStatus = rawStatus === "mock_confirmed" ? "proof_pending" : stop.booking.status;
        return {
          ...stop,
          booking: {
            ...stop.booking,
            status: normalizedStatus,
            proofStatus: getProofStatus(normalizedStatus, stop.booking.proofStatus),
          },
        };
      }),
    })),
  };
}

function createBookingRecord(poi: POI, stopId: string, booking: BookingInput): BookingRecord {
  const status = booking.status ?? "proof_pending";
  return {
    id: `booking-${Date.now()}-${poi.id}`,
    journeyStopId: stopId,
    userId: "demo-user",
    poiId: poi.id,
    status,
    datetime: booking.datetime,
    partySize: booking.partySize,
    referenceNumber: booking.referenceNumber,
    automationMode: booking.automationMode,
    amount: booking.amount,
    currency: booking.currency,
    serviceFee: booking.serviceFee,
    handoffUrl: booking.handoffUrl,
    handoffLabel: booking.handoffLabel,
    traveler: booking.traveler,
    proofStatus: booking.proofStatus ?? getProofStatus(status),
    evidence: booking.evidence,
  };
}

export function getTripBookings(trip: Trip | undefined) {
  if (!trip) {
    return [];
  }

  return trip.journeys.flatMap((journey) =>
    journey.stops
      .filter((stop) => stop.booking)
      .map((stop) => ({
        ...stop.booking!,
        poi: stop.poi,
        journeyTitle: journey.title,
      }))
  );
}

export const useTripStore = create<TripStoreState>()(
  persist(
    (set) => ({
      ...createDefaultState(),

      ensureTrip: (tripId) =>
        set((state) => {
          if (state.deletedTripIds.includes(tripId)) {
            return state;
          }

          const existingTrip = state.trips.find((trip) => trip.id === tripId);
          if (existingTrip) {
            const normalizedTrip = cloneTrip(existingTrip);
            const journey = ensureJourneyForTrip(normalizedTrip, state.activeJourneyIdByTrip[tripId]);
            return {
              trips: state.trips.map((trip) => (trip.id === tripId ? normalizedTrip : trip)),
              activeJourneyIdByTrip: {
                ...state.activeJourneyIdByTrip,
                [tripId]: journey.id,
              },
            };
          }

          const seededTrip = DEFAULT_TRIPS.find((trip) => trip.id === tripId);
          if (!seededTrip) {
            return state;
          }

          return {
            trips: [...state.trips, cloneTrip(seededTrip)],
            activeJourneyIdByTrip: {
              ...state.activeJourneyIdByTrip,
              [tripId]: seededTrip.journeys[0]?.id ?? null,
            },
          };
        }),

      createTripFromCity: (city) => {
        const trip = createTrip(city, {
          startDate: new Date().toISOString().slice(0, 10),
        });

        set((state) => ({
          trips: [trip, ...state.trips],
          activeJourneyIdByTrip: {
            ...state.activeJourneyIdByTrip,
            [trip.id]: trip.journeys[0]?.id ?? null,
          },
        }));

        return trip.id;
      },

      deleteTrip: (tripId) =>
        set((state) => {
          const nextActiveJourneyIds = { ...state.activeJourneyIdByTrip };
          delete nextActiveJourneyIds[tripId];

          return {
            trips: state.trips.filter((trip) => trip.id !== tripId),
            activeJourneyIdByTrip: nextActiveJourneyIds,
            deletedTripIds: Array.from(new Set([...state.deletedTripIds, tripId])),
          };
        }),

      setTasteProfile: (profile) => set({ tasteProfile: profile }),

      setTravelerProfile: (profile) =>
        set((state) => ({
          travelerProfile: {
            ...state.travelerProfile,
            ...profile,
          },
        })),

      setActiveJourney: (tripId, journeyId) =>
        set((state) => ({
          activeJourneyIdByTrip: {
            ...state.activeJourneyIdByTrip,
            [tripId]: journeyId,
          },
        })),

      addStopToJourney: (tripId, journeyId, poi) =>
        set((state) => ({
          trips: state.trips.map((trip) => {
            if (trip.id !== tripId) {
              return trip;
            }

            return {
              ...trip,
              journeys: trip.journeys.map((journey) => {
                if (journey.id !== journeyId || journey.stops.some((stop) => stop.poiId === poi.id)) {
                  return journey;
                }

                return {
                  ...journey,
                  stops: reorderStops([
                    ...journey.stops,
                    {
                      id: `stop-${journeyId}-${poi.id}`,
                      journeyId,
                      poiId: poi.id,
                      poi,
                      orderIndex: journey.stops.length,
                      estimatedDurationMin: poi.category === "restaurants" ? 90 : 60,
                    },
                  ]),
                };
              }),
            };
          }),
        })),

      removeStop: (tripId, journeyId, stopId) =>
        set((state) => ({
          trips: state.trips.map((trip) => {
            if (trip.id !== tripId) {
              return trip;
            }

            return {
              ...trip,
              journeys: trip.journeys.map((journey) => {
                if (journey.id !== journeyId) {
                  return journey;
                }

                return {
                  ...journey,
                  stops: reorderStops(journey.stops.filter((stop) => stop.id !== stopId)),
                };
              }),
            };
          }),
        })),

      replaceJourneyWithPois: (tripId, input) => {
        if (!input.pois.length) {
          return null;
        }

        const nextJourneyId = `journey-${tripId}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        set((state) => ({
          trips: state.trips.map((trip) => {
            if (trip.id !== tripId) {
              return trip;
            }

            const workingTrip = cloneTrip(trip);
            createJourneyVersion(workingTrip, input, state.activeJourneyIdByTrip[tripId], nextJourneyId);
            return workingTrip;
          }),
          activeJourneyIdByTrip: {
            ...state.activeJourneyIdByTrip,
            [tripId]: nextJourneyId,
          },
        }));

        return nextJourneyId;
      },

      importItinerary: (tripId, itinerary, pois) =>
        set((state) => {
          const nextJourneyId = `journey-${tripId}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
          return {
            trips: state.trips.map((trip) => {
              if (trip.id !== tripId) {
                return trip;
              }

              const workingTrip = cloneTrip(trip);
              const currentJourney = ensureJourneyForTrip(workingTrip, state.activeJourneyIdByTrip[tripId]);
              const nextJourney = createJourney(tripId, isSupportedCity(workingTrip.city) ? workingTrip.city : "Barcelona", {
                id: nextJourneyId,
                dayNumber: currentJourney.dayNumber,
                timeOfDay: itinerary.durationDays > 1 ? "full_day" : "afternoon",
                title: itinerary.title,
                source: "discover",
                createdAt: new Date().toISOString(),
                stops: buildJourneyStopsFromPois(nextJourneyId, pois),
              });

              return {
                ...workingTrip,
                journeys:
                  workingTrip.journeys.length === 1 && !hasJourneyContent(currentJourney)
                    ? [nextJourney]
                    : [nextJourney, ...workingTrip.journeys],
              };
            }),
            activeJourneyIdByTrip: {
              ...state.activeJourneyIdByTrip,
              [tripId]: nextJourneyId,
            },
          };
        }),

      applyBookingToPoi: (tripId, poi, booking) =>
        set((state) => ({
          trips: state.trips.map((trip) => {
            if (trip.id !== tripId) {
              return trip;
            }

            const workingTrip = cloneTrip(trip);
            const activeJourneyId = state.activeJourneyIdByTrip[tripId];
            const journey = ensureJourneyForTrip(workingTrip, activeJourneyId);
            let stop = journey.stops.find((item) => item.poiId === poi.id);

            if (!stop) {
              stop = {
                id: `stop-${journey.id}-${poi.id}`,
                journeyId: journey.id,
                poiId: poi.id,
                poi,
                orderIndex: journey.stops.length,
                estimatedDurationMin: poi.category === "restaurants" ? 90 : 60,
              };
              journey.stops = reorderStops([...journey.stops, stop]);
            }

            journey.stops = journey.stops.map((item) =>
              item.id === stop!.id
                ? {
                    ...item,
                    booking: createBookingRecord(poi, item.id, booking),
                  }
                : item
            );

            return workingTrip;
          }),
        })),

      attachBookingEvidence: (tripId, bookingId, proof) =>
        set((state) => ({
          trips: state.trips.map((trip) => {
            if (trip.id !== tripId) {
              return trip;
            }

            return {
              ...trip,
              journeys: trip.journeys.map((journey) => ({
                ...journey,
                stops: journey.stops.map((stop) => {
                  if (stop.booking?.id !== bookingId) {
                    return stop;
                  }

                  return {
                    ...stop,
                    booking: {
                      ...stop.booking,
                      status: proof.status,
                      referenceNumber: proof.referenceNumber ?? stop.booking.referenceNumber,
                      proofStatus: proof.proofStatus,
                      evidence: proof.evidence,
                    },
                  };
                }),
              })),
            };
          }),
        })),

    }),
    {
      name: "wanderai-trip-store",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        trips: state.trips,
        activeJourneyIdByTrip: state.activeJourneyIdByTrip,
        deletedTripIds: state.deletedTripIds,
        tasteProfile: state.tasteProfile,
        travelerProfile: state.travelerProfile,
      }),
      merge: (persistedState, currentState) => {
        const merged = {
          ...currentState,
          ...(persistedState as Partial<TripStoreState>),
        };

        return {
          ...merged,
          trips: (merged.trips ?? []).map((trip) => normalizeTrip(trip)),
          travelerProfile: {
            ...currentState.travelerProfile,
            ...(merged.travelerProfile ?? {}),
          },
        };
      },
    }
  )
);

export function getTripById(trips: Trip[], tripId: string) {
  return trips.find((trip) => trip.id === tripId);
}

export function getTripSummary(trip: Trip) {
  const bookingCount = getTripBookings(trip).length;
  const journeyCount = trip.journeys.filter((journey) => journey.stops.length > 0).length;
  return {
    bookingCount,
    journeyCount,
    meta: getCityMeta(trip.city),
  };
}
