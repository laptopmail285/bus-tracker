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

// Works out how far along the route the bus currently is, for drawing a
// "where is my bus" stop-by-stop track.
// Returns:
//   passedIndex - index of the last stop the bus has reached/passed
//   nextIndex   - index of the stop the bus is heading to
//   ratio       - 0..1 progress of the bus between passedIndex and nextIndex
export function getRouteProgress(stops, lat, lng) {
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

  const nextIdx = Math.min(closestIdx + 1, stops.length - 1);

  if (nextIdx === closestIdx) {
    // Bus is at (or past) the final stop
    return { passedIndex: closestIdx, nextIndex: nextIdx, ratio: 1 };
  }

  const passed = stops[closestIdx];
  const next = stops[nextIdx];
  const legDistance = haversineDistanceKm(passed.lat, passed.lng, next.lat, next.lng);
  const distFromPassed = haversineDistanceKm(passed.lat, passed.lng, lat, lng);
  const ratio = legDistance > 0 ? Math.min(Math.max(distFromPassed / legDistance, 0), 1) : 0;

  return { passedIndex: closestIdx, nextIndex: nextIdx, ratio };
}

// Turns a browser GeolocationPositionError into a specific, actionable message.
// The generic "Could not get GPS location" message hides what's actually wrong -
// this tells the person exactly which of the 3 real causes it is.
export function describeGeolocationError(err) {
  if (!err || typeof err.code === 'undefined') {
    return 'Could not get GPS location. Make sure location permission is allowed.';
  }
  switch (err.code) {
    case 1: // PERMISSION_DENIED
      return 'Location permission is blocked for this site. Check your phone\'s Location/GPS is turned on, and in your browser tap the lock/info icon in the address bar → Permissions → Location → set to "Allow", then reload the page.';
    case 2: // POSITION_UNAVAILABLE
      return 'Your phone could not determine its location. Make sure Location/GPS is turned on in your phone settings, and that you have a clear view of the sky if indoors.';
    case 3: // TIMEOUT
      return 'Getting your location took too long. Try again - it usually works better outdoors or near a window.';
    default:
      return 'Could not get GPS location. Make sure location permission is allowed.';
  }
}
