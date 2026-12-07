const logger = require('../config/logger');

// Logs method, path, status, duration. Never logs bodies or Authorization headers.
module.exports = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    logger.info(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms) ip=${req.ip}`);
  });
  next();
};
