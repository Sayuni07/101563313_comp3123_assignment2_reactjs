const mongoose = require('mongoose');
const logger = require('./logger');

const DEFAULT_URI = 'mongodb://127.0.0.1:27017/comp3123_assignment2';

module.exports = async function connectDB() {
  const uri = process.env.MONGODB_URI || DEFAULT_URI;
  await mongoose.connect(uri);
  logger.info(`MongoDB connected (database: ${mongoose.connection.name})`);
};
