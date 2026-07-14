const express = require('express');
const Route = require('../models/Route');
const Trip = require('../models/Trip');
const verifyToken = require('../middleware/verifyToken');

const router = express.Router();

// GET /api/routes - list all active routes (public, no login needed)
router.get('/', async (req, res) => {
  try {
    const routes = await Route.find({ active: true }).sort({ routeCode: 1 });
    res.json(routes);
  } catch (err) {
    console.error('Fetch routes error:', err);
    res.status(500).json({ error: 'Could not fetch routes.' });
  }
});

// GET /api/routes/:id - single route detail
router.get('/:id', async (req, res) => {
  try {
    const route = await Route.findById(req.params.id);
    if (!route) return res.status(404).json({ error: 'Route not found.' });
    res.json(route);
  } catch (err) {
    console.error('Fetch route error:', err);
    res.status(500).json({ error: 'Could not fetch route.' });
  }
});

// POST /api/routes - create a new route (driver only, logged in)
router.post('/', verifyToken, async (req, res) => {
  try {
    const { name, stops } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Route name is required.' });
    }
    if (!Array.isArray(stops) || stops.length < 2) {
      return res.status(400).json({ error: 'A route needs at least 2 stops.' });
    }

    for (const s of stops) {
      if (!s.name || typeof s.lat !== 'number' || typeof s.lng !== 'number') {
        return res.status(400).json({ error: 'Each stop needs a name, latitude, and longitude.' });
      }
    }

    // Auto-generate a routeCode like "R4", "R5"... by counting existing routes
    const count = await Route.countDocuments();
    let routeCode = `R${count + 1}`;

    // Guard against a rare collision (e.g. a route was deleted earlier)
    let attempt = count + 1;
    while (await Route.findOne({ routeCode })) {
      attempt += 1;
      routeCode = `R${attempt}`;
    }

    const orderedStops = stops.map((s, idx) => ({
      name: s.name.trim(),
      lat: s.lat,
      lng: s.lng,
      order: idx
    }));

    const route = await Route.create({ name: name.trim(), routeCode, stops: orderedStops });
    res.status(201).json(route);
  } catch (err) {
    console.error('Create route error:', err);
    res.status(500).json({ error: 'Could not create route.' });
  }
});

// DELETE /api/routes/:id - remove a route (driver only, logged in)
// This is a soft delete (active: false) so past trips on this route still
// show up correctly in trip history - it just disappears from the picker.
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const route = await Route.findById(req.params.id);
    if (!route) return res.status(404).json({ error: 'Route not found.' });

    const activeTrip = await Trip.findOne({ routeId: route._id, status: 'active' });
    if (activeTrip) {
      return res.status(400).json({ error: 'A bus is currently on a live trip for this route. End that trip before deleting.' });
    }

    route.active = false;
    await route.save();
    res.json({ success: true });
  } catch (err) {
    console.error('Delete route error:', err);
    res.status(500).json({ error: 'Could not delete route.' });
  }
});

module.exports = router;
