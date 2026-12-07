const express = require('express');
const helmet = require('helmet');
const mongoose = require('mongoose');

const requestLogger = require('./middleware/requestLogger');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const userRoutes = require('./routes/userRoutes');
const employeeRoutes = require('./routes/employeeRoutes');

const app = express();

app.use(helmet());                        // secure HTTP headers
app.use(express.json({ limit: '10kb' })); // JSON body parsing with size cap
app.use((req, _res, next) => { if (req.body === undefined) req.body = {}; next(); }); // Express 5: body is undefined when empty
app.use(requestLogger);

// Health check (no auth)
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
