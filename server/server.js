require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const { rateLimit } = require('express-rate-limit');
const mongoose = require('mongoose');

const { PORT, MONGO_URI, ALLOWED_ORIGINS, isProd } = require('./config/env');
const authRoutes = require('./routes/auth');
const applicationRoutes = require('./routes/applications');
const { notFound, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (
          ALLOWED_ORIGINS.includes(origin) ||
          (!isProd && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin))
        ) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '512kb' }));
  app.use(cookieParser());

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 400,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many requests, please slow down.' },
  });
  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    const dbStateMap = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };
    res.json({
      status: mongoose.connection.readyState === 1 ? 'ok' : 'degraded',
      db: dbStateMap[mongoose.connection.readyState] || 'unknown',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/applications', applicationRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

const connectDB = async () => {
  await mongoose.connect(MONGO_URI);
  console.log('[db] MongoDB connected');
};

const app = createApp();

const start = async () => {
  try {
    await connectDB();
    const server = app.listen(PORT, () => {
      console.log(`[server] JobTrail API listening on http://localhost:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[server] Received ${signal}, closing gracefully...`);
      server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[startup] Failed to start server:', err.message);
    process.exit(1);
  }
};

if (require.main === module) {
  start();
}

module.exports = { app, createApp, connectDB };
