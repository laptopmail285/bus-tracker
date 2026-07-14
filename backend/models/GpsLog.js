const mongoose = require('mongoose');

const gpsLogSchema = new mongoose.Schema({
  tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now }
});

// Auto-delete logs older than 2 days to stay inside the free 512MB MongoDB Atlas tier
gpsLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 172800 });

module.exports = mongoose.model('GpsLog', gpsLogSchema);
