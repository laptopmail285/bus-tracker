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

// Finds exactly where the bus sits along the route, for a "where is my train"-style
// track UI. Projects the bus's GPS point onto each stop-to-stop segment and picks
// the segment it's closest to, returning how far along that segment it is (0 to 1).
//
// Uses a flat equirectangular approximation (fine at the scale of a single bus route -
// a few km to a few tens of km - error is negligible over such short distances).
export function computeRouteProgress(stops, lat, lng) {
  if (!stops || stops.length < 2 || typeof lat !== 'number' || typeof lng !== 'number') {
    return null;
  }

  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;

  // Use the first stop's latitude as the reference for the flat-earth x-scale correction
  const refLat = toRad(stops[0].lat);
  const cosRef = Math.cos(refLat);

  const project = (latDeg, lngDeg) => ({
    x: toRad(lngDeg) * cosRef,
    y: toRad(latDeg),
  });

  const busP = project(lat, lng);

  let best = null;

  for (let i = 0; i < stops.length - 1; i++) {
    const a = project(stops[i].lat, stops[i].lng);
    const b = project(stops[i + 1].lat, stops[i + 1].lng);

    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSq = dx * dx + dy * dy;

    let t = lengthSq === 0 ? 0 : ((busP.x - a.x) * dx + (busP.y - a.y) * dy) / lengthSq;
    t = Math.max(0, Math.min(1, t));

    const projX = a.x + t * dx;
    const projY = a.y + t * dy;
    const projLat = toDeg(projY);
    const projLng = toDeg(projX / cosRef);

    const distKm = haversineDistanceKm(lat, lng, projLat, projLng);

    if (!best || distKm < best.distKm) {
      best = { segmentIndex: i, progress: t, distKm };
    }
  }

  return best; // { segmentIndex, progress (0-1 along that segment), distKm (perpendicular distance off route) }
}
