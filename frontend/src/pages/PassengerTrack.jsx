import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import MapView from '../components/MapView';
import StopTracker from '../components/StopTracker';
import { haversineDistanceKm, estimateEtaMinutes, findNextStop } from '../services/geo';

export default function PassengerTrack() {
  const { tripId } = useParams();
  const [trip, setTrip] = useState(null);
  const [route, setRoute] = useState(null);
  const [busPosition, setBusPosition] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('connecting'); // connecting | live | offline | ended
  const [lastUpdateAt, setLastUpdateAt] = useState(null);
  const [error, setError] = useState('');
  const [endedReason, setEndedReason] = useState('');

  // Load the trip + its route once on mount
  useEffect(() => {
    api
      .getTrip(tripId)
      .then((t) => {
        setTrip(t);
        setRoute(t.routeId); // populated by backend
        if (t.status === 'ended') {
          setConnectionStatus('ended');
        } else if (t.lastLat && t.lastLng) {
          setBusPosition({ lat: t.lastLat, lng: t.lastLng });
          setLastUpdateAt(t.lastUpdate ? new Date(t.lastUpdate) : null);
          setConnectionStatus('live');
        }
      })
      .catch((err) => setError(err.message));
  }, [tripId]);

  // Real-time subscription
  useEffect(() => {
    const socket = getSocket();
    socket.emit('passenger-watch-trip', tripId);

    function onLocationUpdate(data) {
      if (data.tripId !== tripId) return;
      setBusPosition({ lat: data.lat, lng: data.lng });
      setLastUpdateAt(new Date(data.timestamp));
      setConnectionStatus('live');
    }

    function onDriverOffline(data) {
      if (data.tripId !== tripId) return;
      setConnectionStatus('offline');
    }

    function onTripEnded(data) {
      if (data.tripId !== tripId) return;
      setConnectionStatus('ended');
      setEndedReason(data.reason || '');
    }

    socket.on('location-update', onLocationUpdate);
    socket.on('driver-offline', onDriverOffline);
    socket.on('trip-ended', onTripEnded);

    return () => {
      socket.emit('passenger-unwatch-trip', tripId);
      socket.off('location-update', onLocationUpdate);
      socket.off('driver-offline', onDriverOffline);
      socket.off('trip-ended', onTripEnded);
    };
  }, [tripId]);

  const nextStop = route && busPosition ? findNextStop(route.stops, busPosition.lat, busPosition.lng) : null;
  const distanceKm = nextStop && busPosition
    ? haversineDistanceKm(busPosition.lat, busPosition.lng, nextStop.lat, nextStop.lng)
    : null;
  const etaMin = distanceKm !== null ? estimateEtaMinutes(distanceKm) : null;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <div className="px-6 py-4 bg-white shadow-sm flex items-center justify-between">
        <div>
          <Link to="/passenger" className="text-xs text-brand">&larr; Back to routes</Link>
          <h1 className="text-lg font-bold text-brand-dark">
            {route ? route.name : 'Loading route...'}
          </h1>
          {trip && <p className="text-xs text-gray-500">Bus {trip.busId}</p>}
        </div>
        <StatusBadge status={connectionStatus} />
      </div>

      {error && (
        <div className="bg-red-50 border-b border-red-200 text-red-700 text-sm px-6 py-3">{error}</div>
      )}

      {connectionStatus === 'offline' && (
        <div className="bg-yellow-50 border-b border-yellow-200 text-yellow-800 text-sm px-6 py-3 font-medium">
          ⚠ Network Error — this bus has lost connection. Showing its last known location.
        </div>
      )}

      {connectionStatus === 'ended' && (
        <div className="bg-gray-100 border-b border-gray-200 text-gray-700 text-sm px-6 py-3 font-medium">
          {endedReason === 'no-gps-signal'
            ? 'This trip was automatically ended — the bus stopped sending its location.'
            : 'This trip has ended.'}
        </div>
      )}

      <div className="flex-1" style={{ minHeight: '50vh' }}>
        {route ? (
          <MapView stops={route.stops} busPosition={busPosition} />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400">Loading map...</div>
        )}
      </div>

      {route && <StopTracker stops={route.stops} busPosition={busPosition} />}

      <div className="bg-white shadow-inner px-6 py-4 border-t border-gray-100">
        {nextStop ? (
          <>
            <p className="text-sm text-gray-500">Next Stop</p>
            <p className="font-semibold">{nextStop.name}</p>
            {etaMin !== null && (
              <p className="text-sm text-gray-500 mt-1">
                Approx. {etaMin} min away ({distanceKm.toFixed(1)} km)
              </p>
            )}
          </>
        ) : (
          <p className="text-sm text-gray-400">Waiting for bus location...</p>
        )}
        {lastUpdateAt && (
          <p className="text-xs text-gray-400 mt-2">Last updated: {lastUpdateAt.toLocaleTimeString()}</p>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    connecting: { text: 'Connecting...', className: 'bg-gray-100 text-gray-600' },
    live: { text: '● Live', className: 'bg-green-100 text-green-700' },
    offline: { text: '● Offline', className: 'bg-red-100 text-red-700' },
    ended: { text: 'Ended', className: 'bg-gray-200 text-gray-600' },
  };
  const s = map[status] || map.connecting;
  return <span className={`text-xs font-semibold px-3 py-1 rounded-full ${s.className}`}>{s.text}</span>;
}
