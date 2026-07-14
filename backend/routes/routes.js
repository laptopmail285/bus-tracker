const express = require('express');
const Route = require('../models/Route');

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

module.exports = router;
