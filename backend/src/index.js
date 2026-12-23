
require('dotenv').config();
require('express-async-errors');

const express = require('express');
const http = require('http');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { spawn } = require('child_process');
const path = require('path');

const { initSocket } = require('./lib/socket');
const { serverAdapter } = require('./lib/queue');

// Routes
const authRoutes = require('./routes/auth');
const orderRoutes = require('./routes/orders');
const driverRoutes = require('./routes/drivers');
const adminRoutes = require('./routes/admin');
const notificationRoutes = require('./routes/notifications');

const app = express();
const httpServer = http.createServer(app);

// ─── Initialize Socket.io ────────────────────────────────────
initSocket(httpServer);

// ─── Middleware ──────────────────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));

app.use(morgan('dev'));
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);

// ─── Bull Board ──────────────────────────────────────────────
app.use('/admin/queues', serverAdapter.getRouter());

// ─── Health Check ───────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// ─── API Routes ──────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

// ─── Global Error Handler ────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error(`[Error] ${err.message}`, err.stack);

  const status = err.status || 500;

  res.status(status).json({
    error: err.message || 'Internal server error',
  });
});

// ─── Start Server + Worker ───────────────────────────────────
const PORT = process.env.PORT || 4000;

const workerProcess = spawn(
  'node',
  [path.join(__dirname, '../../worker/index.js')],
  {
    env: {
      ...process.env,
      BACKEND_URL: `http://127.0.0.1:${PORT}`,
    },
    stdio: 'inherit',
  }
);

workerProcess.on('error', (err) => {
  console.error('[Worker] Failed to start:', err);
});

workerProcess.on('exit', (code) => {
  console.error(`[Worker] Exited with code ${code}`);
});

httpServer.listen(PORT, () => {
  console.log(`\n🚀 Backend server running on port ${PORT}`);
  console.log(`📊 Bull Board at http://localhost:${PORT}/admin/queues`);
  console.log('🔌 Socket.io active');
  console.log('⚙️ BullMQ worker started\n');
});

module.exports = app;
