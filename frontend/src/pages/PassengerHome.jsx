import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';

export default function PassengerHome() {
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [activeTrips, setActiveTrips] = useState([]);
  const [loadingTrips, setLoadingTrips] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getRoutes().then(setRoutes).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!selectedRouteId) {
      setActiveTrips([]);
      return;
    }
    setLoadingTrips(true);
    api
      .getActiveTrips(selectedRouteId)
      .then(setActiveTrips)
      .catch((err) => setError(err.message))
      .finally(() => setLoadingTrips(false));
  }, [selectedRouteId]);

  return (
    <div className="min-h-screen bg-gray-50 px-6 py-8">
      <div className="max-w-md mx-auto">
        <Link to="/" className="text-sm text-brand mb-4 inline-block">&larr; Back</Link>
        <h1 className="text-2xl font-bold text-brand-dark mb-1">Track a Bus</h1>
        <p className="text-sm text-gray-500 mb-6">No login needed — just pick your route.</p>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl shadow p-5 mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Select Route</label>
          <select
            value={selectedRouteId}
            onChange={(e) => setSelectedRouteId(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand"
          >
            <option value="">-- Choose a route --</option>
            {routes.map((r) => (
              <option key={r._id} value={r._id}>{r.routeCode} — {r.name}</option>
            ))}
          </select>
        </div>

        {selectedRouteId && (
          <div className="bg-white rounded-xl shadow p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Live Buses on This Route</h2>

            {loadingTrips && <p className="text-sm text-gray-400">Checking for active buses...</p>}

            {!loadingTrips && activeTrips.length === 0 && (
              <p className="text-sm text-gray-400">No buses are currently running on this route.</p>
            )}

            <div className="space-y-2">
              {activeTrips.map((trip) => (
                <Link
                  key={trip._id}
                  to={`/passenger/track/${trip._id}`}
                  className="block border border-gray-200 rounded-lg px-4 py-3 hover:bg-blue-50 transition"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Bus {trip.busId}</span>
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">Live</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
