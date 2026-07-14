const mongoose = require('mongoose');

// Drivers only need an account. Passengers do NOT log in (kept simple for testing).
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['driver', 'admin'], default: 'driver' },
  busId: { type: String, required: true }, // e.g. "OD-05-1234" or "BUS-01"
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);
