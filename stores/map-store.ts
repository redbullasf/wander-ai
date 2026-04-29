import { create } from "zustand";
import { MapRoute, POI } from "@/types";

interface MapState {
  center: [number, number];
  zoom: number;
  selectedPoi: POI | null;
  highlightedPoiIds: string[];
  journeyRoute: MapRoute | null;
  previewRoute: MapRoute | null;
  setCenter: (c: [number, number]) => void;
  setZoom: (z: number) => void;
  selectPoi: (p: POI | null) => void;
  setHighlighted: (ids: string[]) => void;
  setJourneyRoute: (route: MapRoute | null) => void;
  setPreviewRoute: (route: MapRoute | null) => void;
  clearPreviewRoute: () => void;
}

export const useMapStore = create<MapState>((set) => ({
  center: [2.1734, 41.3851], // Barcelona default
  zoom: 13,
  selectedPoi: null,
  highlightedPoiIds: [],
  journeyRoute: null,
  previewRoute: null,
  setCenter: (center) =>
    set((state) =>
      state.center[0] === center[0] && state.center[1] === center[1]
        ? state
        : { center }
    ),
  setZoom: (zoom) => set((state) => (state.zoom === zoom ? state : { zoom })),
  selectPoi: (selectedPoi) =>
    set((state) => (state.selectedPoi?.id === selectedPoi?.id ? state : { selectedPoi })),
  setHighlighted: (highlightedPoiIds) =>
    set((state) =>
      hasSameIds(state.highlightedPoiIds, highlightedPoiIds) ? state : { highlightedPoiIds }
    ),
  setJourneyRoute: (journeyRoute) =>
    set((state) => (isSameRoute(state.journeyRoute, journeyRoute) ? state : { journeyRoute })),
  setPreviewRoute: (previewRoute) =>
    set((state) => (isSameRoute(state.previewRoute, previewRoute) ? state : { previewRoute })),
  clearPreviewRoute: () => set((state) => (state.previewRoute === null ? state : { previewRoute: null })),
}));

function hasSameIds(left: string[], right: string[]) {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function isSameRoute(left: MapRoute | null, right: MapRoute | null) {
  if (left === right) {
    return true;
  }

  if (!left || !right) {
    return false;
  }

  return (
    left.label === right.label &&
    left.travelMode === right.travelMode &&
    left.durationMin === right.durationMin &&
    left.distanceKm === right.distanceKm &&
    left.source === right.source &&
    hasSameIds(left.poiIds, right.poiIds)
  );
}
