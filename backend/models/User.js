const mongoose = require('mongoose');

// Drivers only need an account. Passengers do NOT log in (kept simple for testing).
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['driver', 'admin'], default: 'driver' },
  busId: { type: String, required: true }, // e.g. "OD-05-1234" or "BUS-01"
  // Identifies which login session is currently allowed to use this account.
  // Every fresh login overwrites this, which is what kicks any older device
  // out - only the token whose "sid" matches this value is accepted.
  activeSessionId: { type: String, default: null },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);
