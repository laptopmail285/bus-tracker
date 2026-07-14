const mongoose = require('mongoose');

const stopSchema = new mongoose.Schema({
  name: { type: String, required: true },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  order: { type: Number, required: true } // sequence along the route, starting at 0
}, { _id: false });

const routeSchema = new mongoose.Schema({
  name: { type: String, required: true }, // e.g. "Bhubaneswar - Cuttack"
  routeCode: { type: String, required: true, unique: true }, // e.g. "R1"
  stops: { type: [stopSchema], required: true },
  active: { type: Boolean, default: true }
});

module.exports = mongoose.model('Route', routeSchema);
