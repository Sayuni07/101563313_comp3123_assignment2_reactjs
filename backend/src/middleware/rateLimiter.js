const rateLimit = require('express-rate-limit');
const logger = require('../config/logger');

const num = (v, d) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);

const build = (windowMin, max, label) =>
  rateLimit({
    windowMs: windowMin * 60 * 1000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      logger.warn(`Rate limit exceeded (${label}) ${req.method} ${req.originalUrl} ip=${req.ip}`);
      res.status(429).json({
        status: 'error',
        message: 'Too many requests, please try again later.'
      });
    }
  });

// Strict limiter for login + signup
exports.authLimiter = build(
  num(process.env.AUTH_RATE_LIMIT_WINDOW_MIN, 15),
  num(process.env.AUTH_RATE_LIMIT_MAX, 10),
  'auth'
);

// General limiter for the whole API
exports.apiLimiter = build(
  num(process.env.API_RATE_LIMIT_WINDOW_MIN, 15),
  num(process.env.API_RATE_LIMIT_MAX, 100),
  'api'
);
