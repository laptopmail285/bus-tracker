const express = require('express');
const Trip = require('../models/Trip');
const Route = require('../models/Route');
const verifyToken = require('../middleware/verifyToken');

const router = express.Router();

// GET /api/trips/active?routeId=xxx  (public - passenger checks which buses are live on a route)
router.get('/active', async (req, res) => {
  try {
    const { routeId } = req.query;
    const filter = { status: 'active' };
    if (routeId) filter.routeId = routeId;

    const trips = await Trip.find(filter).populate('routeId', 'name routeCode');
    res.json(trips);
  } catch (err) {
    console.error('Fetch active trips error:', err);
    res.status(500).json({ error: 'Could not fetch active trips.' });
  }
});

// GET /api/trips/my-active (driver only) - lets a driver recover their in-progress
// trip after a browser back/refresh/re-login, instead of getting stuck with no way
// to see or resume the trip they forgot to end.
router.get('/my-active', verifyToken, async (req, res) => {
  try {
    const trip = await Trip.findOne({ driverId: req.driver.id, status: 'active' }).populate('routeId');
    res.json({ trip: trip || null });
  } catch (err) {
    console.error('Fetch my-active trip error:', err);
    res.status(500).json({ error: 'Could not check for an active trip.' });
  }
});

// GET /api/trips/:id (public - passenger polls a single trip as fallback to socket)
router.get('/:id', async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id).populate('routeId');
    if (!trip) return res.status(404).json({ error: 'Trip not found.' });
    res.json(trip);
  } catch (err) {
    console.error('Fetch trip error:', err);
    res.status(500).json({ error: 'Could not fetch trip.' });
  }
});

// POST /api/trips/start (driver only)
router.post('/start', verifyToken, async (req, res) => {
  try {
    const { routeId } = req.body;
    if (!routeId) return res.status(400).json({ error: 'routeId is required.' });

    const route = await Route.findById(routeId);
    if (!route) return res.status(404).json({ error: 'Route not found.' });

    // Prevent the same driver from having two active trips at once
    const existing = await Trip.findOne({ driverId: req.driver.id, status: 'active' });
    if (existing) {
      return res.status(400).json({ error: 'You already have an active trip. End it before starting a new one.', tripId: existing._id });
    }

    const trip = await Trip.create({
      routeId,
      driverId: req.driver.id,
      busId: req.driver.busId,
      status: 'active'
    });

    res.status(201).json(trip);
  } catch (err) {
    console.error('Start trip error:', err);
    res.status(500).json({ error: 'Could not start trip.' });
  }
});

// POST /api/trips/:id/end (driver only)
router.post('/:id/end', verifyToken, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found.' });
    if (String(trip.driverId) !== String(req.driver.id)) {
      return res.status(403).json({ error: 'This is not your trip.' });
    }

    trip.status = 'ended';
    trip.endedAt = new Date();
    await trip.save();

    res.json(trip);
  } catch (err) {
    console.error('End trip error:', err);
    res.status(500).json({ error: 'Could not end trip.' });
  }
});

module.exports = router;
