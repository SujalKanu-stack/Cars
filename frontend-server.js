const path = require('path');
const http = require('http');
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
require('dotenv').config();

const REQUESTED_PORT = parseInt(process.env.FRONTEND_PORT || '3000', 10);
const BACKEND_PORT = parseInt(process.env.PORT || '5000', 10);
const BACKEND_TARGET = `http://127.0.0.1:${BACKEND_PORT}`;

const app = express();
const server = http.createServer(app);

// Proxy /api and /socket.io seamlessly to the backend server
const apiProxy = createProxyMiddleware({
  target: BACKEND_TARGET,
  changeOrigin: true,
  xfwd: true,
  pathFilter: '/api'
});

const socketProxy = createProxyMiddleware({
  target: BACKEND_TARGET,
  changeOrigin: true,
  ws: true,
  pathFilter: '/socket.io'
});

app.use(apiProxy);
app.use(socketProxy);

const frontendDir = path.join(__dirname, 'frontend');
app.use(express.static(frontendDir, {
  etag: false,
  maxAge: 0,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  }
}));

app.use('/assets', (_req, res) => {
  res.status(404).type('text/plain').send('Asset not found');
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

server.on('upgrade', socketProxy.upgrade);

function listenWithFallback(port, retriesLeft = 10) {
  const onError = (err) => {
    server.removeListener('listening', onListening);
    if (err.code === 'EADDRINUSE' && retriesLeft > 0) {
      const nextPort = port === 3000 ? 3002 : port + 1;
      console.warn(`[Frontend] Port ${port} is already in use, trying http://localhost:${nextPort}...`);
      listenWithFallback(nextPort, retriesLeft - 1);
    } else {
      console.error('[Frontend Fatal]', err);
      process.exit(1);
    }
  };
  const onListening = () => {
    server.removeListener('error', onError);
    const activePort = server.address().port;
    console.log(`[Frontend] SPEED RUSH 3D web server running at http://localhost:${activePort}`);
    console.log(`[Frontend] Proxying /api & /socket.io -> ${BACKEND_TARGET}`);
  };

  server.once('error', onError);
  server.once('listening', onListening);
  server.listen(port, '0.0.0.0');
}

listenWithFallback(REQUESTED_PORT);
