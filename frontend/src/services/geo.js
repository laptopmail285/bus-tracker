// Straight-line distance between two lat/lng points, in kilometers.
export function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Simple ETA assuming an average rural bus speed of 35 km/h.
// This is intentionally basic (no traffic/road data) - fine for a fixed-route testing app.
export function estimateEtaMinutes(distanceKm, avgSpeedKmh = 35) {
  if (distanceKm <= 0) return 0;
  return Math.round((distanceKm / avgSpeedKmh) * 60);
}

// Given the bus's current position and a route's ordered stops, find the next stop.
export function findNextStop(stops, lat, lng) {
  if (!stops || stops.length === 0) return null;
  let closestIdx = 0;
  let closestDist = Infinity;

  stops.forEach((stop, idx) => {
    const d = haversineDistanceKm(lat, lng, stop.lat, stop.lng);
    if (d < closestDist) {
      closestDist = d;
      closestIdx = idx;
    }
  });

  // Assume the next stop is the closest one ahead in order (simple heuristic for a fixed line route)
  const nextIdx = Math.min(closestIdx + 1, stops.length - 1);
  return stops[nextIdx];
}
