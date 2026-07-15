import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';

// Vite bundles image imports with hashed URLs, which breaks Leaflet's default
// icon path lookup. This fixes it by pointing directly at the CDN images.
const busIcon = new L.Icon({
  iconUrl: 'https://cdn.jsdelivr.net/gh/pointhi/leaflet-color-markers@master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [30, 46],
  iconAnchor: [15, 46],
  popupAnchor: [0, -40],
});

const stopIcon = new L.Icon({
  iconUrl: 'https://cdn.jsdelivr.net/gh/pointhi/leaflet-color-markers@master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [22, 34],
  iconAnchor: [11, 34],
  popupAnchor: [0, -30],
});

function RecenterOnBus({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.setView(position, map.getZoom() < 12 ? 14 : map.getZoom(), { animate: true });
    }
  }, [position, map]);
  return null;
}

// Leaflet measures its container's size once, right when it mounts. If the
// container is inside a flex/viewport-height layout, that size can be wrong
// at that exact instant (before the browser finishes laying everything out,
// especially on mobile where the address bar resizes the real viewport
// height a moment after page load). The result is a blank/grey map. Calling
// invalidateSize() after mount, and again on resize, fixes it.
function FixBlankMap() {
  const map = useMap();
  useEffect(() => {
    const fix = () => map.invalidateSize();
    const t1 = setTimeout(fix, 100);
    const t2 = setTimeout(fix, 500);
    window.addEventListener('resize', fix);
    window.addEventListener('orientationchange', fix);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('resize', fix);
      window.removeEventListener('orientationchange', fix);
    };
  }, [map]);
  return null;
}

export default function MapView({ stops, busPosition }) {
  const center = busPosition
    ? [busPosition.lat, busPosition.lng]
    : stops && stops.length > 0
    ? [stops[0].lat, stops[0].lng]
    : [20.2961, 85.8245]; // fallback: Bhubaneswar

  const polylinePositions = (stops || []).map((s) => [s.lat, s.lng]);

  return (
    <MapContainer center={center} zoom={13} scrollWheelZoom={true} style={{ width: '100%', height: '100%' }}>
      <FixBlankMap />
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {polylinePositions.length > 1 && (
        <Polyline positions={polylinePositions} pathOptions={{ color: '#1d4ed8', weight: 4, opacity: 0.6 }} />
      )}

      {(stops || []).map((stop, idx) => (
        <Marker key={idx} position={[stop.lat, stop.lng]} icon={stopIcon}>
          <Popup>{stop.name}</Popup>
        </Marker>
      ))}

      {busPosition && (
        <>
          <Marker position={[busPosition.lat, busPosition.lng]} icon={busIcon}>
            <Popup>Bus current location</Popup>
          </Marker>
          <RecenterOnBus position={[busPosition.lat, busPosition.lng]} />
        </>
      )}
    </MapContainer>
  );
}
