const logger = require('../config/logger');
const AppError = require('../utils/AppError');
const { removeUploaded } = require('../utils/files');

exports.notFound = (req, _res, next) => {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

// Centralized error handler: always JSON, never leaks internals
// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, _next) => {
  removeUploaded(req.file); // any error after a file was stored -> delete the orphan file
  let status = err.statusCode || 500;
  let message = err.message;
  let details = err.details;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON in request body';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body too large';
  } else if (err.name === 'ValidationError' && err.errors) {
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || {}).filter((k) => k !== 'user')[0] || 'field';
    message = `Duplicate value: ${field} already exists`;
  } else if (!err.isOperational) {
    status = 500;
    message = 'Internal server error';
  }

  if (status >= 500) {
    logger.error(`${req.method} ${req.originalUrl} -> ${status}: ${err.message}`);
  } else {
    logger.warn(`${req.method} ${req.originalUrl} -> ${status}: ${message}`);
  }

  const body = { status: 'error', message };
  if (details) body.errors = details;
  res.status(status).json(body);
};
