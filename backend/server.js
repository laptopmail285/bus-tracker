require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');

const authRoutes = require('./routes/auth');
const routeRoutes = require('./routes/routes');
const tripRoutes = require('./routes/trips');
const Trip = require('./models/Trip');
const GpsLog = require('./models/GpsLog');
const { runSeed } = require('./seedData');

const app = express();
const server = http.createServer(app);

// --- CORS setup ---
// FRONTEND_URL should be your Vercel deployment URL, e.g. https://your-app.vercel.app
// Comma-separate multiple origins if needed (e.g. local dev + production).
const allowedOrigins = (process.env.FRONTEND_URL || '*')
  .split(',')
  .map((o) => o.trim());

app.use(cors({
  origin: allowedOrigins.includes('*') ? '*' : allowedOrigins,
  methods: ['GET', 'POST']
}));
app.use(express.json());

// --- Health check (useful to confirm Glitch is awake / working) ---
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Bus Tracker backend is running.' });
});
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', dbState: mongoose.connection.readyState });
});

// --- One-time database seeding, triggered by visiting a URL in your browser ---
// (no terminal/shell needed on any hosting platform). Protected by SEED_SECRET
// so random people can't wipe your data by guessing the URL.
// Visit: https://YOUR-BACKEND-URL/api/seed?secret=YOUR_SEED_SECRET
app.get('/api/seed', async (req, res) => {
  try {
    if (!process.env.SEED_SECRET) {
      return res.status(500).json({ error: 'SEED_SECRET is not set on the server. Add it to your environment variables first.' });
    }
    if (req.query.secret !== process.env.SEED_SECRET) {
      return res.status(403).json({ error: 'Wrong secret.' });
    }

    const result = await runSeed();
    res.json({
      status: 'ok',
      message: 'Database seeded successfully.',
      routes: result.routes,
      driverPhones: result.drivers,
      driverPassword: 'test1234'
    });
  } catch (err) {
    console.error('Seed route error:', err);
    res.status(500).json({ error: 'Seeding failed. Check server logs.' });
  }
});

// --- Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/trips', tripRoutes);

// --- 404 handler ---
app.use((req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

// --- Error handler (catches anything unexpected instead of crashing) ---
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

// --- Socket.io real-time layer ---
const io = new Server(server, {
  cors: {
    origin: allowedOrigins.includes('*') ? '*' : allowedOrigins,
    methods: ['GET', 'POST']
  }
});

// Keep track of which trip each driver socket belongs to, so we can
// tell passengers "bus went offline" the moment the connection drops.
const socketToTrip = new Map();

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  // Driver identifies which trip they are broadcasting for
  socket.on('driver-join-trip', (tripId) => {
    socketToTrip.set(socket.id, tripId);
    socket.join(`trip-${tripId}`);
    console.log(`Driver socket ${socket.id} joined trip-${tripId}`);
  });

  // Passenger wants live updates for a specific trip
  socket.on('passenger-watch-trip', (tripId) => {
    socket.join(`trip-${tripId}`);
    console.log(`Passenger socket ${socket.id} watching trip-${tripId}`);
  });

  // Passenger stops watching (e.g. navigates away)
  socket.on('passenger-unwatch-trip', (tripId) => {
    socket.leave(`trip-${tripId}`);
  });

  // Driver sends a GPS point
  socket.on('driver-broadcast-location', async (data) => {
    try {
      const { tripId, lat, lng } = data;
      if (!tripId || typeof lat !== 'number' || typeof lng !== 'number') return;

      const now = new Date();

      // Update the trip's last known position (fire-and-forget style, but awaited to catch errors)
      await Trip.findByIdAndUpdate(tripId, {
        lastLat: lat,
        lastLng: lng,
        lastUpdate: now
      });

      // Store a history point (auto-expires after 2 days, see GpsLog model)
      GpsLog.create({ tripId, lat, lng, timestamp: now }).catch((e) =>
        console.error('GpsLog save error:', e)
      );

      // Push to everyone watching this trip
      io.to(`trip-${tripId}`).emit('location-update', { tripId, lat, lng, timestamp: now });
    } catch (err) {
      console.error('driver-broadcast-location error:', err);
    }
  });

  // Driver explicitly ends the trip (also handled via REST /api/trips/:id/end)
  socket.on('driver-end-trip', (tripId) => {
    io.to(`trip-${tripId}`).emit('trip-ended', { tripId });
  });

  socket.on('disconnect', () => {
    const tripId = socketToTrip.get(socket.id);
    if (tripId) {
      // Tell every passenger watching this trip that the bus dropped connection
      io.to(`trip-${tripId}`).emit('driver-offline', { tripId });
      socketToTrip.delete(socket.id);
    }
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

// --- MongoDB connection ---
const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error('MONGO_URI is missing from environment variables. Set it in the .env file (Glitch: .env file in project).');
}

mongoose
  .connect(MONGO_URI)
  .then(() => console.log('MongoDB connected successfully.'))
  .catch((err) => console.error('MongoDB connection error:', err));

// --- Start server ---
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Bus Tracker backend listening on port ${PORT}`);
});
