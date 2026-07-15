import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import { describeGeolocationError } from '../services/geo';

export default function CreateRoute() {
  const navigate = useNavigate();
  const token = localStorage.getItem('driverToken');

  const [routeName, setRouteName] = useState('');
  const [stops, setStops] = useState([]);
  const [stopName, setStopName] = useState('');
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const [existingRoutes, setExistingRoutes] = useState([]);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    loadExistingRoutes();
  }, []);

  function loadExistingRoutes() {
    api.getRoutes().then(setExistingRoutes).catch(() => {});
  }

  async function handleDeleteRoute(routeId, routeLabel) {
    const confirmed = window.confirm(`Delete route "${routeLabel}"? This cannot be undone.`);
    if (!confirmed) return;

    setError('');
    setDeletingId(routeId);
    try {
      await api.deleteRoute(token, routeId);
      setExistingRoutes((prev) => prev.filter((r) => r._id !== routeId));
    } catch (err) {
      setError(err.message || 'Could not delete route.');
    } finally {
      setDeletingId(null);
    }
  }

  function addStop(lat, lng) {
    if (!stopName.trim()) {
      setError('Enter a name for this stop before adding it.');
      return;
    }
    setStops((prev) => [...prev, { name: stopName.trim(), lat, lng }]);
    setStopName('');
    setManualLat('');
    setManualLng('');
    setError('');
  }

  function handleUseMyLocation() {
    setError('');
    if (!stopName.trim()) {
      setError('Enter a name for this stop first, then tap "Use My Current Location".');
      return;
    }
    if (!navigator.geolocation) {
      setError('This device/browser does not support GPS location.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        addStop(position.coords.latitude, position.coords.longitude);
        setLocating(false);
      },
      (err) => {
        setError(describeGeolocationError(err));
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  function handleAddManual() {
    setError('');
    const lat = parseFloat(manualLat);
    const lng = parseFloat(manualLng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      setError('Enter valid numbers for latitude and longitude.');
      return;
    }
    addStop(lat, lng);
  }

  function removeStop(index) {
    setStops((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSaveRoute() {
    setError('');
    setSuccess('');
    if (!routeName.trim()) {
      setError('Enter a route name (e.g. "Village A - Town B").');
      return;
    }
    if (stops.length < 2) {
      setError('Add at least 2 stops before saving the route.');
      return;
    }
    setSaving(true);
    try {
      const route = await api.createRoute(token, routeName.trim(), stops);
      setSuccess(`Route "${route.routeCode}" created! Redirecting...`);
      setTimeout(() => navigate('/driver/dashboard'), 1500);
    } catch (err) {
      setError(err.message || 'Could not save route.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 px-6 py-8">
      <div className="max-w-md mx-auto">
        <Link to="/driver/dashboard" className="text-sm text-brand mb-4 inline-block">&larr; Back to Dashboard</Link>
        <h1 className="text-xl font-bold text-brand-dark mb-1">Create a New Route</h1>
        <p className="text-sm text-gray-500 mb-6">
          Add stops in order, from start to end. Stand at each stop and tap "Use My Current Location", or enter coordinates manually.
        </p>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">{error}</div>
        )}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg px-4 py-3 mb-4">{success}</div>
        )}

        {existingRoutes.length > 0 && (
          <div className="bg-white rounded-xl shadow p-5 mb-4">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Existing Routes</h2>
            <div className="space-y-2">
              {existingRoutes.map((r) => (
                <div key={r._id} className="flex items-center justify-between border border-gray-200 rounded-lg px-4 py-2">
                  <div>
                    <p className="text-sm font-medium">{r.routeCode} — {r.name}</p>
                    <p className="text-xs text-gray-400">{r.stops.length} stops</p>
                  </div>
                  <button
                    onClick={() => handleDeleteRoute(r._id, `${r.routeCode} — ${r.name}`)}
                    disabled={deletingId === r._id}
                    className="text-red-500 text-sm font-medium disabled:opacity-50"
                  >
                    {deletingId === r._id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow p-5 mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Route Name</label>
          <input
            type="text"
            value={routeName}
            onChange={(e) => setRouteName(e.target.value)}
            placeholder="e.g. Kuchinda - Sambalpur"
            className="w-full border border-gray-300 rounded-lg px-4 py-3 mb-1 focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>

        <div className="bg-white rounded-xl shadow p-5 mb-4">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Add a Stop</h2>

          <label className="block text-sm font-medium text-gray-700 mb-1">Stop Name</label>
          <input
            type="text"
            value={stopName}
            onChange={(e) => setStopName(e.target.value)}
            placeholder="e.g. Kuchinda Bus Stand"
            className="w-full border border-gray-300 rounded-lg px-4 py-3 mb-3 focus:outline-none focus:ring-2 focus:ring-brand"
          />

          <button
            onClick={handleUseMyLocation}
            disabled={locating}
            className="w-full bg-brand text-white font-semibold py-3 rounded-lg hover:bg-brand-dark transition disabled:opacity-50 mb-3"
          >
            {locating ? 'Getting location...' : '📍 Use My Current Location'}
          </button>

          <div className="flex items-center gap-2 mb-3">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs text-gray-400">OR ENTER MANUALLY</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          <div className="grid grid-cols-2 gap-2 mb-3">
            <input
              type="text"
              inputMode="decimal"
              value={manualLat}
              onChange={(e) => setManualLat(e.target.value)}
              placeholder="Latitude"
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <input
              type="text"
              inputMode="decimal"
              value={manualLng}
              onChange={(e) => setManualLng(e.target.value)}
              placeholder="Longitude"
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>
          <button
            onClick={handleAddManual}
            className="w-full bg-white border-2 border-brand text-brand font-semibold py-2 rounded-lg hover:bg-blue-50 transition"
          >
            Add Stop with These Coordinates
          </button>
          <p className="text-xs text-gray-400 mt-2">
            Tip: get coordinates by long-pressing a spot in Google Maps and copying the numbers shown.
          </p>
        </div>

        {stops.length > 0 && (
          <div className="bg-white rounded-xl shadow p-5 mb-4">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Stops in Order ({stops.length})</h2>
            <div className="space-y-2">
              {stops.map((s, idx) => (
                <div key={idx} className="flex items-center justify-between border border-gray-200 rounded-lg px-4 py-2">
                  <div>
                    <p className="font-medium text-sm">{idx + 1}. {s.name}</p>
                    <p className="text-xs text-gray-400">{s.lat.toFixed(4)}, {s.lng.toFixed(4)}</p>
                  </div>
                  <button onClick={() => removeStop(idx)} className="text-red-500 text-sm font-medium">Remove</button>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={handleSaveRoute}
          disabled={saving}
          className="w-full bg-green-600 text-white font-semibold py-3 rounded-lg hover:bg-green-700 transition disabled:opacity-50"
        >
          {saving ? 'Saving...' : '✔ Save Route'}
        </button>
      </div>
    </div>
  );
}
