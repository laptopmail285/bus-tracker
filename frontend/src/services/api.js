import { BACKEND_URL } from './config';

async function request(path, options = {}) {
  const { headers: customHeaders, ...restOptions } = options;
  const res = await fetch(`${BACKEND_URL}${path}`, {
    ...restOptions,
    headers: { 'Content-Type': 'application/json', ...(customHeaders || {}) },
  });

  let data;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = (data && data.error) || `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.code = data && data.code;
    throw error;
  }

  return data;
}

export const api = {
  driverLogin: (phone, password) =>
    request('/api/auth/driver-login', {
      method: 'POST',
      body: JSON.stringify({ phone, password }),
    }),

  driverLogout: (token) =>
    request('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }),

  getRoutes: () => request('/api/routes'),

  getRoute: (id) => request(`/api/routes/${id}`),

  createRoute: (token, name, stops) =>
    request('/api/routes', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name, stops }),
    }),

  deleteRoute: (token, id) =>
    request(`/api/routes/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),

  getActiveTrips: (routeId) =>
    request(`/api/trips/active${routeId ? `?routeId=${routeId}` : ''}`),

  getTrip: (id) => request(`/api/trips/${id}`),

  startTrip: (token, routeId) =>
    request('/api/trips/start', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ routeId }),
    }),

  endTrip: (token, tripId) =>
    request(`/api/trips/${tripId}/end`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }),
};
