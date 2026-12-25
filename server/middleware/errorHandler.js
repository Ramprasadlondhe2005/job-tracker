const { isProd } = require('../config/env');

const notFound = (req, res, _next) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

const errorHandler = (err, _req, res, _next) => {
  if (!err) return res.status(500).json({ message: 'Internal Server Error' });

  // Invalid MongoDB ObjectId
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path || 'ID'} format` });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({ message: errors[0] || err.message, errors });
  }

  // Duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({ message: `An account or record with that ${field} already exists` });
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON request payload' });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ message: 'Invalid or expired authentication token' });
  }

  const status = err.status || err.statusCode || 500;
  if (status >= 500) {
    console.error('[server error]', err);
  }

  res.status(status).json({
    message: status >= 500 && isProd ? 'Internal Server Error' : err.message || 'Internal Server Error',
  });
};

module.exports = { notFound, errorHandler };
