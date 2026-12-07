const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');

// Verifies the Bearer JWT and attaches the authenticated user to req.user
module.exports = async (req, _res, next) => {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      logger.warn(`Auth failure: missing/malformed token ${req.method} ${req.originalUrl}`);
      throw new AppError(401, 'Authentication required: missing or malformed Bearer token');
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      const expired = err.name === 'TokenExpiredError';
      logger.warn(`Auth failure: ${expired ? 'expired' : 'invalid'} token ${req.method} ${req.originalUrl}`);
      throw new AppError(401, expired ? 'Token has expired' : 'Invalid token');
    }

    // Identity comes ONLY from the verified token, never from client-supplied IDs
    const user = await User.findById(payload.sub);
    if (!user) {
      logger.warn(`Auth failure: token user no longer exists (sub=${payload.sub})`);
      throw new AppError(401, 'Invalid token');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};
