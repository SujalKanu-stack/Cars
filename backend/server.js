const path = require('path');
const os = require('os');
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');
require('dotenv').config();

const { initDb } = require('./config/initDb');
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const garageRoutes = require('./routes/garageRoutes');
const raceRoutes = require('./routes/raceRoutes');
const leaderboardRoutes = require('./routes/leaderboardRoutes');
const { setupMultiplayerSockets } = require('./sockets/multiplayerSocket');

const PORT = parseInt(process.env.PORT || '5000', 10);

const app = express();
const server = http.createServer(app);

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+):\d+$/.test(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true
  })
);
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'speed-rush-3d-api', port: PORT });
});

// LAN invite addresses for cross-device multiplayer
app.get('/api/network-info', (req, res) => {
  const ifaces = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(ifaces)) {
    for (const net of ifaces[name] || []) {
      if (net.family === 'IPv4' && !net.internal) ips.push(net.address);
    }
  }
  const fwdHost = req.headers['x-forwarded-host'];
  const hostPort = fwdHost ? String(fwdHost).split(':')[1] : null;
  const frontendPort = parseInt(hostPort || process.env.FRONTEND_PORT || '3000', 10);
  res.json({
    ips,
    inviteUrls: ips.map((ip) => `http://${ip}:${frontendPort}`)
  });
});

// REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/garage', garageRoutes);
app.use('/api/races', raceRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

// Serve frontend static assets on backend port as unified fallback
const frontendDir = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendDir, {
  etag: false,
  maxAge: 0,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  }
}));

// Socket.IO Multiplayer Server
const io = new Server(server, {
  cors: {
    origin: true,
    credentials: true
  }
});
setupMultiplayerSockets(io);

async function start() {
  try {
    await initDb();
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`[Backend] SPEED RUSH 3D API & Socket.IO listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[Backend Fatal] Failed to initialize database or start server:', err);
    process.exit(1);
  }
}

start();
