import { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { describeGeolocationError } from '../services/geo';

const BROADCAST_INTERVAL_MS = 30000; // 30 seconds, matches the plan

export default function DriverDashboard() {
  const navigate = useNavigate();
  const [driver, setDriver] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [activeTrip, setActiveTrip] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('idle'); // idle | broadcasting | error
  const [lastSentAt, setLastSentAt] = useState(null);
  const [error, setError] = useState('');
  const [showManageRoutes, setShowManageRoutes] = useState(false);
  const [deletingRouteId, setDeletingRouteId] = useState('');
  const [routesLoading, setRoutesLoading] = useState(true);
  const intervalRef = useRef(null);

  const token = localStorage.getItem('driverToken');

  function handleSessionReplaced(err) {
    if (err && err.code === 'SESSION_REPLACED') {
      localStorage.removeItem('driverToken');
      localStorage.removeItem('driverInfo');
      navigate('/driver/login', { state: { message: err.message } });
      return true;
    }
    return false;
  }

  useEffect(() => {
    if (!token) {
      navigate('/driver/login');
      return;
    }
    setDriver(JSON.parse(localStorage.getItem('driverInfo') || '{}'));

    api
      .getRoutes()
      .then(setRoutes)
      .catch((err) => setError(err.message))
      .finally(() => setRoutesLoading(false));

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If the server auto-ends this trip (e.g. no GPS update for 5 minutes),
  // clear the "live" UI here too instead of leaving it stuck on "Broadcasting".
  useEffect(() => {
    if (!activeTrip) return;

    const socket = getSocket();
    function onTripEnded(data) {
      if (data.tripId !== activeTrip._id) return;
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = null;
      setActiveTrip(null);
      setGpsStatus('idle');
      setLastSentAt(null);
      setError(
        data.reason === 'no-gps-signal'
          ? 'Trip auto-ended — no GPS location was received for 5 minutes. Check location permission and start again.'
          : 'This trip was ended.'
      );
    }

    socket.on('trip-ended', onTripEnded);
    return () => socket.off('trip-ended', onTripEnded);
  }, [activeTrip]);

  function sendOnePosition(tripId) {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      setError('This device/browser does not support GPS location.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const socket = getSocket();
        socket.emit('driver-broadcast-location', {
          tripId,
          lat: latitude,
          lng: longitude,
        });
        setGpsStatus('broadcasting');
        setLastSentAt(new Date());
      },
      (err) => {
        console.error('Geolocation error:', err);
        setGpsStatus('error');
        setError(describeGeolocationError(err));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  async function handleStartTrip() {
    setError('');
    if (!selectedRouteId) {
      setError('Please select a route first.');
      return;
    }
    try {
      const trip = await api.startTrip(token, selectedRouteId);
      setActiveTrip(trip);

      const socket = getSocket();
      socket.emit('driver-join-trip', trip._id);

      // Send the first position immediately, then every 30 seconds
      sendOnePosition(trip._id);
      intervalRef.current = setInterval(() => sendOnePosition(trip._id), BROADCAST_INTERVAL_MS);
    } catch (err) {
      if (handleSessionReplaced(err)) return;
      setError(err.message);
    }
  }

  async function handleEndTrip() {
    if (!activeTrip) return;
    try {
      await api.endTrip(token, activeTrip._id);
      const socket = getSocket();
      socket.emit('driver-end-trip', activeTrip._id);
    } catch (err) {
      if (handleSessionReplaced(err)) return;
      setError(err.message);
    } finally {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = null;
      setActiveTrip(null);
      setGpsStatus('idle');
      setLastSentAt(null);
    }
  }

  function handleLogout() {
    if (token) {
      api.driverLogout(token).catch(() => {}); // best-effort - clear locally regardless
    }
    localStorage.removeItem('driverToken');
    localStorage.removeItem('driverInfo');
    navigate('/');
  }

  async function handleDeleteRoute(route) {
    const confirmed = window.confirm(`Delete route "${route.routeCode} — ${route.name}"? This cannot be undone.`);
    if (!confirmed) return;

    setError('');
    setDeletingRouteId(route._id);
    try {
      await api.deleteRoute(token, route._id);
      setRoutes((prev) => prev.filter((r) => r._id !== route._id));
      if (selectedRouteId === route._id) setSelectedRouteId('');
    } catch (err) {
      if (handleSessionReplaced(err)) return;
      setError(err.message);
    } finally {
      setDeletingRouteId('');
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 px-6 py-8">
      <div className="max-w-md mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-xl font-bold text-brand-dark">Driver Dashboard</h1>
            {driver && <p className="text-sm text-gray-500">{driver.name} • Bus {driver.busId}</p>}
          </div>
          <button onClick={handleLogout} className="text-sm text-red-600">Logout</button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
            {error}
          </div>
        )}

        {!activeTrip ? (
          routesLoading ? (
            <DashboardSkeleton />
          ) : (
          <div className="bg-white rounded-xl shadow p-5">
            <Link
              to="/driver/create-route"
              className="block w-full text-center bg-white border-2 border-brand text-brand font-semibold py-3 rounded-lg hover:bg-blue-50 transition mb-4"
            >
              ➕ Create New Route
            </Link>

            <label className="block text-sm font-medium text-gray-700 mb-2">Select Your Route</label>
            <select
              value={selectedRouteId}
              onChange={(e) => setSelectedRouteId(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 mb-4 focus:outline-none focus:ring-2 focus:ring-brand"
            >
              <option value="">-- Choose a route --</option>
              {routes.map((r) => (
                <option key={r._id} value={r._id}>{r.routeCode} — {r.name}</option>
              ))}
            </select>

            <button
              onClick={handleStartTrip}
              className="w-full bg-green-600 text-white font-semibold py-3 rounded-lg hover:bg-green-700 transition"
            >
              ▶ Start Trip
            </button>

            <button
              onClick={() => setShowManageRoutes((v) => !v)}
              className="w-full text-center text-sm text-gray-500 mt-4 py-2"
            >
              {showManageRoutes ? '▲ Hide route management' : '▼ Manage routes'}
            </button>

            {showManageRoutes && (
              <div className="mt-2 border-t border-gray-100 pt-3 space-y-2">
                {routes.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-2">No routes yet.</p>
                )}
                {routes.map((r) => (
                  <div
                    key={r._id}
                    className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{r.routeCode} — {r.name}</p>
                      <p className="text-xs text-gray-400">{r.stops.length} stops</p>
                    </div>
                    <button
                      onClick={() => handleDeleteRoute(r)}
                      disabled={deletingRouteId === r._id}
                      className="text-red-600 text-xs font-semibold px-3 py-1.5 rounded-md hover:bg-red-50 disabled:opacity-50 flex-shrink-0"
                    >
                      {deletingRouteId === r._id ? 'Deleting...' : '🗑 Delete'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          )
        ) : (
          <div className="bg-white rounded-xl shadow p-5">
            <div className="flex items-center gap-2 mb-4">
              <span
                className={`w-3 h-3 rounded-full ${
                  gpsStatus === 'broadcasting' ? 'bg-green-500 animate-pulse' : gpsStatus === 'error' ? 'bg-red-500' : 'bg-gray-400'
                }`}
              />
              <span className="text-sm font-medium">
                {gpsStatus === 'broadcasting' && 'Broadcasting live location'}
                {gpsStatus === 'error' && 'GPS error — passengers cannot see you'}
                {gpsStatus === 'idle' && 'Starting up...'}
              </span>
            </div>

            <p className="text-sm text-gray-500 mb-1">Trip active on this route.</p>
            {lastSentAt && (
              <p className="text-xs text-gray-400 mb-4">
                Last location sent: {lastSentAt.toLocaleTimeString()}
              </p>
            )}

            <button
              onClick={handleEndTrip}
              className="w-full bg-red-600 text-white font-semibold py-3 rounded-lg hover:bg-red-700 transition"
            >
              ■ End Trip
            </button>
          </div>
        )}

        <p className="text-xs text-gray-400 mt-6 text-center">
          Keep this page open and your screen on while driving the trip.
        </p>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="bg-white rounded-xl shadow p-5 animate-pulse">
      <div className="h-12 w-full bg-gray-200 rounded-lg mb-4" />

      <div className="h-3 w-28 bg-gray-200 rounded mb-2" />
      <div className="h-12 w-full bg-gray-200 rounded-lg mb-4" />

      <div className="h-12 w-full bg-gray-300 rounded-lg" />

      <div className="h-3 w-32 bg-gray-100 rounded mx-auto mt-4" />
    </div>
  );
}
