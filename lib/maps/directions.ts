export function buildGoogleMapsUrl(stops: { lat: number; lng: number; name: string }[], mode = "walking") {
  if (stops.length < 2) return "#";
  const origin = `${stops[0].lat},${stops[0].lng}`;
  const dest = `${stops[stops.length - 1].lat},${stops[stops.length - 1].lng}`;
  const waypoints = stops.slice(1, -1).map(s => `${s.lat},${s.lng}`).join("|");
  let url = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=${mode}`;
  if (waypoints) url += `&waypoints=${waypoints}`;
  return url;
}
