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

// Auto-delete a trip 30 days after it ended, to keep the Trip collection
// (the one collection with no built-in cleanup) from growing forever and
// eating into the free 512MB MongoDB Atlas tier.
// Documents where endedAt is still null (an active, in-progress trip) are
// never touched by this - Mongo's TTL sweep only removes documents whose
// indexed field holds an actual date that's older than the threshold.
tripSchema.index({ endedAt: 1 }, { expireAfterSeconds: 2592000 }); // 30 days

module.exports = mongoose.model('Trip', tripSchema);
