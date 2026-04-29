"use client";

import { useEffect, useMemo, useRef } from "react";
import { useMapStore } from "@/stores/map-store";
import { POI } from "@/types";
import mapboxgl, { GeoJSONSource, LngLatBounds } from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { getRoutePois } from "@/lib/maps/route-utils";
import { Footprints, Route as RouteIcon, X } from "lucide-react";

const categoryColors: Record<string, string> = {
  sights: "#eb4a24",
  restaurants: "#f59e0b",
  museums: "#8b5cf6",
  parks: "#22c55e",
  nightlife: "#ec4899",
  shopping: "#06b6d4",
  cafes: "#92400e",
};

function MapViewInner({
  pois,
  routePois,
  onPoiClick,
}: {
  pois: POI[];
  routePois: POI[];
  onPoiClick?: (poi: POI) => void;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const onPoiClickRef = useRef(onPoiClick);
  const center = useMapStore((state) => state.center);
  const highlightedPoiIds = useMapStore((state) => state.highlightedPoiIds);
  const selectedPoi = useMapStore((state) => state.selectedPoi);

  useEffect(() => {
    onPoiClickRef.current = onPoiClick;
  }, [onPoiClick]);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) {
      return;
    }

    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (!token || token === "your-mapbox-token-here") {
      return;
    }

    mapboxgl.accessToken = token;
    const map = new mapboxgl.Map({
      container: mapRef.current,
      style: "mapbox://styles/mapbox/light-v11",
      center: [center[0], center[1]],
      zoom: 13,
    });

    map.addControl(new mapboxgl.NavigationControl(), "top-right");
    map.on("load", () => ensureRouteLayers(map));
    mapInstance.current = map;

    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, [center]);

  useEffect(() => {
    mapInstance.current?.flyTo({ center: [center[0], center[1]], duration: 1200 });
  }, [center]);

  useEffect(() => {
    const map = mapInstance.current;
    if (!map) {
      return;
    }

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    pois.forEach((poi) => {
      const wrapper = document.createElement("div");
      wrapper.style.cssText = "width:32px;height:32px;cursor:pointer;";

      const dot = document.createElement("div");
      const isActive = highlightedPoiIds.includes(poi.id) || selectedPoi?.id === poi.id;
      dot.style.cssText = `width:100%;height:100%;border-radius:50%;background:${categoryColors[poi.category] || "#666"};border:3px solid white;box-shadow:${isActive ? "0 0 0 6px rgba(235,74,36,0.18), 0 4px 14px rgba(0,0,0,0.35)" : "0 2px 8px rgba(0,0,0,0.25)"};transform:${isActive ? "scale(1.2)" : "scale(1)"};transition:transform 0.15s ease, box-shadow 0.15s ease;`;

      wrapper.appendChild(dot);
      wrapper.addEventListener("mouseenter", () => {
        dot.style.transform = "scale(1.35)";
        dot.style.boxShadow = "0 4px 12px rgba(0,0,0,0.35)";
      });
      wrapper.addEventListener("mouseleave", () => {
        dot.style.transform = isActive ? "scale(1.2)" : "scale(1)";
        dot.style.boxShadow = isActive ? "0 0 0 6px rgba(235,74,36,0.18), 0 4px 14px rgba(0,0,0,0.35)" : "0 2px 8px rgba(0,0,0,0.25)";
      });
      wrapper.addEventListener("click", (event) => {
        event.stopPropagation();
        onPoiClickRef.current?.(poi);
      });

      const marker = new mapboxgl.Marker({ element: wrapper, anchor: "center" }).setLngLat([poi.lng, poi.lat]).addTo(map);
      markersRef.current.push(marker);
    });
  }, [highlightedPoiIds, pois, selectedPoi?.id]);

  useEffect(() => {
    const map = mapInstance.current;
    if (!map) {
      return;
    }

    const updateRoute = () => {
      ensureRouteLayers(map);
      const source = map.getSource("wanderai-route") as GeoJSONSource | undefined;
      if (!source) {
        return;
      }

      source.setData(createRouteFeatureCollection(routePois));

      if (routePois.length >= 2) {
        const bounds = new LngLatBounds([routePois[0].lng, routePois[0].lat], [routePois[0].lng, routePois[0].lat]);
        routePois.forEach((poi) => bounds.extend([poi.lng, poi.lat]));
        map.fitBounds(bounds, { padding: 80, duration: 900, maxZoom: 14 });
      }
    };

    if (!map.isStyleLoaded()) {
      map.once("load", updateRoute);
      return;
    }

    updateRoute();
  }, [routePois]);

  return <div ref={mapRef} className="h-full w-full" />;
}

function MapFallback({
  pois,
  routePois,
  onPoiClick,
}: {
  pois: POI[];
  routePois: POI[];
  onPoiClick?: (poi: POI) => void;
}) {
  const highlightedPoiIds = useMapStore((state) => state.highlightedPoiIds);
  const selectedPoi = useMapStore((state) => state.selectedPoi);

  if (!pois.length) {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-blue-50 to-blue-100 dark:from-surface-900 dark:to-surface-950">
        <div className="px-4 text-center">
          <p className="mb-3 text-4xl">🗺️</p>
          <p className="font-display text-lg font-semibold">Map View</p>
          <p className="mt-1 text-sm text-surface-800/50 dark:text-surface-200/50">No places loaded for this city yet.</p>
        </div>
      </div>
    );
  }

  const bounds = getPoiBounds(pois);
  const routePoints = routePois.map((poi) => getProjectedPoint(poi, bounds));

  return (
    <div className="relative h-full w-full overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.95),_rgba(191,219,254,0.6)_35%,_rgba(148,163,184,0.15)_100%)] dark:bg-[radial-gradient(circle_at_top_left,_rgba(28,25,23,0.95),_rgba(15,14,13,1)_65%)]">
      <div className="absolute inset-0 opacity-40" style={{ backgroundImage: "linear-gradient(to right, rgba(15,23,42,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.08) 1px, transparent 1px)", backgroundSize: "56px 56px" }} />
      <div className="absolute left-4 top-4 z-10 rounded-2xl bg-white/90 px-4 py-3 shadow-lg shadow-black/5 backdrop-blur dark:bg-surface-900/80">
        <p className="font-display text-lg font-semibold">Interactive Demo Map</p>
        <p className="text-xs text-surface-800/50 dark:text-surface-200/50">Mapbox is optional. You can still browse, plan routes, and book from this preview.</p>
      </div>

      {routePoints.length >= 2 && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full">
          <polyline
            fill="none"
            stroke="rgba(255,255,255,0.92)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={routePoints.map((point) => `${point.x}% ${point.y}%`).join(" ")}
          />
          <polyline
            fill="none"
            stroke="#eb4a24"
            strokeWidth="6"
            strokeDasharray="10 10"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={routePoints.map((point) => `${point.x}% ${point.y}%`).join(" ")}
          />
        </svg>
      )}

      {pois.map((poi) => {
        const point = getProjectedPoint(poi, bounds);
        const isActive = highlightedPoiIds.includes(poi.id) || selectedPoi?.id === poi.id;

        return (
          <button
            key={poi.id}
            type="button"
            onClick={() => onPoiClick?.(poi)}
            className="group absolute -translate-x-1/2 -translate-y-1/2 text-left"
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
          >
            <div
              className="flex h-9 w-9 items-center justify-center rounded-full border-4 border-white text-white shadow-lg transition-all group-hover:scale-110"
              style={{
                backgroundColor: categoryColors[poi.category] || "#666",
                boxShadow: isActive ? "0 0 0 8px rgba(235,74,36,0.14)" : undefined,
                transform: isActive ? "scale(1.12)" : undefined,
              }}
            >
              <span className="text-xs font-bold">{poi.name.charAt(0)}</span>
            </div>
            <div className="mt-2 min-w-28 rounded-xl bg-white/95 px-3 py-2 text-xs shadow-lg shadow-black/10 backdrop-blur dark:bg-surface-900/90">
              <p className="font-semibold text-surface-900 dark:text-surface-50">{poi.name}</p>
              <p className="text-surface-800/50 dark:text-surface-200/50">{poi.category}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function MapView({ pois, onPoiClick }: { pois: POI[]; onPoiClick?: (poi: POI) => void }) {
  const journeyRoute = useMapStore((state) => state.journeyRoute);
  const previewRoute = useMapStore((state) => state.previewRoute);
  const clearPreviewRoute = useMapStore((state) => state.clearPreviewRoute);
  const route = previewRoute ?? journeyRoute;
  const routePois = useMemo(() => getRoutePois(route, pois), [pois, route]);
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

  return (
    <div className="relative h-full w-full">
      {!token || token === "your-mapbox-token-here" ? (
        <MapFallback pois={pois} routePois={routePois} onPoiClick={onPoiClick} />
      ) : (
        <MapViewInner pois={pois} routePois={routePois} onPoiClick={onPoiClick} />
      )}
      {previewRoute && routePois.length >= 2 && (
        <div className="absolute bottom-4 left-4 z-20 max-w-xs rounded-2xl bg-white/92 p-4 shadow-xl shadow-black/10 backdrop-blur dark:bg-surface-900/92">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-brand-600">
              <RouteIcon className="h-4 w-4" />
              <p className="text-xs font-semibold uppercase tracking-[0.18em]">AI Route</p>
            </div>
            <button onClick={clearPreviewRoute} className="rounded-full p-1 transition hover:bg-surface-100 dark:hover:bg-surface-800">
              <X className="h-4 w-4" />
            </button>
          </div>
          <h3 className="mt-2 font-display text-xl font-bold">{previewRoute.label ?? "Live route preview"}</h3>
          <div className="mt-3 flex gap-3 text-sm text-surface-800/60 dark:text-surface-200/60">
            {previewRoute.distanceKm && <span className="inline-flex items-center gap-1"><Footprints className="h-4 w-4" />{previewRoute.distanceKm} km</span>}
            {previewRoute.durationMin && <span>{previewRoute.durationMin} min</span>}
            <span>{previewRoute.poiIds.length} stops</span>
          </div>
          <p className="mt-3 text-xs text-surface-800/55 dark:text-surface-200/55">
            {routePois.map((poi) => poi.name).join(" → ")}
          </p>
        </div>
      )}
    </div>
  );
}

function ensureRouteLayers(map: mapboxgl.Map) {
  if (!map.getSource("wanderai-route")) {
    map.addSource("wanderai-route", {
      type: "geojson",
      data: createRouteFeatureCollection([]),
    });
  }

  if (!map.getLayer("wanderai-route-glow")) {
    map.addLayer({
      id: "wanderai-route-glow",
      type: "line",
      source: "wanderai-route",
      paint: {
        "line-color": "#ffffff",
        "line-width": 12,
        "line-opacity": 0.88,
      },
    });
  }

  if (!map.getLayer("wanderai-route-line")) {
    map.addLayer({
      id: "wanderai-route-line",
      type: "line",
      source: "wanderai-route",
      paint: {
        "line-color": "#eb4a24",
        "line-width": 6,
        "line-dasharray": [2, 2],
      },
    });
  }
}

function createRouteFeatureCollection(routePois: POI[]) {
  return {
    type: "FeatureCollection" as const,
    features: routePois.length >= 2
      ? [
          {
            type: "Feature" as const,
            geometry: {
              type: "LineString" as const,
              coordinates: routePois.map((poi) => [poi.lng, poi.lat]),
            },
            properties: {},
          },
        ]
      : [],
  };
}

function getPoiBounds(pois: POI[]) {
  const lats = pois.map((poi) => poi.lat);
  const lngs = pois.map((poi) => poi.lng);
  return {
    minLat: Math.min(...lats),
    maxLat: Math.max(...lats),
    minLng: Math.min(...lngs),
    maxLng: Math.max(...lngs),
  };
}

function getProjectedPoint(
  poi: POI,
  bounds: { minLat: number; maxLat: number; minLng: number; maxLng: number }
) {
  const latRange = bounds.maxLat - bounds.minLat || 0.01;
  const lngRange = bounds.maxLng - bounds.minLng || 0.01;

  return {
    x: 14 + ((poi.lng - bounds.minLng) / lngRange) * 72,
    y: 14 + ((bounds.maxLat - poi.lat) / latRange) * 72,
  };
}
