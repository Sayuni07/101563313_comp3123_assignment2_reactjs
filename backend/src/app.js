const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const mongoose = require('mongoose');

const requestLogger = require('./middleware/requestLogger');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const userRoutes = require('./routes/userRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const { UPLOAD_DIR } = require('./utils/files');

const app = express();

// ---- CORS: only the frontend origin(s) listed in CORS_ORIGIN (comma separated), never "*"
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter((o) => o && o !== '*');

const corsOptions = {
  origin: (origin, cb) => {
    // Requests without an Origin header (Postman, curl, health checks) are not CORS requests
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    return cb(null, false); // no CORS headers -> the browser blocks the response
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['RateLimit', 'RateLimit-Policy', 'Retry-After'],
  maxAge: 600
};

app.use(helmet()); // secure HTTP headers (Cross-Origin-Resource-Policy: same-origin by default)
app.use(cors(corsOptions));
app.use(express.json({ limit: '10kb' })); // JSON body parsing with size cap
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use((req, _res, next) => { if (req.body === undefined) req.body = {}; next(); }); // Express 5: body is undefined when empty
app.use(requestLogger);

// ---- Uploaded profile pictures (read-only static files)
// Helmet's default CORP "same-origin" would stop the React app (another origin/port) from
// showing the <img>, so ONLY this route is relaxed to "cross-origin".
app.use(
  '/uploads',
  (_req, res, next) => {
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(UPLOAD_DIR, {
    dotfiles: 'deny',
    index: false,
    redirect: false,
    fallthrough: true,
    setHeaders: (res) => {
      res.set('X-Content-Type-Options', 'nosniff');
      res.set('Content-Security-Policy', "default-src 'none'; img-src 'self'; sandbox");
      res.set('Cache-Control', 'public, max-age=86400');
    }
  })
);

// Health check (no auth) - also used by the Docker health check
app.get('/health', (_req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.status(200).json({
    status: 'ok',
    message: 'API is running',
    uptime_seconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    database: states[mongoose.connection.readyState] || 'unknown'
  });
});

app.use('/api', apiLimiter);
app.use('/api/v1/user', userRoutes);
app.use('/api/v1/emp', employeeRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
