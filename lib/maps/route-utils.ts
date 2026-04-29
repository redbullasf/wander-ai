import { MapRoute, POI } from "@/types";

const WALKING_MIN_PER_KM = 14;

export function buildRouteFromPois(pois: POI[], label?: string): MapRoute | null {
  if (pois.length < 2) {
    return null;
  }

  const distanceKm = getRouteDistanceKm(pois);
  return {
    poiIds: pois.map((poi) => poi.id),
    label,
    travelMode: "walking",
    distanceKm,
    durationMin: Math.max(12, Math.round(distanceKm * WALKING_MIN_PER_KM + Math.max(0, pois.length - 2) * 9)),
  };
}

export function getRouteDistanceKm(pois: POI[]) {
  if (pois.length < 2) {
    return 0;
  }

  let total = 0;
  for (let index = 0; index < pois.length - 1; index += 1) {
    total += haversineKm(pois[index], pois[index + 1]);
  }

  return Math.round(total * 10) / 10;
}

export function getPoiDistanceKm(from: POI, to: POI) {
  return Math.round(haversineKm(from, to) * 10) / 10;
}

export function getRoutePois(route: MapRoute | null | undefined, pois: POI[]) {
  if (!route) {
    return [];
  }

  return route.poiIds.flatMap((id) => {
    const poi = pois.find((item) => item.id === id);
    return poi ? [poi] : [];
  });
}

function haversineKm(from: POI, to: POI) {
  const lat1 = degreesToRadians(from.lat);
  const lat2 = degreesToRadians(to.lat);
  const latDelta = degreesToRadians(to.lat - from.lat);
  const lngDelta = degreesToRadians(to.lng - from.lng);

  const a =
    Math.sin(latDelta / 2) * Math.sin(latDelta / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(lngDelta / 2) * Math.sin(lngDelta / 2);

  return 6371 * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function degreesToRadians(value: number) {
  return (value * Math.PI) / 180;
}
