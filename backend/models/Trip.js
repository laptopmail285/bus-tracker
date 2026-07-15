const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema({
  routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  busId: { type: String, required: true },
  status: { type: String, enum: ['active', 'ended'], default: 'active' },
  lastLat: { type: Number, default: null },
  lastLng: { type: Number, default: null },
  lastUpdate: { type: Date, default: null },
  startedAt: { type: Date, default: Date.now },
  endedAt: { type: Date, default: null }
});

module.exports = mongoose.model('Trip', tripSchema);
