require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const path = require('path');
const fileUpload = require('express-fileupload');
const rateLimit = require('express-rate-limit');
const { createClient } = require('redis');
const logger = require('./utils/logger');

const scriptRoutes = require('./routes/scriptRoutes');
const webhookRoutes = require('./routes/webhookRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const statusRoutes = require('./routes/statusRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW) || 60000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.'
});

let redisClient;
(async () => {
  if (process.env.REDIS_URL) {
    redisClient = createClient({
      url: process.env.REDIS_URL
    });

    redisClient.on('error', (err) => {
      logger.error('Redis Client Error', err);
    });

    await redisClient.connect();
    logger.info('Redis connected successfully');

    app.locals.redisClient = redisClient;
  }
})();

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(compression());
app.use(morgan('combined', { stream: logger.stream }));
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      'http://localhost',
      'http://localhost:80',
      'http://localhost:3000',
      process.env.CORS_ORIGIN
    ].filter(Boolean);

    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Debug middleware for development
if (process.env.NODE_ENV !== 'production' || true) {
  const debugMiddleware = require('./debug-middleware');
  app.use('/api/scripts', debugMiddleware);
}
app.use(fileUpload({
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760 },
  useTempFiles: true,
  tempFileDir: '/tmp/',
  createParentPath: true
}));

app.use('/api', limiter);

app.use('/static', express.static(path.join(__dirname, 'static'), {
  setHeaders: (res) => {
    res.set('Access-Control-Allow-Origin', '*');
  }
}));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/scripts', scriptRoutes);
app.use('/api/webhook', webhookRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/status', statusRoutes);

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    redis: redisClient ? redisClient.isReady : false
  });
});

app.use((error, req, res, next) => {
  logger.error('Unhandled error:', error);

  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'File too large',
      maxSize: `${process.env.MAX_FILE_SIZE / 1024 / 1024}MB`
    });
  }

  res.status(error.status || 500).json({
    error: error.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
});

const server = app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
});

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received. Shutting down gracefully...');

  server.close(() => {
    logger.info('HTTP server closed');
  });

  if (redisClient) {
    await redisClient.quit();
    logger.info('Redis connection closed');
  }

  process.exit(0);
});

module.exports = app;