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
  const [checkingResume, setCheckingResume] = useState(true);
  const intervalRef = useRef(null);

  const token = localStorage.getItem('driverToken');

  useEffect(() => {
    if (!token) {
      navigate('/driver/login');
      return;
    }
    setDriver(JSON.parse(localStorage.getItem('driverInfo') || '{}'));

    api
      .getRoutes()
      .then(setRoutes)
      .catch((err) => setError(err.message));

    // Recover an in-progress trip if the driver navigated away, refreshed, or
    // logged back in without tapping "End Trip" first - otherwise they'd be stuck:
    // the backend already blocks starting a second trip, but the old UI had no way
    // to see or resume the one still running.
    api
      .getMyActiveTrip(token)
      .then(({ trip }) => {
        if (trip && trip.status === 'active') {
          setActiveTrip(trip);
          resumeBroadcasting(trip._id);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setCheckingResume(false));

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  // Shared by both "Start Trip" and "resume an existing trip on page load" -
  // rejoins the socket room and restarts the 30-second broadcast loop.
  function resumeBroadcasting(tripId) {
    const socket = getSocket();
    socket.emit('driver-join-trip', tripId);

    if (intervalRef.current) clearInterval(intervalRef.current);
    sendOnePosition(tripId);
    intervalRef.current = setInterval(() => sendOnePosition(tripId), BROADCAST_INTERVAL_MS);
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
      resumeBroadcasting(trip._id);
    } catch (err) {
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
    localStorage.removeItem('driverToken');
    localStorage.removeItem('driverInfo');
    navigate('/');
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

        {checkingResume ? (
          <div className="bg-white rounded-xl shadow p-5 text-center text-sm text-gray-400">
            Checking for an existing trip...
          </div>
        ) : !activeTrip ? (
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
          </div>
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

            <p className="text-sm text-gray-500 mb-1">
              {activeTrip.routeId && activeTrip.routeId.name
                ? `Trip active on ${activeTrip.routeId.name}.`
                : 'Trip active on this route.'}
            </p>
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
