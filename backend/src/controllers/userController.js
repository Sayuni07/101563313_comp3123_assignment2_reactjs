const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');

// Pre-computed hash used to equalise timing when the user doesn't exist
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 12);

exports.signup = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    const existing = await User.findOne({ $or: [{ username }, { email }] });
    if (existing) {
      const field = existing.username === username ? 'Username' : 'Email';
      logger.warn(`Signup rejected: duplicate ${field.toLowerCase()}`);
      throw new AppError(409, `${field} already exists`);
    }

    const user = await User.create({ username, email, password });
    logger.info(`Signup success: user ${user.username} (${user._id})`);
    res.status(201).json({ status: 'success', message: 'User created successfully', user });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;
    const identifier = username || email;

    const filter = username ? { username } : { email: String(email).toLowerCase() };
    const user = await User.findOne(filter).select('+password');

    let ok = false;
    if (user) ok = await user.comparePassword(password);
    else await bcrypt.compare(password, DUMMY_HASH);

    if (!user || !ok) {
      logger.warn(`Login failed for identifier "${identifier}"`);
      throw new AppError(401, 'Invalid credentials');
    }

    const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '1h'
    });

    logger.info(`Login success: user ${user.username} (${user._id})`);
    res.status(200).json({ status: 'success', message: 'Login successful', token, user });
  } catch (err) {
    next(err);
  }
};
