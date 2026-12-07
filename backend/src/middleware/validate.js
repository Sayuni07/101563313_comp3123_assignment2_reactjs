const { validationResult } = require('express-validator');
const logger = require('../config/logger');

module.exports = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((e) => ({ field: e.path || 'body', message: e.msg }));
  logger.warn(`Validation failure ${req.method} ${req.originalUrl}: ${errors.map((e) => e.field).join(', ')}`);
  res.status(400).json({ status: 'error', message: 'Validation failed', errors });
};
